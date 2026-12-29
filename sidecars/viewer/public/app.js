(function () {
  'use strict';

  const STAGE = document.getElementById('stage');
  const CONTROLS = document.getElementById('format-controls');
  const SHEET_BAR = document.getElementById('sheet-bar');
  const FILE_BADGE = document.getElementById('file-badge');
  const FILE_NAME = document.getElementById('file-name');
  const BTN_LANG = document.getElementById('btn-lang');
  const BTN_RELOAD = document.getElementById('btn-reload');
  const BTN_RECENT = document.getElementById('btn-recent');
  const RECENT_POPOVER = document.getElementById('recent-popover');
  const RECENT_POPOVER_TITLE = document.getElementById('recent-popover-title');
  const RECENT_POPOVER_LIST = document.getElementById('recent-popover-list');
  const BTN_RECENT_REFRESH = document.getElementById('btn-recent-refresh');

  const I18N = {
    en: {
      appTitle: 'Office QuickView',
      langToggle: '中',
      langTitle: 'Switch to Simplified Chinese / 切换为简体中文',
      reloadTitle: 'Reload',
      recentBtn: 'Recent ▾',
      recentBtnTitle: 'Switch recent documents',
      recentTitle: 'Recent Files',
      refresh: 'Refresh',
      loadingDoc: 'Loading document…',
      readingDoc: 'Reading document…',
      renderingDoc: 'Rendering document…',
      scanning: 'Scanning…',
      loading: 'Loading…',
      scanFailed: 'Scan failed',
      errorTitle: 'Unable to preview this document',
      unknownError: 'Unknown error',
      retry: 'Retry',
      emptyRecent: 'No Word / Excel / PPT / PDF files found yet.',
      emptyHeading: 'Preview local document (read-only)',
      pathPlaceholder: 'Paste full file path, e.g. C:\\path\\to\\file.docx',
      previewBtn: 'Preview',
      emptyHint: 'Supports .docx / .xlsx / .xls / .csv / .tsv / .pptx / .pdf from any local directory, 100% offline.',
      recentHeading: 'Recently generated files',
      externalImg: (alt) => `[External image: ${alt || 'blocked'}]`,
      missingDocxLib: 'Missing offline docx-preview library.',
      noOutline: 'No headings detected',
      outline: 'Outline',
      zoomOut: 'Zoom out',
      zoomReset: 'Reset zoom',
      zoomIn: 'Zoom in',
      missingXlsxLib: 'Missing offline SheetJS (xlsx) library.',
      noSheets: 'Workbook contains no sheets.',
      filterPlaceholder: 'Filter keywords…',
      emptySheet: 'This sheet is empty',
      matchedRows: (m, t) => `${m} / ${t} rows`,
      totalRows: (t) => `${t} rows`,
      missingPptxLib: 'Missing PPTX renderer module.',
      noSlides: 'Presentation contains no slides.',
      prevSlide: 'Previous slide (←)',
      nextSlide: 'Next slide (→)',
      notes: 'Notes',
      noNotes: '(No speaker notes on this slide)',
      missingPdfLib: 'Missing offline PDF.js library.',
      pdfPage: (n) => `Page ${n}`,
      unsupportedExt: (ext) => `Unsupported format: ${ext}`,
      readInfoFailed: (code) => `Failed to read file metadata (HTTP ${code})`,
      readRawFailed: (code) => `Failed to read file contents (HTTP ${code})`,
      errCodes: {
        EMPTY_PATH: () => 'File path cannot be empty.',
        ILLEGAL_PATH: () => 'File path contains illegal characters.',
        INVALID_FILE_URI: () => 'Unable to parse file:// URI.',
        DEVICE_PATH_FORBIDDEN: () => 'Access to system device paths is forbidden.',
        RELATIVE_PATH: () => 'Please enter a full absolute local path.',
        UNSUPPORTED_FORMAT: (d) => `Unsupported format (${d || 'no extension'}). Only Word, Excel, PPT, and PDF are supported.`,
        NOT_FOUND: (d) => `File not found: ${d}`,
        NO_PERMISSION: (d) => `Permission denied: ${d}`,
        STAT_FAILED: (d) => `Unable to read file metadata: ${d}`,
        NOT_A_FILE: () => 'Target path is not a regular file.',
        FILE_TOO_LARGE: (d) => `File is too large (${d} MB). Preview limit is 64 MB.`,
        SCAN_FAILED: () => 'Failed to scan recent files.',
      },
    },
    'zh-CN': {
      appTitle: '文档预览',
      langToggle: 'EN',
      langTitle: 'Switch to English / 切换为英文',
      reloadTitle: '重新加载',
      recentBtn: '最近文件 ▾',
      recentBtnTitle: '切换最近生成的文档',
      recentTitle: '最近成品',
      refresh: '刷新',
      loadingDoc: '正在加载文档…',
      readingDoc: '正在读取文档…',
      renderingDoc: '正在渲染文档…',
      scanning: '正在扫描…',
      loading: '加载中…',
      scanFailed: '扫描失败',
      errorTitle: '无法预览此文档',
      unknownError: '发生未知错误',
      retry: '重试',
      emptyRecent: '暂未扫描到 Word / Excel / PPT / PDF 文件。',
      emptyHeading: '打开本地文档预览（纯只读）',
      pathPlaceholder: '粘贴完整文件路径，如 C:\\path\\to\\file.docx',
      previewBtn: '预览',
      emptyHint: '支持 .docx / .xlsx / .xls / .csv / .tsv / .pptx / .pdf，不限工作区，纯离线本地渲染。',
      recentHeading: '最近生成的成品',
      externalImg: (alt) => `[外部图片: ${alt || '已屏蔽'}]`,
      missingDocxLib: '缺少 docx-preview 离线库',
      noOutline: '未检测到标题大纲',
      outline: '大纲',
      zoomOut: '缩小',
      zoomReset: '重置缩放',
      zoomIn: '放大',
      missingXlsxLib: '缺少 SheetJS (xlsx) 离线库',
      noSheets: '工作簿中没有可显示的工作表',
      filterPlaceholder: '筛选关键词…',
      emptySheet: '此工作表为空',
      matchedRows: (m, t) => `匹配 ${m} / ${t} 行`,
      totalRows: (t) => `${t} 行`,
      missingPptxLib: '缺少 PPTX 渲染模块',
      noSlides: 'PPTX 文件中没有可显示的幻灯片',
      prevSlide: '上一页 (←)',
      nextSlide: '下一页 (→)',
      notes: '备注',
      noNotes: '（本页无演讲者备注）',
      missingPdfLib: '缺少 PDF.js 离线库',
      pdfPage: (n) => `第 ${n} 页`,
      unsupportedExt: (ext) => `不支持的格式：${ext}`,
      readInfoFailed: (code) => `读取文件信息失败 (HTTP ${code})`,
      readRawFailed: (code) => `读取文件内容失败 (HTTP ${code})`,
      errCodes: {
        EMPTY_PATH: () => '文件路径不能为空',
        ILLEGAL_PATH: () => '文件路径包含非法字符',
        INVALID_FILE_URI: () => '无法解析 file:// 路径',
        DEVICE_PATH_FORBIDDEN: () => '禁止访问系统设备路径',
        RELATIVE_PATH: () => '请输入完整的本地绝对路径',
        UNSUPPORTED_FORMAT: (d) => `不支持的文件格式（${d || '无扩展名'}），仅支持 Word / Excel / PPT / PDF`,
        NOT_FOUND: (d) => `文件不存在：${d}`,
        NO_PERMISSION: (d) => `没有读取权限：${d}`,
        STAT_FAILED: (d) => `无法读取文件信息：${d}`,
        NOT_A_FILE: () => '目标路径不是普通文件',
        FILE_TOO_LARGE: (d) => `文件过大（${d} MB），预览上限为 64 MB`,
        SCAN_FAILED: () => '扫描最近文档失败',
      },
    },
  };

  function detectInitialLang() {
    try {
      const saved = localStorage.getItem('qv.lang');
      if (saved === 'en' || saved === 'zh-CN') return saved;
    } catch {}
    const nav = String(navigator.language || '').toLowerCase();
    return nav.startsWith('zh') ? 'zh-CN' : 'en';
  }

  let currentLang = detectInitialLang();
  function t() {
    return I18N[currentLang] || I18N.en;
  }

  function translateApiError(payload, fallback) {
    const dict = t();
    if (payload?.code && dict.errCodes[payload.code]) {
      return dict.errCodes[payload.code](payload.detail || '');
    }
    return payload?.error || fallback;
  }

  function applyStaticI18n() {
    const dict = t();
    document.documentElement.lang = currentLang;
    document.title = dict.appTitle;
    if (BTN_LANG) {
      BTN_LANG.textContent = dict.langToggle;
      BTN_LANG.title = dict.langTitle;
    }
    BTN_RELOAD.title = dict.reloadTitle;
    BTN_RECENT.textContent = dict.recentBtn;
    BTN_RECENT.title = dict.recentBtnTitle;
    if (RECENT_POPOVER_TITLE) RECENT_POPOVER_TITLE.textContent = dict.recentTitle;
    BTN_RECENT_REFRESH.textContent = dict.refresh;
    if (!currentFilePath) {
      FILE_NAME.textContent = dict.appTitle;
    }
  }

  const SHEET_PAGE_SIZE = 300;
  let currentFilePath = '';
  let loadSeq = 0;
  let activeCleanup = null;

  function clearEl(el) {
    while (el.firstChild) el.removeChild(el.firstChild);
  }

  function formatBytes(n) {
    const size = Number(n) || 0;
    if (size < 1024) return `${size} B`;
    if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
    return `${(size / (1024 * 1024)).toFixed(2)} MB`;
  }

  function formatTime(ms) {
    if (!ms) return '';
    try {
      const d = new Date(ms);
      const pad = (v) => String(v).padStart(2, '0');
      return `${d.getMonth() + 1}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
    } catch {
      return '';
    }
  }

  function colLetters(index) {
    let n = index + 1;
    let out = '';
    while (n > 0) {
      const rem = (n - 1) % 26;
      out = String.fromCharCode(65 + rem) + out;
      n = Math.floor((n - 1) / 26);
    }
    return out || 'A';
  }

  function apiFetch(url, body) {
    const fetcher = window.sidecar?.fetch || fetch;
    return fetcher(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body || {}),
    });
  }

  async function getWorkspaceUris() {
    if (typeof window.sidecar?.getWorkspaceUris !== 'function') return [];
    try {
      const uris = await Promise.race([
        window.sidecar.getWorkspaceUris(),
        new Promise((r) => setTimeout(() => r([]), 400)),
      ]);
      return Array.isArray(uris) ? uris : [];
    } catch {
      return [];
    }
  }

  function readFileParam() {
    const rawSearch =
      typeof window.__ANTIGRAVITY_SIDECAR_SEARCH__ === 'string' && window.__ANTIGRAVITY_SIDECAR_SEARCH__
        ? window.__ANTIGRAVITY_SIDECAR_SEARCH__
        : window.location.search || '';
    const params = new URLSearchParams(rawSearch.startsWith('?') ? rawSearch : `?${rawSearch}`);
    return params.get('file') || params.get('uri') || params.get('path') || '';
  }

  function setTabTitle(title) {
    try {
      window.sidecar?.ui?.setTabTitle?.(title || null);
    } catch {}
  }

  function showLoading(text) {
    clearEl(STAGE);
    const box = document.createElement('div');
    box.className = 'qv-center';
    box.textContent = text || t().loadingDoc;
    STAGE.appendChild(box);
  }

  function showError(message, onRetry) {
    clearEl(STAGE);
    const wrap = document.createElement('div');
    wrap.className = 'qv-center';
    const card = document.createElement('div');
    card.className = 'qv-error-box';

    const title = document.createElement('div');
    title.className = 'qv-error-title';
    title.textContent = t().errorTitle;

    const msg = document.createElement('div');
    msg.className = 'qv-error-msg';
    msg.textContent = message || t().unknownError;

    card.appendChild(title);
    card.appendChild(msg);

    if (typeof onRetry === 'function') {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'qv-btn';
      btn.textContent = t().retry;
      btn.addEventListener('click', onRetry);
      card.appendChild(btn);
    }

    wrap.appendChild(card);
    STAGE.appendChild(wrap);
  }

  async function fetchRecentList() {
    const workspaceUris = await getWorkspaceUris();
    const res = await apiFetch('/api/recent', { workspaceUris });
    const data = await res.json();
    if (!res.ok) throw new Error(translateApiError(data, t().scanFailed));
    return Array.isArray(data.files) ? data.files : [];
  }

  function renderRecentItems(container, files) {
    clearEl(container);
    if (!files.length) {
      const empty = document.createElement('div');
      empty.className = 'qv-empty-hint';
      empty.style.padding = '12px 8px';
      empty.textContent = t().emptyRecent;
      container.appendChild(empty);
      return;
    }
    for (const f of files) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'qv-recent-item';

      const name = document.createElement('div');
      name.className = 'qv-recent-name';
      name.textContent = f.name;
      name.title = f.path;

      const meta = document.createElement('div');
      meta.className = 'qv-recent-meta';
      const parts = [f.ext.replace('.', '').toUpperCase(), formatBytes(f.size), formatTime(f.mtimeMs), f.dirLabel].filter(Boolean);
      meta.textContent = parts.join(' · ');

      btn.appendChild(name);
      btn.appendChild(meta);
      btn.addEventListener('click', () => {
        RECENT_POPOVER.hidden = true;
        openDocument(f.path);
      });
      container.appendChild(btn);
    }
  }

  async function refreshRecentPopover() {
    RECENT_POPOVER_LIST.textContent = t().loading;
    try {
      const files = await fetchRecentList();
      renderRecentItems(RECENT_POPOVER_LIST, files);
    } catch (err) {
      RECENT_POPOVER_LIST.textContent = err?.message || t().scanFailed;
    }
  }

  async function showEmptyState() {
    const dict = t();
    currentFilePath = '';
    FILE_BADGE.hidden = true;
    FILE_NAME.textContent = dict.appTitle;
    FILE_NAME.title = '';
    BTN_RELOAD.hidden = true;
    clearEl(CONTROLS);
    clearEl(SHEET_BAR);
    SHEET_BAR.hidden = true;
    setTabTitle(null);

    clearEl(STAGE);
    const wrap = document.createElement('div');
    wrap.className = 'qv-empty-wrap';

    const pathCard = document.createElement('div');
    pathCard.className = 'qv-empty-card';
    const h3 = document.createElement('h3');
    h3.textContent = dict.emptyHeading;
    const form = document.createElement('form');
    form.className = 'qv-path-form';
    const input = document.createElement('input');
    input.type = 'text';
    input.className = 'qv-path-input';
    input.placeholder = dict.pathPlaceholder;
    const submit = document.createElement('button');
    submit.type = 'submit';
    submit.className = 'qv-path-submit';
    submit.textContent = dict.previewBtn;
    form.appendChild(input);
    form.appendChild(submit);
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const val = input.value.trim();
      if (val) openDocument(val);
    });
    const hint = document.createElement('p');
    hint.className = 'qv-empty-hint';
    hint.textContent = dict.emptyHint;
    pathCard.appendChild(h3);
    pathCard.appendChild(form);
    pathCard.appendChild(hint);

    const recentCard = document.createElement('div');
    recentCard.className = 'qv-empty-card';
    const rh3 = document.createElement('h3');
    rh3.textContent = dict.recentHeading;
    const listBox = document.createElement('div');
    listBox.className = 'qv-recent-list';
    listBox.textContent = dict.scanning;
    recentCard.appendChild(rh3);
    recentCard.appendChild(listBox);

    wrap.appendChild(pathCard);
    wrap.appendChild(recentCard);
    STAGE.appendChild(wrap);

    try {
      const files = await fetchRecentList();
      if (listBox.isConnected) renderRecentItems(listBox, files);
    } catch (err) {
      if (listBox.isConnected) listBox.textContent = err?.message || dict.scanFailed;
    }
  }

  /* ========================== DOCX 只读预览 ========================== */

  function sanitizeDocxDom(root) {
    if (!root) return;
    for (const bad of root.querySelectorAll('script, iframe, object, embed, form, base, meta, link')) {
      bad.remove();
    }
    for (const el of root.querySelectorAll('*')) {
      for (const attr of Array.from(el.attributes || [])) {
        const name = attr.name.toLowerCase();
        if (name.startsWith('on') || name === 'srcset' || name === 'ping') {
          el.removeAttribute(attr.name);
        } else if (name === 'style' && /url\s*\(/i.test(attr.value || '')) {
          el.removeAttribute(attr.name);
        }
      }
    }
    for (const img of root.querySelectorAll('img')) {
      const src = (img.getAttribute('src') || '').trim();
      if (!src.startsWith('blob:') && !src.startsWith('data:image/')) {
        const placeholder = document.createElement('span');
        placeholder.style.cssText = 'color:#6e7781;font-size:11px;border:1px dashed #cbd5e1;padding:1px 4px;border-radius:3px;';
        placeholder.textContent = t().externalImg(img.getAttribute('alt'));
        img.replaceWith(placeholder);
      }
    }
    for (const a of root.querySelectorAll('a')) {
      const href = (a.getAttribute('href') || '').trim();
      if (!/^(https?:|mailto:|#)/i.test(href)) {
        a.removeAttribute('href');
      } else {
        a.setAttribute('target', '_blank');
        a.setAttribute('rel', 'noopener noreferrer');
      }
    }
  }

  async function renderDocx(buffer, isCurrent) {
    if (!window.docx?.renderAsync) {
      throw new Error(t().missingDocxLib);
    }

    let zoom = 100;
    let showOutline = false;

    clearEl(STAGE);
    const layout = document.createElement('div');
    layout.className = 'qv-docx-layout';

    const outline = document.createElement('aside');
    outline.className = 'qv-outline';
    outline.hidden = true;

    const scroll = document.createElement('div');
    scroll.className = 'qv-docx-scroll';

    const zoomStage = document.createElement('div');
    zoomStage.style.zoom = '1';

    const container = document.createElement('div');
    zoomStage.appendChild(container);
    scroll.appendChild(zoomStage);
    layout.appendChild(outline);
    layout.appendChild(scroll);
    STAGE.appendChild(layout);

    await window.docx.renderAsync(buffer, container, null, {
      className: 'qv-docx',
      inWrapper: true,
      ignoreWidth: false,
      ignoreHeight: false,
      ignoreFonts: false,
      breakPages: true,
      ignoreLastRenderedPageBreak: true,
      renderHeaders: true,
      renderFooters: true,
      renderFootnotes: true,
      renderEndnotes: true,
      renderAltChunks: false,
    });

    if (!isCurrent()) return null;
    sanitizeDocxDom(container);

    // 提取标题大纲
    const headingEls = Array.from(container.querySelectorAll('h1,h2,h3,h4,p[class*="heading" i],p[class*="title" i],p[class*="标题" i]'));
    const headings = headingEls
      .map((el) => {
        const text = String(el.textContent || '').trim();
        const tagMatch = /^H([1-6])$/i.exec(el.tagName || '');
        const clsMatch = /(?:heading|title|标题)[^0-9]*([1-6])/i.exec(el.className || '');
        const level = Math.min(4, Number(tagMatch?.[1] || clsMatch?.[1] || 1));
        return { text, level, el };
      })
      .filter((item) => item.text && item.text.length <= 140)
      .slice(0, 100);

    if (headings.length) {
      for (const item of headings) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'qv-outline-item';
        b.style.paddingLeft = `${8 + (item.level - 1) * 10}px`;
        b.textContent = item.text;
        b.title = item.text;
        b.addEventListener('click', () => item.el.scrollIntoView({ behavior: 'smooth', block: 'start' }));
        outline.appendChild(b);
      }
    } else {
      const tip = document.createElement('div');
      tip.className = 'qv-empty-hint';
      tip.style.padding = '6px 8px';
      tip.textContent = t().noOutline;
      outline.appendChild(tip);
    }

    // 控件：大纲 + 缩放
    clearEl(CONTROLS);
    const btnOutline = document.createElement('button');
    btnOutline.type = 'button';
    btnOutline.className = 'qv-btn';
    btnOutline.textContent = t().outline;
    btnOutline.dataset.active = 'false';
    btnOutline.addEventListener('click', () => {
      showOutline = !showOutline;
      outline.hidden = !showOutline;
      btnOutline.dataset.active = String(showOutline);
    });

    const zoomPill = document.createElement('div');
    zoomPill.className = 'qv-pill';
    const zOut = document.createElement('button');
    zOut.type = 'button';
    zOut.textContent = '−';
    zOut.title = t().zoomOut;
    const zLbl = document.createElement('button');
    zLbl.type = 'button';
    zLbl.textContent = '100%';
    zLbl.title = t().zoomReset;
    const zIn = document.createElement('button');
    zIn.type = 'button';
    zIn.textContent = '+';
    zIn.title = t().zoomIn;
    const applyZoom = (val) => {
      zoom = Math.max(60, Math.min(180, val));
      zoomStage.style.zoom = String(zoom / 100);
      zLbl.textContent = `${zoom}%`;
    };
    zOut.addEventListener('click', () => applyZoom(zoom - 15));
    zLbl.addEventListener('click', () => applyZoom(100));
    zIn.addEventListener('click', () => applyZoom(zoom + 15));
    zoomPill.appendChild(zOut);
    zoomPill.appendChild(zLbl);
    zoomPill.appendChild(zIn);

    CONTROLS.appendChild(btnOutline);
    CONTROLS.appendChild(zoomPill);

    return () => {};
  }

  /* ========================== Excel / CSV / TSV 只读预览 ========================== */

  async function renderSpreadsheet(buffer, ext, isCurrent) {
    if (!window.XLSX?.read) {
      throw new Error(t().missingXlsxLib);
    }

    let wb;
    if (ext === '.csv' || ext === '.tsv') {
      const bytes = new Uint8Array(buffer);
      let text;
      try {
        text = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
      } catch {
        text = new TextDecoder('gb18030').decode(bytes);
      }
      if (text.charCodeAt(0) === 0xfeff) text = text.slice(1);
      wb = window.XLSX.read(text, { type: 'string', raw: false });
    } else {
      wb = window.XLSX.read(new Uint8Array(buffer), { type: 'array', cellDates: true });
    }

    if (!isCurrent()) return null;
    const sheetNames = wb.SheetNames || [];
    if (!sheetNames.length) throw new Error(t().noSheets);

    let activeSheet = 0;
    let query = '';
    let page = 0;
    let selectedRef = '';

    clearEl(CONTROLS);
    const searchInput = document.createElement('input');
    searchInput.type = 'search';
    searchInput.className = 'qv-search-input';
    searchInput.placeholder = t().filterPlaceholder;
    let debounceTimer = null;
    searchInput.addEventListener('input', () => {
      clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => {
        query = searchInput.value.trim().toLowerCase();
        page = 0;
        drawSheet();
      }, 150);
    });
    CONTROLS.appendChild(searchInput);

    clearEl(STAGE);
    const wrap = document.createElement('div');
    wrap.className = 'qv-sheet-wrap';
    STAGE.appendChild(wrap);
    SHEET_BAR.hidden = false;

    function formatCell(cell) {
      if (!cell) return '';
      if (cell.w !== undefined && cell.w !== null) return String(cell.w);
      if (cell.v === undefined || cell.v === null) return '';
      if (cell.v instanceof Date) {
        const pad = (v) => String(v).padStart(2, '0');
        return `${cell.v.getFullYear()}-${pad(cell.v.getMonth() + 1)}-${pad(cell.v.getDate())}`;
      }
      return String(cell.v);
    }

    function drawSheet() {
      const name = sheetNames[activeSheet];
      const ws = wb.Sheets[name];
      clearEl(wrap);

      if (!ws || !ws['!ref']) {
        const empty = document.createElement('div');
        empty.className = 'qv-center';
        empty.textContent = t().emptySheet;
        wrap.appendChild(empty);
        drawBar(0, 0);
        return;
      }

      const range = window.XLSX.utils.decode_range(ws['!ref']);
      const totalRows = range.e.r - range.s.r + 1;
      const totalCols = Math.min(200, range.e.c - range.s.c + 1);
      const merges = Array.isArray(ws['!merges']) ? ws['!merges'] : [];

      let matchedRowIndices = [];
      if (!query) {
        for (let r = range.s.r; r <= range.e.r; r++) matchedRowIndices.push(r);
      } else {
        for (let r = range.s.r; r <= range.e.r; r++) {
          let hit = false;
          for (let c = range.s.c; c < range.s.c + totalCols; c++) {
            const addr = window.XLSX.utils.encode_cell({ r, c });
            const txt = formatCell(ws[addr]).toLowerCase();
            if (txt.includes(query)) {
              hit = true;
              break;
            }
          }
          if (hit) matchedRowIndices.push(r);
        }
      }

      const maxPage = Math.max(0, Math.ceil(matchedRowIndices.length / SHEET_PAGE_SIZE) - 1);
      if (page > maxPage) page = maxPage;
      const start = page * SHEET_PAGE_SIZE;
      const pageRows = matchedRowIndices.slice(start, start + SHEET_PAGE_SIZE);

      // 仅在无搜索过滤时应用合并单元格，避免错位
      const mergeMap = new Map();
      const skipSet = new Set();
      if (!query && pageRows.length) {
        const rowSet = new Set(pageRows);
        for (const m of merges) {
          if (!rowSet.has(m.s.r)) continue;
          const visibleRows = [];
          for (let r = m.s.r; r <= m.e.r; r++) {
            if (rowSet.has(r)) visibleRows.push(r);
          }
          const rs = visibleRows.length;
          const cs = Math.min(m.e.c, range.s.c + totalCols - 1) - m.s.c + 1;
          if (rs > 1 || cs > 1) {
            mergeMap.set(`${m.s.r},${m.s.c}`, { rowSpan: rs, colSpan: cs });
            for (let r = m.s.r; r <= m.s.r + rs - 1; r++) {
              for (let c = m.s.c; c <= m.s.c + cs - 1; c++) {
                if (r !== m.s.r || c !== m.s.c) skipSet.add(`${r},${c}`);
              }
            }
          }
        }
      }

      const tbl = document.createElement('table');
      tbl.className = 'qv-table';
      const thead = document.createElement('thead');
      const hr = document.createElement('tr');
      const corner = document.createElement('th');
      corner.className = 'qv-corner';
      corner.textContent = '#';
      hr.appendChild(corner);
      for (let c = 0; c < totalCols; c++) {
        const th = document.createElement('th');
        th.textContent = colLetters(range.s.c + c);
        hr.appendChild(th);
      }
      thead.appendChild(hr);
      tbl.appendChild(thead);

      const tbody = document.createElement('tbody');
      let selectedTd = null;
      for (const r of pageRows) {
        const tr = document.createElement('tr');
        const rn = document.createElement('td');
        rn.className = 'qv-rownum';
        rn.textContent = String(r + 1);
        tr.appendChild(rn);

        for (let cOffset = 0; cOffset < totalCols; cOffset++) {
          const c = range.s.c + cOffset;
          if (skipSet.has(`${r},${c}`)) continue;
          const addr = window.XLSX.utils.encode_cell({ r, c });
          const cell = ws[addr];
          const td = document.createElement('td');
          const text = formatCell(cell);
          td.textContent = text;
          td.title = cell?.f ? `=${cell.f} → ${text}` : text;
          if (cell?.t === 'n') td.classList.add('qv-num');
          if (addr === selectedRef) {
            td.classList.add('qv-sel');
            selectedTd = td;
          }
          const m = mergeMap.get(`${r},${c}`);
          if (m) {
            if (m.rowSpan > 1) td.rowSpan = m.rowSpan;
            if (m.colSpan > 1) td.colSpan = m.colSpan;
          }
          td.addEventListener('click', () => {
            if (selectedTd) selectedTd.classList.remove('qv-sel');
            selectedRef = addr;
            selectedTd = td;
            td.classList.add('qv-sel');
          });
          tr.appendChild(td);
        }
        tbody.appendChild(tr);
      }
      tbl.appendChild(tbody);
      wrap.appendChild(tbl);
      drawBar(totalRows, matchedRowIndices.length);
    }

    function drawBar(totalRows, matchedRows) {
      clearEl(SHEET_BAR);
      const tabs = document.createElement('div');
      tabs.className = 'qv-sheet-tabs';
      sheetNames.forEach((name, idx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'qv-sheet-tab';
        btn.textContent = name;
        btn.setAttribute('aria-selected', idx === activeSheet ? 'true' : 'false');
        btn.addEventListener('click', () => {
          activeSheet = idx;
          page = 0;
          selectedRef = '';
          drawSheet();
        });
        tabs.appendChild(btn);
      });

      const right = document.createElement('div');
      right.className = 'qv-bar-controls';
      const info = document.createElement('span');
      info.className = 'qv-meta-text';
      const totalPages = Math.max(1, Math.ceil(matchedRows / SHEET_PAGE_SIZE));
      info.textContent = query
        ? t().matchedRows(matchedRows, totalRows)
        : t().totalRows(totalRows);
      right.appendChild(info);

      if (totalPages > 1) {
        const pill = document.createElement('div');
        pill.className = 'qv-pill';
        const prev = document.createElement('button');
        prev.type = 'button';
        prev.textContent = '‹';
        prev.disabled = page <= 0;
        prev.addEventListener('click', () => { page--; drawSheet(); });
        const lbl = document.createElement('button');
        lbl.type = 'button';
        lbl.disabled = true;
        lbl.textContent = `${page + 1}/${totalPages}`;
        const next = document.createElement('button');
        next.type = 'button';
        next.textContent = '›';
        next.disabled = page + 1 >= totalPages;
        next.addEventListener('click', () => { page++; drawSheet(); });
        pill.appendChild(prev);
        pill.appendChild(lbl);
        pill.appendChild(next);
        right.appendChild(pill);
      }

      SHEET_BAR.appendChild(tabs);
      SHEET_BAR.appendChild(right);
    }

    drawSheet();
    return () => {
      clearTimeout(debounceTimer);
    };
  }

  /* ========================== PPTX 只读预览 ========================== */

  async function renderPptx(buffer, isCurrent) {
    if (!window.QVPptx?.parsePptxBuffer) {
      throw new Error(t().missingPptxLib);
    }

    const parsed = await window.QVPptx.parsePptxBuffer(buffer, {
      isCancelled: () => !isCurrent(),
    });
    if (!isCurrent()) {
      parsed.dispose();
      return null;
    }
    if (!parsed.slides.length) {
      parsed.dispose();
      throw new Error(t().noSlides);
    }

    let slideIndex = 0;
    let showNotes = false;

    clearEl(STAGE);
    const wrap = document.createElement('div');
    wrap.className = 'qv-pptx-wrap';
    const stageEl = document.createElement('div');
    stageEl.className = 'qv-pptx-stage';
    const notesEl = document.createElement('div');
    notesEl.className = 'qv-pptx-notes';
    notesEl.hidden = true;
    wrap.appendChild(stageEl);
    wrap.appendChild(notesEl);
    STAGE.appendChild(wrap);

    clearEl(CONTROLS);
    const pill = document.createElement('div');
    pill.className = 'qv-pill';
    const btnPrev = document.createElement('button');
    btnPrev.type = 'button';
    btnPrev.textContent = '‹';
    btnPrev.title = t().prevSlide;
    const lblPage = document.createElement('button');
    lblPage.type = 'button';
    lblPage.disabled = true;
    const btnNext = document.createElement('button');
    btnNext.type = 'button';
    btnNext.textContent = '›';
    btnNext.title = t().nextSlide;
    pill.appendChild(btnPrev);
    pill.appendChild(lblPage);
    pill.appendChild(btnNext);

    const btnNotes = document.createElement('button');
    btnNotes.type = 'button';
    btnNotes.className = 'qv-btn';
    btnNotes.textContent = t().notes;
    btnNotes.dataset.active = 'false';

    CONTROLS.appendChild(pill);
    CONTROLS.appendChild(btnNotes);

    function drawSlide() {
      const slide = parsed.slides[slideIndex];
      const availW = Math.max(260, stageEl.clientWidth - 36);
      const availH = Math.max(180, stageEl.clientHeight - 36);
      const ratio = parsed.slideCx / Math.max(1, parsed.slideCy);
      let w = availW;
      let h = w / ratio;
      if (h > availH) {
        h = availH;
        w = h * ratio;
      }
      clearEl(stageEl);
      stageEl.appendChild(window.QVPptx.renderSlideDom(slide, parsed.slideCx, parsed.slideCy, w, h));

      lblPage.textContent = `${slideIndex + 1} / ${parsed.slides.length}`;
      btnPrev.disabled = slideIndex <= 0;
      btnNext.disabled = slideIndex >= parsed.slides.length - 1;

      const noteText = slide.notes || t().noNotes;
      notesEl.textContent = noteText;
      notesEl.hidden = !showNotes;
      btnNotes.dataset.active = String(showNotes);
    }

    btnPrev.addEventListener('click', () => {
      if (slideIndex > 0) { slideIndex--; drawSlide(); }
    });
    btnNext.addEventListener('click', () => {
      if (slideIndex < parsed.slides.length - 1) { slideIndex++; drawSlide(); }
    });
    btnNotes.addEventListener('click', () => {
      showNotes = !showNotes;
      drawSlide();
    });

    const onKeyDown = (e) => {
      if (e.target?.tagName === 'INPUT' || e.target?.tagName === 'TEXTAREA') return;
      if (e.key === 'ArrowLeft' && slideIndex > 0) {
        slideIndex--;
        drawSlide();
      } else if (e.key === 'ArrowRight' && slideIndex < parsed.slides.length - 1) {
        slideIndex++;
        drawSlide();
      }
    };
    window.addEventListener('keydown', onKeyDown);

    const ro = new ResizeObserver(() => {
      if (isCurrent()) drawSlide();
    });
    ro.observe(stageEl);

    drawSlide();

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      ro.disconnect();
      parsed.dispose();
    };
  }

  /* ========================== PDF 只读预览 ========================== */

  async function renderPdf(buffer, isCurrent) {
    const pdfjsLib = window.pdfjsLib;
    if (!pdfjsLib?.getDocument) {
      throw new Error(t().missingPdfLib);
    }
    pdfjsLib.GlobalWorkerOptions.workerSrc = '/vendor/pdfjs/pdf.worker.min.js';

    const loadingTask = pdfjsLib.getDocument({
      data: new Uint8Array(buffer),
      cMapUrl: '/vendor/pdfjs/cmaps/',
      cMapPacked: true,
      standardFontDataUrl: '/vendor/pdfjs/standard_fonts/',
      isEvalSupported: false,
    });
    const pdf = await loadingTask.promise;
    if (!isCurrent()) {
      await pdf.destroy();
      return null;
    }

    let zoom = 100;
    let observer = null;
    let destroyed = false;

    clearEl(STAGE);
    const scroll = document.createElement('div');
    scroll.className = 'qv-pdf-scroll';
    STAGE.appendChild(scroll);

    clearEl(CONTROLS);
    const pageInput = document.createElement('input');
    pageInput.type = 'number';
    pageInput.min = '1';
    pageInput.max = String(pdf.numPages);
    pageInput.value = '1';
    pageInput.className = 'qv-page-input';
    const pageTotal = document.createElement('span');
    pageTotal.className = 'qv-meta-text';
    pageTotal.textContent = `/ ${pdf.numPages}`;

    const zoomPill = document.createElement('div');
    zoomPill.className = 'qv-pill';
    const zOut = document.createElement('button');
    zOut.type = 'button';
    zOut.textContent = '−';
    const zLbl = document.createElement('button');
    zLbl.type = 'button';
    zLbl.textContent = '100%';
    const zIn = document.createElement('button');
    zIn.type = 'button';
    zIn.textContent = '+';
    zoomPill.appendChild(zOut);
    zoomPill.appendChild(zLbl);
    zoomPill.appendChild(zIn);

    CONTROLS.appendChild(pageInput);
    CONTROLS.appendChild(pageTotal);
    CONTROLS.appendChild(zoomPill);

    const pageWrappers = [];
    const basePage = await pdf.getPage(1);
    const baseVp = basePage.getViewport({ scale: 1 });
    const baseRatio = baseVp.height / Math.max(1, baseVp.width);

    function buildPages() {
      observer?.disconnect();
      clearEl(scroll);
      pageWrappers.length = 0;

      const fitWidth = Math.max(260, Math.min(scroll.clientWidth - 36, 920));
      const targetWidth = Math.round(fitWidth * (zoom / 100));
      const estHeight = Math.round(targetWidth * baseRatio);

      observer = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (!entry.isIntersecting) continue;
            const holder = entry.target;
            if (holder.dataset.rendered === '1' || holder.dataset.rendering === '1') continue;
            const pageNum = Number(holder.dataset.page);
            holder.dataset.rendering = '1';
            pdf.getPage(pageNum).then(async (page) => {
              if (destroyed || !isCurrent()) return;
              const rawVp = page.getViewport({ scale: 1 });
              const scale = targetWidth / rawVp.width;
              const dpr = Math.min(window.devicePixelRatio || 1, 2);
              const vp = page.getViewport({ scale });
              const canvas = document.createElement('canvas');
              canvas.width = Math.ceil(vp.width * dpr);
              canvas.height = Math.ceil(vp.height * dpr);
              canvas.style.width = `${Math.ceil(vp.width)}px`;
              canvas.style.height = `${Math.ceil(vp.height)}px`;
              const ctx = canvas.getContext('2d');
              ctx.scale(dpr, dpr);
              await page.render({ canvasContext: ctx, viewport: vp }).promise;
              if (destroyed || !isCurrent()) return;
              clearEl(holder);
              holder.style.width = `${Math.ceil(vp.width)}px`;
              holder.style.height = `${Math.ceil(vp.height)}px`;
              holder.appendChild(canvas);
              holder.dataset.rendered = '1';
              holder.dataset.rendering = '0';
            }).catch(() => {
              holder.dataset.rendering = '0';
            });
          }
        },
        { root: scroll, rootMargin: '300px 0px' }
      );

      for (let i = 1; i <= pdf.numPages; i++) {
        const holder = document.createElement('div');
        holder.className = 'qv-pdf-page';
        holder.dataset.page = String(i);
        holder.style.width = `${targetWidth}px`;
        holder.style.height = `${estHeight}px`;
        holder.textContent = t().pdfPage(i);
        scroll.appendChild(holder);
        pageWrappers.push(holder);
        observer.observe(holder);
      }
    }

    pageInput.addEventListener('change', () => {
      const n = Math.max(1, Math.min(pdf.numPages, Number(pageInput.value) || 1));
      pageInput.value = String(n);
      pageWrappers[n - 1]?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });

    const onScroll = () => {
      const top = scroll.scrollTop + 40;
      for (let i = pageWrappers.length - 1; i >= 0; i--) {
        if (pageWrappers[i].offsetTop <= top) {
          pageInput.value = String(i + 1);
          break;
        }
      }
    };
    scroll.addEventListener('scroll', onScroll, { passive: true });

    const applyZoom = (val) => {
      zoom = Math.max(60, Math.min(180, val));
      zLbl.textContent = `${zoom}%`;
      buildPages();
    };
    zOut.addEventListener('click', () => applyZoom(zoom - 20));
    zLbl.addEventListener('click', () => applyZoom(100));
    zIn.addEventListener('click', () => applyZoom(zoom + 20));

    buildPages();

    return () => {
      destroyed = true;
      observer?.disconnect();
      scroll.removeEventListener('scroll', onScroll);
      pdf.destroy().catch(() => {});
    };
  }

  /* ========================== 主加载流程 ========================== */

  async function openDocument(targetPath) {
    const seq = ++loadSeq;
    const isCurrent = () => seq === loadSeq;

    if (activeCleanup) {
      try { activeCleanup(); } catch {}
      activeCleanup = null;
    }

    clearEl(CONTROLS);
    clearEl(SHEET_BAR);
    SHEET_BAR.hidden = true;

    const cleanPath = String(targetPath || '').trim();
    if (!cleanPath) {
      await showEmptyState();
      return;
    }

    currentFilePath = cleanPath;
    BTN_RELOAD.hidden = false;
    FILE_BADGE.hidden = true;
    FILE_NAME.textContent = cleanPath.split(/[\\/]/).pop() || cleanPath;
    FILE_NAME.title = cleanPath;
    showLoading(t().readingDoc);

    try {
      const infoRes = await apiFetch('/api/file-info', { path: cleanPath });
      const info = await infoRes.json();
      if (!isCurrent()) return;
      if (!infoRes.ok) throw new Error(translateApiError(info, t().readInfoFailed(infoRes.status)));

      FILE_BADGE.hidden = false;
      FILE_BADGE.dataset.ext = info.ext;
      FILE_BADGE.textContent = info.ext.replace('.', '').toUpperCase();
      FILE_NAME.textContent = info.name;
      FILE_NAME.title = `${info.path} (${formatBytes(info.size)})`;
      setTabTitle(info.name);

      showLoading(t().renderingDoc);
      const rawRes = await apiFetch('/api/file-raw', { path: info.path });
      if (!isCurrent()) return;
      if (!rawRes.ok) {
        let errText = t().readRawFailed(rawRes.status);
        try {
          const j = await rawRes.json();
          errText = translateApiError(j, errText);
        } catch {}
        throw new Error(errText);
      }
      const buffer = await rawRes.arrayBuffer();
      if (!isCurrent()) return;

      let cleanup = null;
      if (info.ext === '.docx') {
        cleanup = await renderDocx(buffer, isCurrent);
      } else if (['.xlsx', '.xls', '.csv', '.tsv'].includes(info.ext)) {
        cleanup = await renderSpreadsheet(buffer, info.ext, isCurrent);
      } else if (info.ext === '.pptx') {
        cleanup = await renderPptx(buffer, isCurrent);
      } else if (info.ext === '.pdf') {
        cleanup = await renderPdf(buffer, isCurrent);
      } else {
        throw new Error(t().unsupportedExt(info.ext));
      }

      if (isCurrent()) {
        activeCleanup = cleanup;
      } else if (cleanup) {
        cleanup();
      }
    } catch (err) {
      if (!isCurrent()) return;
      showError(err?.message || String(err), () => openDocument(cleanPath));
    }
  }

  if (BTN_LANG) {
    BTN_LANG.addEventListener('click', () => {
      currentLang = currentLang === 'en' ? 'zh-CN' : 'en';
      try { localStorage.setItem('qv.lang', currentLang); } catch {}
      applyStaticI18n();
      if (!RECENT_POPOVER.hidden) refreshRecentPopover();
      if (currentFilePath) {
        openDocument(currentFilePath);
      } else {
        showEmptyState();
      }
    });
  }

  BTN_RELOAD.addEventListener('click', () => {
    if (currentFilePath) openDocument(currentFilePath);
  });

  BTN_RECENT.addEventListener('click', (e) => {
    e.stopPropagation();
    const nextHidden = !RECENT_POPOVER.hidden;
    RECENT_POPOVER.hidden = nextHidden;
    if (!nextHidden) refreshRecentPopover();
  });

  BTN_RECENT_REFRESH.addEventListener('click', (e) => {
    e.stopPropagation();
    refreshRecentPopover();
  });

  document.addEventListener('click', (e) => {
    if (!RECENT_POPOVER.hidden && !RECENT_POPOVER.contains(e.target) && e.target !== BTN_RECENT) {
      RECENT_POPOVER.hidden = true;
    }
  });

  function syncFromUrl() {
    applyStaticI18n();
    const file = readFileParam();
    if (file) {
      openDocument(file);
    } else {
      showEmptyState();
    }
  }

  window.addEventListener('popstate', syncFromUrl);
  window.addEventListener('hashchange', syncFromUrl);

  syncFromUrl();
})();
