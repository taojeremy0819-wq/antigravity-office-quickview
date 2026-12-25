# 文档快速预览 (office-quickview)

<p align="left">
  <img src="https://img.shields.io/badge/License-MIT-10b981?style=flat-square" alt="MIT License" />
  <img src="https://img.shields.io/badge/Runtime-100%25%20Offline-6366f1?style=flat-square" alt="100% Offline" />
  <img src="https://img.shields.io/badge/Mode-Read--Only-3b82f6?style=flat-square" alt="Read-Only" />
  <img src="https://img.shields.io/badge/Node-%3E%3D20.0.0-14b8a6?style=flat-square" alt="Node >= 20" />
</p>

面向 **Google Antigravity** 的极简、纯只读、100% 离线右侧栏文档预览插件。让你在对话里直接点开 AI 生成的 **Word、Excel、PPT、PDF** 成品核对内容，无需切出软件打开本机 Office，也不受当前工作区限制。

## 为什么做这个插件

- **只做好一件事：只读预览**——没有文件树、没有编辑器、没有写回逻辑、没有对话轨迹面板，界面干净轻量。
- **不限工作区目录**——无论是项目目录、桌面还是 Antigravity 默认 `scratch` 暂存目录里的成品，点一下就能预览。
- **100% 离线可用**——全部前端渲染引擎（含 PDF 中文 `cmaps` 与标准字体）已内置在 `vendor/` 目录，解压/克隆即用，无需 `npm install`，零外部 CDN 请求。
- **明确报错、不吞异常**——文件缺失、格式不支持或体积超限时，直接给出清晰的中文原因提示与重试按钮。

## 支持格式与功能

| 格式 | 扩展名 | 支持特性 |
| :--- | :--- | :--- |
| **Word** | `.docx` | `docx-preview` 原生排版与内嵌图片预览、页眉/页脚/脚注、可折叠标题大纲（H1–H4）、60%–180% 缩放 |
| **Excel / CSV** | `.xlsx`, `.xls`, `.csv`, `.tsv` | 多工作表底部标签切换、合并单元格渲染、表头与行号吸顶、CSV/TSV 的 UTF-8 与 GB18030 自动识别、关键词实时筛选、大表分页（每页 300 行） |
| **PowerPoint** | `.pptx` | 纯 JS OOXML 幻灯片渲染（主题色、形状/文本框、图片、表格、组合图形）、自动等比缩放、工具栏与键盘 `← / →` 翻页、演讲者备注展开 |
| **PDF** | `.pdf` | `PDF.js` 离线渲染（内置 169 个中文 `cmaps` 与 16 个标准字体）、按视口懒渲染、页码跳转与缩放 |

> **说明**：插件遵循宿主亮/暗主题变量，同时保持 Word / PPT / PDF 纸面为纯白 `#ffffff`，避免深色模式下排版偏色。

## 快速安装

### 环境要求

- **Google Antigravity**（支持 `plugin.json` 与 `SIDECAR_UI_ENTRYPOINT_AUX_PANE`）
- **Node.js `>= 20.0.0`**

> **重要**：请确保克隆后的文件夹名称保持为 **`office-quickview`**（不要改名），以匹配内置规则中的 `sidecar://office-quickview/viewer/` 一键预览链接。

### Windows (PowerShell)

```powershell
$pluginsDir = Join-Path $env:USERPROFILE ".gemini\config\plugins"
New-Item -ItemType Directory -Force -Path $pluginsDir | Out-Null
git clone https://github.com/taojeremy0819-wq/antigravity-office-quickview.git (Join-Path $pluginsDir "office-quickview")
```

### macOS / Linux (Bash)

```bash
mkdir -p ~/.gemini/config/plugins
git clone https://github.com/taojeremy0819-wq/antigravity-office-quickview.git ~/.gemini/config/plugins/office-quickview
```

安装完成后，**重启一下 Antigravity**（或刷新插件缓存），即可在左侧 **Plugins / Customizations** 中看到 **文档快速预览**。

## 使用方式

1. **对话内一键预览**：插件自带规则 [rules/AGENTS.md](./rules/AGENTS.md)，当 AI 生成、修改或交付 Office / PDF 成品时，会自动附带类似 `[预览 报告.docx](sidecar://office-quickview/viewer/?file=...)` 的右侧栏预览链接，点一下即可查看。
2. **手动打开面板**：在 Antigravity 右侧栏顶部点 `+` 选择 **文档预览**，即可：
   - 浏览最近生成的成品列表（自动扫描当前工作区与 `~/.gemini/antigravity/scratch`）；
   - 或在输入框粘贴任意本地绝对路径（如 `C:\path\to\file.docx` 或 `/path/to/file.pdf`）回车预览。

## 安全与隐私机制

- **仅绑定本地回环**：通过 Antigravity 官方 `sidecar_sdk` 仅监听 `127.0.0.1`，不对外网或局域网暴露端口。
- **Token 鉴权**：所有文件 API（`/api/file-info`、`/api/file-raw`、`/api/recent`）均为 `POST` 请求，由 `sidecar_sdk` 强制校验 `X-Sidecar-Token`。
- **纯只读无副作用**：不提供任何写入、编辑、删除或执行外部程序的接口。
- **路径与格式白名单**：拒绝相对路径、空字节与系统设备路径（`\\.\` / `\\?\`）；仅允许白名单后缀（`.docx` / `.xlsx` / `.xls` / `.csv` / `.tsv` / `.pptx` / `.pdf`），单文件上限 64 MB。
- **DOCX DOM 净化**：移除潜在的 `script` / `iframe` / `object` / `embed` / `form` 与内联事件属性，拦截外部网络图片，仅允许 `blob:` 和 `data:image/` 资源。
- **零联网与零遥测**：不加载任何外部 CDN，不上传任何文档内容或使用统计。

## 本地自测

插件内置独立端到端自测脚本（仅使用临时虚拟测试文件，不依赖个人数据，跑完自动清理）：

```bash
node sidecars/viewer/server.mjs --self-test
```

自测会验证：
- 静态资源与 `vendor/pdfjs/cmaps/` 均正常返回 HTTP 200；
- 无 Token 访问 API 返回 HTTP 401；
- 非白名单文件后缀返回 HTTP 403；
- 临时虚拟 `.docx` / `.csv` 文件信息与字节读取完整一致；
- `/api/recent` 目录扫描功能正常。

## 致谢与参考来源

本项目在设计与实现上参考并感谢以下优秀开源项目（详见 [THIRD_PARTY_NOTICES.md](./THIRD_PARTY_NOTICES.md)）：

- **[burnerous/antigravity-sidecar-studio](https://github.com/burnerous/antigravity-sidecar-studio)**（MIT License, Copyright (c) 2026 Lu0H1N）
  - 本项目的 **PPTX 纯前端只读解析与渲染核心**（`sidecars/viewer/public/pptx-renderer.js`）精简并改编自该项目的 `pptx-viewer.js`，仅保留只读解析与渲染逻辑，已移除所有编辑、写回、批注及外部转换功能。
  - 同时参考了其在 Antigravity Sidecar 静态资源分发、`sidecar://` 深链传参以及离线渲染依赖组织方面的实践经验。
- **内置离线渲染库**：
  - [JSZip](https://stuk.github.io/jszip/)（MIT / GPL-3.0）
  - [docx-preview](https://github.com/VolodymyrBaydalka/docxjs)（Apache-2.0）
  - [SheetJS (`xlsx@0.20.3`)](https://sheetjs.com/)（Apache-2.0）
  - [PDF.js (`pdfjs-dist@3.11.174`)](https://mozilla.github.io/pdf.js/)（Apache-2.0，含 `cmaps/` 与 `standard_fonts/`）
- **宿主框架**：Google Antigravity `sidecar_sdk`。

## 目录结构

```text
office-quickview/
├── plugin.json
├── LICENSE
├── README.md
├── THIRD_PARTY_NOTICES.md
├── .gitignore
├── rules/
│   └── AGENTS.md
└── sidecars/
    └── viewer/
        ├── sidecar.json
        ├── server.mjs
        ├── public/
        │   ├── index.html
        │   ├── styles.css
        │   ├── pptx-renderer.js
        │   └── app.js
        └── vendor/
            ├── jszip.min.js
            ├── docx-preview.min.js
            ├── xlsx.full.min.js
            └── pdfjs/
                ├── pdf.min.js
                ├── pdf.worker.min.js
                ├── cmaps/
                └── standard_fonts/
```

## License

本项目自有代码基于 [MIT License](./LICENSE) 开源；打包的第三方库各自遵循其原始开源协议，详见 [THIRD_PARTY_NOTICES.md](./THIRD_PARTY_NOTICES.md)。
