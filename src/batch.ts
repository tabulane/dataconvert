import { detectFormat, type DataFormat } from "./convert";

export interface BatchCandidate {
  /** File name only (no directory), e.g. "users.json". */
  inputName: string;
  /** Planned output file name, e.g. "users.csv". */
  outputName: string;
  source: DataFormat;
}

export interface BatchPlan {
  candidates: BatchCandidate[];
  skipped: { name: string; reason: string }[];
}

const SUPPORTED_EXTENSIONS = new Set(["json", "csv", "tsv", "yaml", "yml"]);

/**
 * Plan a folder batch conversion (pure function, no VS Code APIs).
 *
 * Files already in the target format and unsupported files are skipped.
 * Output name collisions are disambiguated with _1, _2, ... suffixes.
 */
export function planBatch(fileNames: string[], target: DataFormat): BatchPlan {
  const candidates: BatchCandidate[] = [];
  const skipped: { name: string; reason: string }[] = [];
  const usedOutputNames = new Set<string>();

  for (const name of fileNames) {
    const ext = name.split(".").pop()?.toLowerCase() ?? "";
    if (!SUPPORTED_EXTENSIONS.has(ext)) {
      skipped.push({ name, reason: "unsupported format" });
      continue;
    }
    const source = detectFormat("", name);
    if (source === target) {
      skipped.push({ name, reason: `already ${target.toUpperCase()}` });
      continue;
    }
    const base = name.slice(0, name.length - ext.length - 1) || "converted";
    let outputName = `${base}.${target}`;
    let counter = 1;
    while (usedOutputNames.has(outputName.toLowerCase())) {
      counter++;
      outputName = `${base}_${counter}.${target}`;
    }
    usedOutputNames.add(outputName.toLowerCase());
    candidates.push({ inputName: name, outputName, source });
  }

  return { candidates, skipped };
}
