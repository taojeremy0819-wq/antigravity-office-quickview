# Office QuickView (office-quickview)

**English** | [简体中文](README.zh-CN.md)

<p align="left">
  <img src="https://img.shields.io/badge/License-MIT-10b981?style=flat-square" alt="MIT License" />
  <img src="https://img.shields.io/badge/Runtime-100%25%20Offline-6366f1?style=flat-square" alt="100% Offline" />
  <img src="https://img.shields.io/badge/Mode-Read--Only-3b82f6?style=flat-square" alt="Read-Only" />
  <img src="https://img.shields.io/badge/Node-%3E%3D20.0.0-14b8a6?style=flat-square" alt="Node >= 20" />
  <img src="https://img.shields.io/badge/Language-EN%20%7C%20%E7%AE%80%E4%BD%93%E4%B8%AD%E6%96%87-f59e0b?style=flat-square" alt="EN | 简体中文" />
</p>

A minimalist, strictly read-only, 100% offline side-pane document previewer for **Google Antigravity**. Click any AI-generated **Word, Excel, PowerPoint, or PDF** file link directly inside your conversation to inspect it without leaving Antigravity or launching desktop Office.

## Preview

<p align="center">
  <img src="docs/preview-en.png" alt="Office QuickView English Preview" width="720" />
</p>

## Why This Plugin

- **One job, done cleanly**: Read-only preview only — no file tree, no editor, no write-back endpoints, no trace pane.
- **No workspace restriction**: Preview files in your project folder, Desktop, or Antigravity's default `scratch` directory.
- **100% offline**: All frontend renderers (including PDF CJK `cmaps` and standard fonts) are bundled inside `vendor/`. No `npm install`, zero external CDNs.
- **Bilingual (English / Simplified Chinese)**: Automatically detects your browser/system language (`en` or `zh-CN`), with a one-click **`中 / EN`** toggle right in the top bar (saved in `localStorage`).
- **Clear, explicit errors**: Missing files, unsupported formats, or oversized files display crisp localized error messages with a retry button.

## Supported Formats

| Format | Extensions | Capabilities |
| :--- | :--- | :--- |
| **Word** | `.docx` | Native `docx-preview` layout & embedded images, headers/footers/footnotes, collapsible heading outline (H1–H4), 60%–180% zoom |
| **Excel / CSV** | `.xlsx`, `.xls`, `.csv`, `.tsv` | Multi-sheet tabs, merged cells, sticky headers & row numbers, UTF-8 / GB18030 auto-detection, live keyword filter, pagination (300 rows/page) |
| **PowerPoint** | `.pptx` | Pure-JS OOXML slide renderer (theme colors, shapes/textboxes, images, tables, groups), auto-fit scaling, toolbar & `← / →` navigation, speaker notes |
| **PDF** | `.pdf` | Offline `PDF.js` rendering (169 CJK `cmaps` + 16 standard fonts), viewport lazy rendering, page jump & zoom |

> Follows host light/dark theme variables while keeping Word / PPT / PDF pages crisp white (`#ffffff`).

## Installation

### Requirements

- **Google Antigravity** (supporting `plugin.json` and `SIDECAR_UI_ENTRYPOINT_AUX_PANE`)
- **Node.js `>= 20.0.0`**

> Keep the extracted/cloned folder name as **`office-quickview`** to match `plugin.json`.

### Option 1: Download Release ZIP

Download **`office-quickview-v1.1.0.zip`** from the [Releases page](https://github.com/taojeremy0819-wq/antigravity-office-quickview/releases) and extract it into:
- **Windows**: `%USERPROFILE%\.gemini\config\plugins\office-quickview`
- **macOS / Linux**: `~/.gemini/config/plugins/office-quickview`

### Option 2: Git Clone

**Windows (PowerShell):**
```powershell
$pluginsDir = Join-Path $env:USERPROFILE ".gemini\config\plugins"
New-Item -ItemType Directory -Force -Path $pluginsDir | Out-Null
git clone https://github.com/taojeremy0819-wq/antigravity-office-quickview.git (Join-Path $pluginsDir "office-quickview")
```

**macOS / Linux (Bash):**
```bash
mkdir -p ~/.gemini/config/plugins
git clone https://github.com/taojeremy0819-wq/antigravity-office-quickview.git ~/.gemini/config/plugins/office-quickview
```

Restart Antigravity (or refresh plugins) after installation. You will find **Office QuickView** under **Plugins / Customizations**.

## Usage

1. **Click any document link** in chat: `.docx`, `.xlsx`, `.xls`, `.csv`, `.tsv`, `.pptx`, and `.pdf` are registered in `sidecar.json`, so clicking a standard link opens it in the right pane automatically.
2. **Open manually**: Click `+` at the top of Antigravity's right pane and select **Office QuickView** to browse recent outputs or paste any absolute file path.
3. **Switch language**: Click **`中 / EN`** in the top-right toolbar to switch immediately between English and Simplified Chinese.

## Security & Privacy

- **Loopback only**: Binds solely to `127.0.0.1` via Antigravity's official `sidecar_sdk`.
- **Token auth**: All file endpoints (`/api/file-info`, `/api/file-raw`, `/api/recent`) require `POST` with a valid `X-Sidecar-Token`.
- **Strictly read-only**: No write, edit, delete, or external command execution APIs.
- **Path & extension allowlist**: Blocks relative paths, null bytes, and Windows device paths (`\\.\` / `\\?\`). Enforces a 64 MB per-file limit.
- **DOCX DOM sanitization**: Strips `script`, `iframe`, `object`, `embed`, `form`, and inline event handlers; blocks external network images (allows only `blob:` and `data:image/`).
- **Zero network / zero telemetry**: Never loads external CDNs or uploads document content.

## Self-Test

Run the built-in end-to-end self-test (uses temporary synthetic files and cleans up automatically):

```bash
node sidecars/viewer/server.mjs --self-test
```

## Credits & Third-Party Notices

Full license texts are available in [THIRD_PARTY_NOTICES.md](./THIRD_PARTY_NOTICES.md):

- **[burnerous/antigravity-sidecar-studio](https://github.com/burnerous/antigravity-sidecar-studio)** (MIT License, Copyright (c) 2026 Lu0H1N)
  - Our pure-JS read-only PPTX parser/renderer (`sidecars/viewer/public/pptx-renderer.js`) is distilled and adapted from `pptx-viewer.js`, keeping only read-only rendering (all editing/commenting/conversion features removed).
  - Also informed our Antigravity sidecar static asset routing and offline vendor packaging.
- **Bundled offline libraries**:
  - [JSZip](https://stuk.github.io/jszip/) (MIT / GPL-3.0)
  - [docx-preview](https://github.com/VolodymyrBaydalka/docxjs) (Apache-2.0)
  - [SheetJS (`xlsx@0.20.3`)](https://sheetjs.com/) (Apache-2.0)
  - [PDF.js (`pdfjs-dist@3.11.174`)](https://mozilla.github.io/pdf.js/) (Apache-2.0, with `cmaps/` and `standard_fonts/`)
- **Host SDK**: Google Antigravity `sidecar_sdk`.

## License

Original code is released under the [MIT License](./LICENSE). Bundled third-party libraries remain under their respective licenses.
