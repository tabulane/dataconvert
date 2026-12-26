import { parse as parseYaml, stringify as stringifyYaml } from "yaml";

export type DataFormat = "json" | "csv" | "tsv" | "yaml";

export interface ConvertOptions {
  /** CSV delimiter for csv output and csv/tsv parsing defaults. */
  delimiter?: string;
  /** JSON/YAML indentation width. */
  indent?: number;
  /** Quote every CSV cell. */
  quoteAll?: boolean;
  /** When set, only this many records are converted (free-tier limit). */
  maxRecords?: number;
}

export interface ConvertResult {
  text: string;
  recordCount: number;
  truncated: boolean;
}

type Cell = string | number | boolean | null | undefined | Record<string, unknown> | unknown[];

export function detectFormat(content: string, fileName?: string): DataFormat {
  const ext = fileName?.split(".").pop()?.toLowerCase();
  if (ext === "json") return "json";
  if (ext === "csv") return "csv";
  if (ext === "tsv") return "tsv";
  if (ext === "yaml" || ext === "yml") return "yaml";

  const trimmed = content.trim();
  if (trimmed.startsWith("{") || trimmed.startsWith("[")) return "json";

  const lines = trimmed.split(/\r?\n/).filter((l) => l.trim().length > 0);
  const first = lines[0] ?? "";
  if (first.includes("\t")) return "tsv";
  if (/^[A-Za-z0-9_"'-]+:( |$)/.test(first) || /^- +[^:]+:/.test(first)) return "yaml";
  if (first.includes(",")) return "csv";
  return "json";
}

export function convert(
  content: string,
  from: DataFormat,
  to: DataFormat,
  options: ConvertOptions = {}
): ConvertResult {
  const delimiter = options.delimiter ?? (to === "tsv" || from === "tsv" ? "\t" : ",");
  const indent = options.indent ?? 2;
  const value = parse(content, from);

  // JSON/YAML -> JSON/YAML keeps the whole value; record limits only apply
  // when the value is a top-level array or tabular records.
  if ((to === "json" || to === "yaml") && from !== "csv" && from !== "tsv") {
    const records = toRecords(value);
    if (options.maxRecords !== undefined && records.length > options.maxRecords && Array.isArray(value)) {
      const sliced = value.slice(0, options.maxRecords);
      return {
        text: to === "json" ? JSON.stringify(sliced, null, indent) : stringifyYaml(sliced),
        recordCount: records.length,
        truncated: true,
      };
    }
    return {
      text: to === "json" ? JSON.stringify(value, null, indent) : stringifyYaml(value),
      recordCount: records.length,
      truncated: false,
    };
  }

  const records = toRecords(value);
  const limited = options.maxRecords !== undefined && records.length > options.maxRecords;
  const outRecords = limited ? records.slice(0, options.maxRecords) : records;

  if (to === "csv" || to === "tsv") {
    return {
      text: recordsToCsv(outRecords, delimiter, options.quoteAll ?? false),
      recordCount: records.length,
      truncated: limited,
    };
  }

  // CSV/TSV source -> JSON/YAML
  return {
    text: to === "json" ? JSON.stringify(outRecords, null, indent) : stringifyYaml(outRecords),
    recordCount: records.length,
    truncated: limited,
  };
}

export function parse(content: string, format: DataFormat): unknown {
  switch (format) {
    case "json":
      return JSON.parse(content) as unknown;
    case "yaml":
      return parseYaml(content) as unknown;
    case "csv":
      return csvToRecords(content, ",");
    case "tsv":
      return csvToRecords(content, "\t");
  }
}

/** Normalise any parsed value into a list of records (objects or arrays). */
export function toRecords(value: unknown): Record<string, Cell>[] {
  if (Array.isArray(value)) {
    if (value.length === 0) return [];
    return value.map((item) => {
      if (item !== null && typeof item === "object" && !Array.isArray(item)) {
        return item as Record<string, Cell>;
      }
      if (Array.isArray(item)) {
        // Tabular array: synthesise column_N keys.
        const rec: Record<string, Cell> = {};
        item.forEach((cell, i) => {
          rec[`column_${i + 1}`] = cell as Cell;
        });
        return rec;
      }
      return { value: item as Cell };
    });
  }
  if (value !== null && typeof value === "object") {
    return [value as Record<string, Cell>];
  }
  return [{ value: value as Cell }];
}

export function csvToRecords(content: string, delimiter: string): Record<string, Cell>[] {
  const rows = parseCsv(content, delimiter).filter(
    (row) => row.length > 1 || (row.length === 1 && row[0].trim() !== "")
  );
  if (rows.length === 0) return [];
  const headers = dedupeHeaders(rows[0]);
  return rows.slice(1).map((row) => {
    const rec: Record<string, Cell> = {};
    headers.forEach((header, i) => {
      rec[header] = inferScalar(row[i] ?? "");
    });
    return rec;
  });
}

export function parseCsv(content: string, delimiter: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;

  for (let i = 0; i < content.length; i++) {
    const ch = content[i];
    if (inQuotes) {
      if (ch === '"') {
        if (content[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
      continue;
    }
    if (ch === '"' && field === "") {
      inQuotes = true;
    } else if (ch === delimiter) {
      row.push(field);
      field = "";
    } else if (ch === "\r") {
      // handled by \n below; ignore lone \r outside quotes
      continue;
    } else if (ch === "\n") {
      row.push(field);
      field = "";
      rows.push(row);
      row = [];
    } else {
      field += ch;
    }
  }
  // Last field/row (file may not end with a newline).
  row.push(field);
  rows.push(row);
  return rows;
}

export function recordsToCsv(
  records: Record<string, Cell>[],
  delimiter: string,
  quoteAll: boolean
): string {
  if (records.length === 0) return "";
  const headers: string[] = [];
  for (const rec of records) {
    for (const key of Object.keys(rec)) {
      if (!headers.includes(key)) headers.push(key);
    }
  }
  const lines: string[] = [];
  lines.push(headers.map((h) => escapeCell(h, delimiter, quoteAll)).join(delimiter));
  for (const rec of records) {
    lines.push(headers.map((h) => escapeCell(cellToString(rec[h]), delimiter, quoteAll)).join(delimiter));
  }
  return lines.join("\n") + "\n";
}

function escapeCell(value: string, delimiter: string, quoteAll: boolean): string {
  if (quoteAll || value.includes(delimiter) || value.includes('"') || value.includes("\n") || value.includes("\r")) {
    return '"' + value.replace(/"/g, '""') + '"';
  }
  return value;
}

function cellToString(cell: Cell): string {
  if (cell === null || cell === undefined) return "";
  if (typeof cell === "object") return JSON.stringify(cell);
  return String(cell);
}

function dedupeHeaders(raw: string[]): string[] {
  const seen = new Map<string, number>();
  return raw.map((h) => {
    const base = h.trim() === "" ? "column" : h.trim();
    const count = seen.get(base) ?? 0;
    seen.set(base, count + 1);
    return count === 0 ? base : `${base}_${count + 1}`;
  });
}

function inferScalar(raw: string): Cell {
  if (raw === "") return null;
  if (raw === "true") return true;
  if (raw === "false") return false;
  if (raw === "null") return null;
  if (/^-?(0|[1-9]\d*)(\.\d+)?([eE][+-]?\d+)?$/.test(raw.trim())) {
    const n = Number(raw);
    if (Number.isFinite(n)) return n;
  }
  return raw;
}
