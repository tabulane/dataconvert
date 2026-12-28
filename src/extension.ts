import * as vscode from "vscode";
import { planBatch } from "./batch";
import { convert, detectFormat, type DataFormat } from "./convert";
import { LicenseManager } from "./license";

/** Free preview converts at most this many records. Pro removes the limit. */
const FREE_RECORD_LIMIT = 200;

const OUTPUT_EXTENSION: Record<DataFormat, string> = {
  json: "json",
  csv: "csv",
  tsv: "tsv",
  yaml: "yaml",
};

const OUTPUT_LANGUAGE: Record<DataFormat, string> = {
  json: "json",
  csv: "csv",
  tsv: "tsv",
  yaml: "yaml",
};

export function activate(context: vscode.ExtensionContext): void {
  const license = new LicenseManager(
    {
      get: (key) => context.secrets.get(key),
      store: (key, value) => context.secrets.store(key, value),
      delete: (key) => context.secrets.delete(key),
    },
    () => vscode.workspace.getConfiguration("dataconvert").get<string>("gumroadProductId", ""),
    fetch,
    () => vscode.workspace.getConfiguration("dataconvert").get<string>("allAccessProductId", "")
  );

  const statusBar = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Right, 100);
  statusBar.command = "dataconvert.showLicenseStatus";
  context.subscriptions.push(statusBar);

  const refreshStatusBar = async (): Promise<void> => {
    statusBar.text = (await license.isPro()) ? "$(key) DataConvert Pro" : "$(key) DataConvert Free";
    statusBar.tooltip = "DataConvert license status";
    statusBar.show();
  };
  void refreshStatusBar();

  // Silently re-check a stored key on startup (does not increment uses).
  void license.recheckStored().then(refreshStatusBar, refreshStatusBar);

  const promptUpgrade = async (reason: string): Promise<void> => {
    const purchase = await vscode.window.showWarningMessage(reason, "Buy Pro", "Enter License Key");
    if (purchase === "Buy Pro") {
      await vscode.commands.executeCommand("dataconvert.openPurchasePage");
    } else if (purchase === "Enter License Key") {
      await vscode.commands.executeCommand("dataconvert.activateLicense");
    }
  };

  type ConvertMode = "preview" | "export" | "replace";

  const runConversion = async (target: DataFormat, mode: ConvertMode): Promise<void> => {
    const editor = vscode.window.activeTextEditor;
    if (!editor) {
      void vscode.window.showErrorMessage("Open a JSON, CSV, TSV or YAML file first.");
      return;
    }

    const selection = editor.selection;
    const text = selection && !selection.isEmpty
      ? editor.document.getText(selection)
      : editor.document.getText();
    if (!text.trim()) {
      void vscode.window.showErrorMessage("There is no text to convert.");
      return;
    }

    const isPro = await license.isPro();
    if (mode === "export" && !isPro) {
      await promptUpgrade("File export is a Pro feature. Preview conversion is free.");
      return;
    }

    const source = detectFormat(text, editor.document.fileName);
    if (source === target) {
      void vscode.window.showInformationMessage(`This is already ${target.toUpperCase()}.`);
      return;
    }

    const config = vscode.workspace.getConfiguration("dataconvert");
    let result;
    try {
      result = convert(text, source, target, {
        delimiter: target === "csv" ? config.get<string>("csvDelimiter", ",") : undefined,
        indent: config.get<number>("indent", 2),
        quoteAll: config.get<boolean>("csvQuoteAll", false),
        maxRecords: isPro ? undefined : FREE_RECORD_LIMIT,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      void vscode.window.showErrorMessage(`Conversion failed: ${message}`);
      return;
    }

    if (mode === "export") {
      const sourceName = editor.document.fileName.split(/[\\/]/).pop()?.replace(/\.[^.]+$/, "") ?? "converted";
      const uri = await vscode.window.showSaveDialog({
        defaultUri: vscode.Uri.joinPath(
          vscode.workspace.workspaceFolders?.[0]?.uri ?? vscode.Uri.file("/"),
          `${sourceName}.${OUTPUT_EXTENSION[target]}`
        ),
        filters: { Converted: [OUTPUT_EXTENSION[target]] },
      });
      if (!uri) return;
      await vscode.workspace.fs.writeFile(uri, new TextEncoder().encode(result.text));
      void vscode.window.showInformationMessage(`Saved ${uri.fsPath}`);
      return;
    }

    if (mode === "replace") {
      // Never silently truncate the user's own file: abort in Free mode when
      // the conversion would lose records instead of the document.
      if (result.truncated && !isPro) {
        await promptUpgrade(
          `This conversion has ${result.recordCount} records, more than the free limit of ${FREE_RECORD_LIMIT}. The file was not changed.`
        );
        return;
      }
      const document = editor.document;
      const range =
        selection && !selection.isEmpty
          ? selection
          : new vscode.Range(document.positionAt(0), document.positionAt(document.getText().length));
      await editor.edit((builder) => builder.replace(range, result.text));
      return;
    }

    const doc = await vscode.workspace.openTextDocument({
      content: result.text,
      language: OUTPUT_LANGUAGE[target],
    });
    await vscode.window.showTextDocument(doc);

    if (result.truncated) {
      await promptUpgrade(
        `Free preview is limited to the first ${FREE_RECORD_LIMIT} records (found ${result.recordCount}). Pro removes the limit and enables file export.`
      );
    }
  };

  const pickTarget = async (): Promise<DataFormat | undefined> => {
    const picked = await vscode.window.showQuickPick(
      [
        { label: "JSON", value: "json" as DataFormat, description: "Structured data output" },
        { label: "CSV", value: "csv" as DataFormat, description: "Spreadsheet-friendly output" },
        { label: "TSV", value: "tsv" as DataFormat, description: "Tab-separated output" },
        { label: "YAML", value: "yaml" as DataFormat, description: "Human-readable config output" },
      ],
      { placeHolder: "Convert to..." }
    );
    return picked?.value;
  };

  context.subscriptions.push(
    vscode.commands.registerCommand("dataconvert.convert", async () => {
      const target = await pickTarget();
      if (target) await runConversion(target, "preview");
    }),
    vscode.commands.registerCommand("dataconvert.convertToJson", () => runConversion("json", "preview")),
    vscode.commands.registerCommand("dataconvert.convertToCsv", () => runConversion("csv", "preview")),
    vscode.commands.registerCommand("dataconvert.convertToTsv", () => runConversion("tsv", "preview")),
    vscode.commands.registerCommand("dataconvert.convertToYaml", () => runConversion("yaml", "preview")),
    vscode.commands.registerCommand("dataconvert.replaceConverted", async () => {
      const target = await pickTarget();
      if (target) await runConversion(target, "replace");
    }),
    vscode.commands.registerCommand("dataconvert.exportConverted", async () => {
      const target = await pickTarget();
      if (target) await runConversion(target, "export");
    }),
    vscode.commands.registerCommand("dataconvert.batchConvert", async () => {
      if (!(await license.isPro())) {
        await promptUpgrade("Folder batch conversion is a Pro feature.");
        return;
      }
      const target = await pickTarget();
      if (!target) return;
      const defaultUri = vscode.workspace.workspaceFolders?.[0]?.uri;
      const inputFolders = await vscode.window.showOpenDialog({
        canSelectFiles: false,
        canSelectFolders: true,
        canSelectMany: false,
        openLabel: "Select input folder",
        defaultUri,
      });
      if (!inputFolders?.[0]) return;
      const outputFolders = await vscode.window.showOpenDialog({
        canSelectFiles: false,
        canSelectFolders: true,
        canSelectMany: false,
        openLabel: "Select output folder",
        defaultUri: inputFolders[0],
      });
      if (!outputFolders?.[0]) return;

      const inputDir = inputFolders[0];
      const outputDir = outputFolders[0];
      const entries = await vscode.workspace.fs.readDirectory(inputDir);
      const fileNames = entries
        .filter(([, type]) => type === vscode.FileType.File)
        .map(([name]) => name);
      const plan = planBatch(fileNames, target);
      const config = vscode.workspace.getConfiguration("dataconvert");

      let converted = 0;
      let failed = 0;
      const total = plan.candidates.length;
      await vscode.window.withProgress(
        {
          location: vscode.ProgressLocation.Notification,
          title: `DataConvert: converting to ${target.toUpperCase()}`,
          cancellable: false,
        },
        async (progress) => {
          let done = 0;
          for (const candidate of plan.candidates) {
            try {
              const bytes = await vscode.workspace.fs.readFile(
                vscode.Uri.joinPath(inputDir, candidate.inputName)
              );
              const text = new TextDecoder().decode(bytes);
              const result = convert(text, candidate.source, target, {
                delimiter: target === "csv" ? config.get<string>("csvDelimiter", ",") : undefined,
                indent: config.get<number>("indent", 2),
                quoteAll: config.get<boolean>("csvQuoteAll", false),
              });
              await vscode.workspace.fs.writeFile(
                vscode.Uri.joinPath(outputDir, candidate.outputName),
                new TextEncoder().encode(result.text)
              );
              converted++;
            } catch {
              failed++;
            }
            done++;
            progress.report({
              message: `${done}/${total}`,
              increment: total > 0 ? 100 / total : 100,
            });
          }
        }
      );

      void vscode.window.showInformationMessage(
        `Batch conversion finished: ${converted} converted, ${plan.skipped.length} skipped, ${failed} failed.`
      );
    }),
    vscode.commands.registerCommand("dataconvert.openPurchasePage", async () => {
      const url = vscode.workspace.getConfiguration("dataconvert").get<string>("purchaseUrl", "").trim();
      if (!url) {
        void vscode.window.showWarningMessage(
          "The purchase URL is not configured yet. Set dataconvert.purchaseUrl (see LAUNCH_CHECKLIST.md)."
        );
        return;
      }
      await vscode.env.openExternal(vscode.Uri.parse(url));
    }),
    vscode.commands.registerCommand("dataconvert.activateLicense", async () => {
      const key = await vscode.window.showInputBox({
        title: "DataConvert Pro",
        prompt: "Paste the license key from your Gumroad receipt",
        password: true,
        ignoreFocusOut: true,
        validateInput: (value) => (value.trim() ? undefined : "License key is required."),
      });
      if (!key) return;

      const outcome = await vscode.window.withProgress(
        { location: vscode.ProgressLocation.Notification, title: "Verifying license on Gumroad...", cancellable: false },
        () => license.verify(key, true)
      );

      if (outcome.ok) {
        void vscode.window.showInformationMessage("DataConvert Pro is activated. Thank you!");
      } else {
        void vscode.window.showErrorMessage(`Activation failed: ${outcome.reason}`);
      }
      await refreshStatusBar();
    }),
    vscode.commands.registerCommand("dataconvert.deactivateLicense", async () => {
      await license.deactivate();
      await refreshStatusBar();
      void vscode.window.showInformationMessage("License key removed from this installation.");
    }),
    vscode.commands.registerCommand("dataconvert.showLicenseStatus", async () => {
      if (await license.isPro()) {
        const state = await license.getState();
        void vscode.window.showInformationMessage(
          `DataConvert Pro is active.${state ? ` Verified at ${state.verifiedAt}.` : ""}`
        );
      } else {
        await promptUpgrade("DataConvert is running in Free mode.");
      }
    })
  );
}

export function deactivate(): void {
  // Nothing to dispose manually; SecretStorage persists the license.
}
