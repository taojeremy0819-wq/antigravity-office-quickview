# Office 与 PDF 文档一键预览链接

每当创建、修改或交付 `.docx`、`.xlsx`、`.xls`、`.csv`、`.tsv`、`.pptx`、`.pdf` 成品文件时，自动在回复中附带 `office-quickview` 右侧栏预览链接：

- **1–3 个文件**：逐个附上 `[预览 <文件名>](sidecar://office-quickview/viewer/?file=<URL-encoded-absolute-path>)`
- **>3 个文件**：附上主要成品链接，并在末尾附上 `[打开文档预览](sidecar://office-quickview/viewer/)`

路径使用正斜杠 `/`，并对空格 (`%20`)、`(` (`%28`)、`)` (`%29`)、`#` (`%23`) 等特殊字符进行 URL 编码。对于非 Office/PDF 的普通代码或纯文本文件跳过此规则。
