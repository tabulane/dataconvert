# DataConvert — JSON / CSV / TSV / YAML Converter for VS Code

Convert data between JSON, CSV, TSV and YAML without uploading your files anywhere.
All conversions run locally in the editor.

## Features

- Convert the current selection or file between **JSON, CSV, TSV and YAML**
- Automatic source-format detection from the file extension or content
- CSV/TSV parsing with quoted fields and embedded newlines
- Scalar inference when converting CSV to JSON/YAML (`42` → number, `true` → boolean)
- Preview the result in a new editor tab, replace the current text in place
  (never silently truncates your file in Free mode), or save it directly to disk
- **Batch-convert a whole folder** to another format (Pro), with a
  converted / skipped / failed summary

## Free vs Pro

| Feature | Free | Pro |
|---|:---:|:---:|
| Preview conversion | ✓ (first 200 records) | ✓ unlimited |
| Convert and replace in place | ✓ (within the limit) | ✓ unlimited |
| Export converted result to a file | — | ✓ |
| Batch-convert a folder | — | ✓ |
| License activation | — | ✓ |

Pro is a one-time purchase licence sold through Gumroad:
<https://tabulane.gumroad.com/l/dataconvert-pro>. Buy the licence there,
then run **DataConvert: Activate License Key** and paste the key from your receipt.
The Marketplace listing itself never asks for your legal name or address.

## Commands

- `DataConvert: Convert to...` — pick a target format and preview
- `DataConvert: Convert to JSON / CSV / TSV / YAML` — preview directly
- `DataConvert: Convert and Replace` — convert the selection/file in place
- `DataConvert: Export Converted File (Pro)` — save directly to disk
- `DataConvert: Batch Convert Folder (Pro)` — convert every supported file
  in a folder (non-recursive) into an output folder
- `DataConvert: Activate License Key`
- `DataConvert: Show License Status`

## Settings

- `dataconvert.csvDelimiter` — delimiter for CSV output (default `,`)
- `dataconvert.csvQuoteAll` — quote every CSV/TSV cell (default `false`)
- `dataconvert.indent` — indentation width for JSON/YAML output (default `2`)

## Privacy

- Conversions happen entirely on your machine. Your data is never sent to a server.
- The only network request this extension makes is license verification:
  when you activate (or VS Code starts with a stored key), the license key and
  the product id are sent to Gumroad's verification endpoint.
- The license key is stored in VS Code **SecretStorage**, never in plaintext settings.
- Gumroad acts as the merchant of record: it handles payment, sales tax/VAT and
  refunds. Buyers see only the store/profile name and a support email.

## License & Terms

The source code in this repository is MIT licensed (see `LICENSE`).

Pro features are commercial software licensed to the purchaser through Gumroad:
one license key per purchaser (or per seat, where seat purchase is enabled),
for use on your own machines. Redistributing the packaged extension (.vsix),
sharing or reselling license keys, and removing copyright notices are not
permitted. Gumroad can revoke keys for purchases that are refunded or charged back.

## More from Tabulane

- [MdTable](https://marketplace.visualstudio.com/items?itemName=tabulane.mdtable) — Format and convert Markdown tables.
- [EnvManager](https://marketplace.visualstudio.com/items?itemName=tabulane.envmanager-pro) — Mask and validate .env files.
- [RegexLab](https://marketplace.visualstudio.com/items?itemName=tabulane.regexlab) — Test regex, highlight matches and generate code.
- [CronExplain](https://marketplace.visualstudio.com/items?itemName=tabulane.cronexplain) — Explain cron expressions and preview next runs.
- [PortDeck](https://marketplace.visualstudio.com/items?itemName=tabulane.portdeck) — See listening ports and free busy ports.
- [DriftGuard](https://marketplace.visualstudio.com/items?itemName=tabulane.driftguard) — Scan for leaked secrets and .env drift.
- [ReleaseNote](https://marketplace.visualstudio.com/items?itemName=tabulane.releasenote) — Generate release notes from git history.
- [AiCommitMate](https://marketplace.visualstudio.com/items?itemName=tabulane.aicommitmate) — Generate commit messages from your staged diff (BYOK AI).
- [ApiDeck](https://marketplace.visualstudio.com/items?itemName=tabulane.apideck-runner) — Run .http requests and inspect API responses.
- [LogLens](https://marketplace.visualstudio.com/items?itemName=tabulane.loglens-plus) — Filter, summarize and export log files.
- [TeamConfigSync](https://marketplace.visualstudio.com/items?itemName=tabulane.teamconfigsync) — Share and compare VS Code settings with your team.
- [UpdateRadar](https://marketplace.visualstudio.com/items?itemName=tabulane.updateradar) — Check npm dependencies against the registry.

All run locally, with optional Pro licenses via Gumroad.
