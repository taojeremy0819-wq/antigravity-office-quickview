# 第三方开源组件与代码说明

`office-quickview` 仅作为极简只读的本地文档预览侧边栏插件运行，全部前端渲染库均已打包于本地，无外部网络请求、无遥测、无编辑写回逻辑。

## 参考与复用说明

- **PPTX 纯前端只读解析与渲染核心**（`sidecars/viewer/public/pptx-renderer.js`）
  - 精简并改编自 [antigravity-sidecar-studio](https://github.com/burnerous/antigravity-sidecar-studio)（MIT License, Copyright (c) 2026 Lu0H1N (burnerous)），仅保留只读解析与渲染逻辑，已移除所有编辑、写回、批注与外部转换代码。

```text
MIT License

Copyright (c) 2026 Lu0H1N (burnerous)

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

## 本地打包的离线渲染库

- `vendor/jszip.min.js` — JSZip (MIT / GPL-3.0 dual license)
- `vendor/docx-preview.min.js` — docx-preview (Apache-2.0)
- `vendor/xlsx.full.min.js` — SheetJS Community Edition `xlsx@0.20.3` (Apache-2.0)
- `vendor/pdfjs/` — PDF.js `pdfjs-dist@3.11.174` (Apache-2.0，含 `cmaps/` 与 `standard_fonts/`)
