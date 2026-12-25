/**
 * 纯只读 PPTX OOXML 解析与 DOM 渲染核心。
 * 改编自 antigravity-sidecar-studio (MIT License, Copyright (c) 2026 Lu0H1N)，
 * 已移除所有编辑、写回、批注与外部转换逻辑。
 */
(function (global) {
  'use strict';

  const IDENTITY_TRANSFORM = { tx: 0, ty: 0, sx: 1, sy: 1 };

  function childElements(el, localName = null) {
    const out = [];
    if (!el) return out;
    for (const node of el.children) {
      if (!localName || node.localName === localName) out.push(node);
    }
    return out;
  }

  function firstChild(el, localName) {
    if (!el) return null;
    for (const node of el.children) {
      if (node.localName === localName) return node;
    }
    return null;
  }

  function findDescendant(el, localName) {
    if (!el) return null;
    for (const node of el.getElementsByTagName('*')) {
      if (node.localName === localName) return node;
    }
    return null;
  }

  function normalizeZipPath(baseDir, target) {
    if (!target) return '';
    if (target.startsWith('/')) return target.slice(1);
    const parts = (baseDir ? baseDir.split('/') : []).concat(target.split('/'));
    const stack = [];
    for (const p of parts) {
      if (!p || p === '.') continue;
      if (p === '..') stack.pop();
      else stack.push(p);
    }
    return stack.join('/');
  }

  function parseXml(xmlText) {
    return new DOMParser().parseFromString(xmlText, 'application/xml');
  }

  function parseRels(xmlText, baseDir) {
    const map = new Map();
    if (!xmlText) return map;
    const doc = parseXml(xmlText);
    for (const rel of doc.getElementsByTagName('*')) {
      if (rel.localName !== 'Relationship') continue;
      const id = rel.getAttribute('Id');
      const type = rel.getAttribute('Type') || '';
      const target = rel.getAttribute('Target') || '';
      const mode = rel.getAttribute('TargetMode') || '';
      if (id && target && mode !== 'External') {
        map.set(id, { type, target: normalizeZipPath(baseDir, target) });
      }
    }
    return map;
  }

  function parseThemeColors(xmlText) {
    const colors = {
      dk1: '#111827',
      lt1: '#ffffff',
      dk2: '#1f2937',
      lt2: '#f3f4f6',
      tx1: '#111827',
      bg1: '#ffffff',
      tx2: '#374151',
      bg2: '#f3f4f6',
      accent1: '#2563eb',
      accent2: '#ea580c',
      accent3: '#64748b',
      accent4: '#eab308',
      accent5: '#0ea5e9',
      accent6: '#16a34a',
    };
    if (!xmlText) return colors;
    const doc = parseXml(xmlText);
    const scheme = findDescendant(doc, 'clrScheme');
    if (!scheme) return colors;
    for (const child of scheme.children) {
      const srgb = findDescendant(child, 'srgbClr');
      const sys = findDescendant(child, 'sysClr');
      const hex = srgb?.getAttribute('val') || sys?.getAttribute('lastClr');
      if (hex && /^[0-9a-f]{6}$/i.test(hex)) {
        colors[child.localName] = `#${hex}`;
      }
    }
    colors.tx1 = colors.dk1;
    colors.bg1 = colors.lt1;
    colors.tx2 = colors.dk2;
    colors.bg2 = colors.lt2;
    return colors;
  }

  function resolveColor(containerEl, themeColors) {
    if (!containerEl) return '';
    const solid = firstChild(containerEl, 'solidFill') || containerEl;
    const srgb = firstChild(solid, 'srgbClr');
    if (srgb) {
      const v = srgb.getAttribute('val');
      if (v && /^[0-9a-fA-F]{6}$/.test(v)) return `#${v}`;
    }
    const scheme = firstChild(solid, 'schemeClr');
    if (scheme) {
      const v = scheme.getAttribute('val');
      if (v && themeColors[v]) return themeColors[v];
    }
    return '';
  }

  function readXfrm(node) {
    const spPr = firstChild(node, 'spPr');
    const xfrm = firstChild(spPr, 'xfrm') || firstChild(node, 'xfrm');
    if (!xfrm) return null;
    const off = firstChild(xfrm, 'off');
    const ext = firstChild(xfrm, 'ext');
    if (!off || !ext) return null;
    return {
      x: Number(off.getAttribute('x') || 0),
      y: Number(off.getAttribute('y') || 0),
      cx: Number(ext.getAttribute('cx') || 0),
      cy: Number(ext.getAttribute('cy') || 0),
    };
  }

  function readGroupXfrm(grpNode) {
    const grpSpPr = firstChild(grpNode, 'grpSpPr');
    const xfrm = grpSpPr ? firstChild(grpSpPr, 'xfrm') : null;
    if (!xfrm) return null;
    const off = firstChild(xfrm, 'off');
    const ext = firstChild(xfrm, 'ext');
    const chOff = firstChild(xfrm, 'chOff');
    const chExt = firstChild(xfrm, 'chExt');
    if (!off || !ext || !chOff || !chExt) return null;
    const chCx = Number(chExt.getAttribute('cx') || 0) || 1;
    const chCy = Number(chExt.getAttribute('cy') || 0) || 1;
    const sx = Number(ext.getAttribute('cx') || 0) / chCx;
    const sy = Number(ext.getAttribute('cy') || 0) / chCy;
    return {
      sx,
      sy,
      tx: Number(off.getAttribute('x') || 0) - Number(chOff.getAttribute('x') || 0) * sx,
      ty: Number(off.getAttribute('y') || 0) - Number(chOff.getAttribute('y') || 0) * sy,
    };
  }

  function composeTransform(parent, child) {
    if (!child) return parent;
    return {
      sx: parent.sx * child.sx,
      sy: parent.sy * child.sy,
      tx: parent.tx + parent.sx * child.tx,
      ty: parent.ty + parent.sy * child.ty,
    };
  }

  function applyTransform(rect, tf) {
    if (!rect) return null;
    return {
      x: tf.tx + rect.x * tf.sx,
      y: tf.ty + rect.y * tf.sy,
      cx: rect.cx * tf.sx,
      cy: rect.cy * tf.sy,
    };
  }

  function extractParagraphs(txBody, themeColors) {
    const out = [];
    if (!txBody) return out;
    for (const p of childElements(txBody, 'p')) {
      const pPr = firstChild(p, 'pPr');
      const alignMap = { ctr: 'center', r: 'right', just: 'justify', l: 'left' };
      const align = alignMap[pPr?.getAttribute('algn')] || 'left';
      const lvl = Number(pPr?.getAttribute('lvl') || 0);
      const hasBullet = Boolean(firstChild(pPr, 'buChar') || firstChild(pPr, 'buAutoNum'));
      const buChar = firstChild(pPr, 'buChar')?.getAttribute('char') || (hasBullet ? '•' : '');

      const runs = [];
      for (const child of p.children) {
        if (child.localName === 'pPr' || child.localName === 'endParaRPr') continue;
        if (child.localName === 'r') {
          const rPr = firstChild(child, 'rPr');
          const tNode = firstChild(child, 't');
          const t = tNode?.textContent ?? '';
          const sz = rPr?.getAttribute('sz') ? Number(rPr.getAttribute('sz')) / 100 : 16;
          const bold = rPr?.getAttribute('b') === '1';
          const italic = rPr?.getAttribute('i') === '1';
          const underline = Boolean(rPr?.getAttribute('u') && rPr.getAttribute('u') !== 'none');
          const color = resolveColor(rPr, themeColors) || '';
          runs.push({ text: t, sz, bold, italic, underline, color });
        } else if (child.localName === 'br') {
          runs.push({ text: '\n', sz: 16 });
        } else if (child.localName === 'fld') {
          const rPr = firstChild(child, 'rPr');
          const tNode = firstChild(child, 't');
          const t = tNode?.textContent ?? '';
          const sz = rPr?.getAttribute('sz') ? Number(rPr.getAttribute('sz')) / 100 : 14;
          const color = resolveColor(rPr, themeColors) || '';
          if (t) runs.push({ text: t, sz, bold: false, italic: false, underline: false, color });
        }
      }
      out.push({ align, lvl, bullet: buChar, runs });
    }
    return out;
  }

  async function parsePptxBuffer(buffer, { isCancelled = null } = {}) {
    if (typeof global.JSZip?.loadAsync !== 'function') {
      throw new Error('缺少 JSZip 离线库，无法解析 PPTX');
    }
    const zip = await global.JSZip.loadAsync(buffer);
    const blobUrls = [];

    const readText = async (path) => {
      const entry = zip.file(path);
      return entry ? entry.async('text') : '';
    };

    const readImageUrl = async (path) => {
      if (isCancelled?.()) return '';
      const entry = zip.file(path);
      if (!entry) return '';
      const blob = await entry.async('blob');
      const url = URL.createObjectURL(blob);
      if (isCancelled?.()) {
        try { URL.revokeObjectURL(url); } catch {}
        return '';
      }
      blobUrls.push(url);
      return url;
    };

    const presXml = await readText('ppt/presentation.xml');
    if (!presXml) throw new Error('无效的 PPTX 文件（缺少 ppt/presentation.xml）');
    const presDoc = parseXml(presXml);
    const sldSz = findDescendant(presDoc, 'sldSz');
    const slideCx = Number(sldSz?.getAttribute('cx') || 9144000);
    const slideCy = Number(sldSz?.getAttribute('cy') || 5143500);
    const presRels = parseRels(await readText('ppt/_rels/presentation.xml.rels'), 'ppt');

    let themeColors = parseThemeColors('');
    for (const rel of presRels.values()) {
      if (rel.type.endsWith('/theme')) {
        themeColors = parseThemeColors(await readText(rel.target));
        break;
      }
    }

    const slideTargets = [];
    for (const node of presDoc.getElementsByTagName('*')) {
      if (node.localName !== 'sldId') continue;
      const rid =
        node.getAttribute('r:id') ||
        node.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id');
      const rel = rid ? presRels.get(rid) : null;
      if (rel?.target) slideTargets.push(rel.target);
    }

    const slides = [];
    for (let idx = 0; idx < slideTargets.length; idx++) {
      if (isCancelled?.()) break;
      const sPath = slideTargets[idx];
      const sXml = await readText(sPath);
      if (!sXml) continue;
      const sDoc = parseXml(sXml);

      const sDir = sPath.split('/').slice(0, -1).join('/');
      const sName = sPath.split('/').pop();
      const sRels = parseRels(await readText(`${sDir}/_rels/${sName}.rels`), sDir);

      let bgColor = '#ffffff';
      const bgPr = findDescendant(sDoc, 'bgPr');
      const resolvedBg = resolveColor(bgPr, themeColors);
      if (resolvedBg) bgColor = resolvedBg;

      let notes = '';
      for (const rel of sRels.values()) {
        if (rel.type.endsWith('/notesSlide')) {
          const nXml = await readText(rel.target);
          if (nXml) {
            const nDoc = parseXml(nXml);
            let bodySp = null;
            for (const sp of nDoc.getElementsByTagName('*')) {
              if (sp.localName !== 'sp') continue;
              const ph = findDescendant(sp, 'ph');
              if (ph?.getAttribute('type') === 'body') {
                bodySp = sp;
                break;
              }
            }
            if (bodySp) {
              const txBody = firstChild(bodySp, 'txBody');
              const paras = extractParagraphs(txBody, themeColors);
              notes = paras.map((p) => p.runs.map((r) => r.text).join('')).join('\n').trim();
            } else {
              const texts = [];
              for (const tNode of nDoc.getElementsByTagName('*')) {
                if (tNode.localName === 't' && tNode.textContent) texts.push(tNode.textContent);
              }
              notes = texts.join(' ').replace(/\s+/g, ' ').trim();
            }
          }
          break;
        }
      }

      const elements = [];
      const cSld = findDescendant(sDoc, 'cSld');
      const spTree = cSld ? firstChild(cSld, 'spTree') : null;

      const walkTree = async (container, tf) => {
        if (!container || isCancelled?.()) return;
        for (const child of container.children) {
          if (isCancelled?.()) break;
          if (child.localName === 'sp') {
            const rect = applyTransform(readXfrm(child), tf);
            if (!rect) continue;
            const spPr = firstChild(child, 'spPr');
            const fill = resolveColor(spPr, themeColors);
            const border = resolveColor(firstChild(spPr, 'ln'), themeColors);
            const txBody = firstChild(child, 'txBody');
            elements.push({
              kind: 'shape',
              ...rect,
              fill,
              border,
              paragraphs: extractParagraphs(txBody, themeColors),
            });
          } else if (child.localName === 'pic') {
            const rect = applyTransform(readXfrm(child), tf);
            if (!rect) continue;
            const blip = findDescendant(child, 'blip');
            const embedId =
              blip?.getAttribute('r:embed') ||
              blip?.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'embed');
            const rel = embedId ? sRels.get(embedId) : null;
            elements.push({
              kind: 'image',
              ...rect,
              src: rel?.target ? await readImageUrl(rel.target) : '',
            });
          } else if (child.localName === 'graphicFrame') {
            const rect = applyTransform(readXfrm(child), tf);
            if (!rect) continue;
            const tbl = findDescendant(child, 'tbl');
            if (tbl) {
              const rows = childElements(tbl, 'tr').map((tr) =>
                childElements(tr, 'tc').map((tc) => {
                  const txBody = firstChild(tc, 'txBody');
                  return {
                    fill: resolveColor(firstChild(tc, 'tcPr'), themeColors),
                    paragraphs: extractParagraphs(txBody, themeColors),
                  };
                })
              );
              elements.push({ kind: 'table', ...rect, rows });
            }
          } else if (child.localName === 'grpSp') {
            await walkTree(child, composeTransform(tf, readGroupXfrm(child)));
          }
        }
      };

      await walkTree(spTree, IDENTITY_TRANSFORM);
      slides.push({ index: slides.length, bgColor, elements, notes });
    }

    return {
      slideCx,
      slideCy,
      slides,
      dispose() {
        while (blobUrls.length) {
          try { URL.revokeObjectURL(blobUrls.pop()); } catch {}
        }
      },
    };
  }

  function renderParagraphsInto(containerEl, paragraphs, scaleFactor, defaultSizePt = 16) {
    for (const p of paragraphs) {
      const pDiv = document.createElement('div');
      pDiv.style.textAlign = p.align;
      pDiv.style.marginLeft = `${Math.round(p.lvl * 14 * scaleFactor)}px`;
      pDiv.style.lineHeight = '1.25';
      pDiv.style.marginBottom = `${Math.max(1, Math.round(3 * scaleFactor))}px`;

      if (p.bullet) {
        const bSpan = document.createElement('span');
        bSpan.textContent = `${p.bullet} `;
        bSpan.style.fontSize = `${Math.max(8, Math.round(14 * scaleFactor))}px`;
        pDiv.appendChild(bSpan);
      }

      for (const run of p.runs) {
        if (run.text === '\n') {
          pDiv.appendChild(document.createElement('br'));
          continue;
        }
        const span = document.createElement('span');
        span.textContent = run.text;
        const pxSize = Math.max(8, (run.sz || defaultSizePt) * (96 / 72) * scaleFactor);
        span.style.fontSize = `${pxSize.toFixed(1)}px`;
        if (run.color) span.style.color = run.color;
        if (run.bold) span.style.fontWeight = '700';
        if (run.italic) span.style.fontStyle = 'italic';
        if (run.underline) span.style.textDecoration = 'underline';
        pDiv.appendChild(span);
      }

      containerEl.appendChild(pDiv);
    }
  }

  function renderSlideDom(slide, slideCx, slideCy, widthPx, heightPx) {
    const box = document.createElement('div');
    box.className = 'qv-slide-box';
    box.style.width = `${Math.round(widthPx)}px`;
    box.style.height = `${Math.round(heightPx)}px`;
    box.style.background = slide.bgColor || '#ffffff';

    const naturalPxW = slideCx / 9525;
    const scaleFactor = widthPx / Math.max(naturalPxW, 1);

    for (const el of slide.elements) {
      const leftPct = (el.x / slideCx) * 100;
      const topPct = (el.y / slideCy) * 100;
      const wPct = (el.cx / slideCx) * 100;
      const hPct = (el.cy / slideCy) * 100;

      const node = document.createElement('div');
      node.style.cssText = `position:absolute;left:${leftPct}%;top:${topPct}%;width:${wPct}%;height:${hPct}%;overflow:hidden;box-sizing:border-box;`;

      if (el.kind === 'image') {
        if (el.src) {
          const img = document.createElement('img');
          img.src = el.src;
          img.style.cssText = 'width:100%;height:100%;object-fit:fill;display:block;';
          node.appendChild(img);
        }
      } else if (el.kind === 'table') {
        const tbl = document.createElement('table');
        tbl.style.cssText = 'width:100%;height:100%;border-collapse:collapse;table-layout:fixed;';
        for (const row of el.rows) {
          const tr = document.createElement('tr');
          for (const cell of row) {
            const td = document.createElement('td');
            td.style.cssText = 'border:1px solid #cbd5e1;padding:2px 4px;vertical-align:top;overflow:hidden;';
            if (cell.fill) td.style.background = cell.fill;
            renderParagraphsInto(td, cell.paragraphs, scaleFactor, 12);
            tr.appendChild(td);
          }
          tbl.appendChild(tr);
        }
        node.appendChild(tbl);
      } else if (el.kind === 'shape') {
        if (el.fill) node.style.background = el.fill;
        if (el.border) node.style.border = `1px solid ${el.border}`;
        if (el.paragraphs.length) {
          node.style.padding = `${Math.max(1, Math.round(4 * scaleFactor))}px ${Math.max(2, Math.round(6 * scaleFactor))}px`;
          renderParagraphsInto(node, el.paragraphs, scaleFactor, 16);
        }
      }

      box.appendChild(node);
    }

    return box;
  }

  global.QVPptx = { parsePptxBuffer, renderSlideDom };
})(window);
