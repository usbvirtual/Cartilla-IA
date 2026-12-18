// Convierte borrador/seccion-*.md en un Word con la marca del CEA.
const fs = require('fs');
const path = require('path');
const {
  Document, Packer, Paragraph, TextRun, HeadingLevel, Table, TableRow, TableCell,
  WidthType, ShadingType, BorderStyle, AlignmentType, LevelFormat, PageBreak,
  Footer, PageNumber, ImageRun, TableOfContents,
} = require('docx');

const DIR = __dirname;
const OUT = process.argv[2];
const TINTA = '183a43', SEC = '52656a', LINEA = 'cad6d0', VIOLETA = '7444e6',
  TURQ = '0b7d90', NARANJA = 'd95f06', LAVANDA = 'eeebf8', MENTA = 'e8f2e9', CREMA = 'fdf0e6';
const BODY = 'Calibri', HEAD = 'Calibri';
const CONTENT_W = 9360; // carta con márgenes de 1"

function runs(text, base = {}) {
  text = text.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, '$1');
  const out = [];
  const re = /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g;
  let last = 0, m;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(new TextRun({ text: text.slice(last, m.index), ...base }));
    const t = m[0];
    if (t.startsWith('**')) out.push(new TextRun({ text: t.slice(2, -2), bold: true, ...base }));
    else if (t.startsWith('`')) out.push(new TextRun({ text: t.slice(1, -1), font: 'Consolas', ...base }));
    else out.push(new TextRun({ text: t.slice(1, -1), italics: true, ...base }));
    last = m.index + t.length;
  }
  if (last < text.length) out.push(new TextRun({ text: text.slice(last), ...base }));
  return out;
}

function boxStyle(text) {
  if (/^\*\*Recuadro ético/.test(text)) return { fill: LAVANDA, color: VIOLETA };
  if (/^\*\*Puede probarlo/.test(text)) return { fill: MENTA, color: TURQ };
  if (/^\*\*Para su clase/.test(text)) return { fill: CREMA, color: NARANJA };
  if (/^\*\*Así podría verse/.test(text)) return { fill: 'FFFFFF', color: '06538c' };
  if (/^\*\*Pendiente/.test(text)) return { fill: 'f3f5f2', color: NARANJA };
  return { fill: 'f3f5f2', color: SEC };
}

function cellBorders() {
  const b = { style: BorderStyle.SINGLE, size: 4, color: LINEA };
  return { top: b, bottom: b, left: b, right: b };
}

function table(rows) {
  const parsed = rows.map(r => r.trim().replace(/^\||\|$/g, '').split('|').map(c => c.trim()));
  const header = parsed[0];
  const body = parsed.slice(2);
  const n = header.length;
  // anchos proporcionales al texto más largo de cada columna
  const lens = header.map((h, i) => Math.max(4, ...[h, ...body.map(r => r[i] || '')].map(s => Math.min(s.length, 60))));
  const sum = lens.reduce((a, b) => a + b, 0);
  let widths = lens.map(l => Math.max(700, Math.round(CONTENT_W * l / sum)));
  const diff = CONTENT_W - widths.reduce((a, b) => a + b, 0);
  widths[widths.indexOf(Math.max(...widths))] += diff;
  const mk = (cells, head) => new TableRow({
    tableHeader: head,
    cantSplit: true,
    children: cells.map((c, i) => new TableCell({
      width: { size: widths[i], type: WidthType.DXA },
      borders: cellBorders(),
      shading: head ? { type: ShadingType.CLEAR, fill: TINTA, color: 'auto' } : undefined,
      margins: { top: 60, bottom: 60, left: 100, right: 100 },
      children: [new Paragraph({ spacing: { before: 0, after: 0 }, children: runs(c || '', head ? { color: 'FFFFFF', bold: true, size: 20 } : { size: 20 }) })],
    })),
  });
  return new Table({
    width: { size: CONTENT_W, type: WidthType.DXA },
    columnWidths: widths,
    rows: [mk(header, true), ...body.map(r => mk(Array.from({ length: n }, (_, i) => r[i] || ''), false))],
  });
}

let listaNum = 0;
function convert(md, first) {
  const lines = md.replace(/\r/g, '').split('\n');
  const out = [];
  if (!first) out.push(new Paragraph({ children: [new PageBreak()] }));
  let i = 0;
  while (i < lines.length) {
    const l = lines[i];
    if (!l.trim()) { i++; continue; }
    if (l.startsWith('|')) {
      const rows = [];
      while (i < lines.length && lines[i].startsWith('|')) rows.push(lines[i++]);
      out.push(table(rows));
      out.push(new Paragraph({ spacing: { before: 0, after: 120 }, children: [] }));
      continue;
    }
    if (l.startsWith('>')) {
      const parts = [];
      while (i < lines.length && lines[i].startsWith('>')) parts.push(lines[i++].replace(/^>\s?/, ''));
      if (/^\*\*Pendiente/.test(parts[0] || '')) continue; // notas de trabajo: no se publican
      const { fill, color } = boxStyle(parts[0] || '');
      parts.forEach((p, k) => {
        const bullet = /^[-*]\s+/.test(p);
        const txt = p.replace(/^[-*]\s+/, '');
        if (!txt.trim()) return;
        out.push(new Paragraph({
          shading: { type: ShadingType.CLEAR, fill, color: 'auto' },
          border: { left: { style: BorderStyle.SINGLE, size: 24, color, space: 8 } },
          indent: { left: 200, right: 200 },
          spacing: { before: k === 0 ? 160 : 0, after: k === parts.length - 1 ? 160 : 60 },
          ...(bullet ? { numbering: { reference: 'vinetas', level: 0 } } : {}),
          ...(txt.startsWith('**Así podría verse') ? { keepNext: true, keepLines: true } : {}),
          children: runs(txt, { size: 21 }),
        }));
      });
      continue;
    }
    let m;
    if ((m = l.match(/^!\[([^\]]*)\]\(([^)\s]+)(?:\s+"([^"]+)")?\)/))) {
      const file = path.join(DIR, m[2]);
      if (!fs.existsSync(file)) { console.error('Falta imagen', m[2]); process.exit(1); }
      const buf = fs.readFileSync(file);
      const w = buf.readUInt32BE(16), h = buf.readUInt32BE(20); // PNG
      const maxW = 600, maxH = 540; // px a 96 ppp (≈ 15.9 cm × 20 cm)
      const k = Math.min(maxW / w, maxH / h);
      out.push(new Paragraph({
        alignment: AlignmentType.CENTER, spacing: { before: 60, after: 60 },
        children: [new ImageRun({ type: 'png', data: buf, transformation: { width: Math.round(w * k), height: Math.round(h * k) }, altText: { title: m[1], description: m[1], name: m[1] } })],
      }));
      out.push(new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 200 }, children: [new TextRun({ text: m[3] || (m[1] + '. Recurso generado con IA a partir del prompt anterior.'), italics: true, size: 18, color: SEC })] }));
      i++; continue;
    }
    if ((m = l.match(/^(#{1,3})\s+(.*)/))) {
      const lvl = m[1].length;
      out.push(new Paragraph({ heading: [HeadingLevel.HEADING_1, HeadingLevel.HEADING_2, HeadingLevel.HEADING_3][lvl - 1], children: runs(m[2]) }));
      i++; continue;
    }
    if ((m = l.match(/^\s*[-*]\s+\[[ x]\]\s+(.*)/))) {
      out.push(new Paragraph({ numbering: { reference: 'casillas', level: 0 }, children: runs(m[1]) }));
      i++; continue;
    }
    if ((m = l.match(/^(\s*)[-*]\s+(.*)/))) {
      out.push(new Paragraph({ numbering: { reference: 'vinetas', level: m[1].length >= 2 ? 1 : 0 }, children: runs(m[2]) }));
      i++; continue;
    }
    if ((m = l.match(/^\s*(\d+)\.\s+(.*)/))) {
      if (!(i > 0 && /^\s*\d+\.\s+/.test(lines[i - 1]))) listaNum += 1; // cada lista empieza en 1
      out.push(new Paragraph({ numbering: { reference: 'num', level: 0, instance: listaNum }, children: runs(m[2]) }));
      i++; continue;
    }
    if (/^\*[^*].*\*$/.test(l.trim())) {
      out.push(new Paragraph({ spacing: { after: 200 }, children: [new TextRun({ text: l.trim().slice(1, -1), italics: true, color: TURQ, size: 26, font: HEAD })] }));
      i++; continue;
    }
    // párrafo (une líneas consecutivas)
    const buf = [l];
    i++;
    while (i < lines.length && lines[i].trim() && !/^(#|>|\||\s*[-*]\s|\s*\d+\.\s)/.test(lines[i])) buf.push(lines[i++]);
    const text = buf.join(' ');
    const isRef = /^[A-ZÁÉÍÓÚ][^()]{1,120}\(\d{4}[^)]{0,30}\)\./.test(text) || /^[A-ZÁÉÍÓÚ][^()]{1,160}\(s\.\s?f\.\)\./.test(text);
    out.push(new Paragraph({
      alignment: isRef ? AlignmentType.LEFT : AlignmentType.JUSTIFIED,
      indent: isRef ? { left: 567, hanging: 567 } : undefined,
      children: runs(text, isRef ? { size: 20 } : {}),
    }));
  }
  return out;
}

const files = ['seccion-0.md', 'seccion-1.md', 'seccion-2.md', 'seccion-3.md', 'seccion-4.md', 'seccion-5.md', 'seccion-6.md', 'seccion-7.md', 'seccion-8.md', 'banco-fichas.md', ...Array.from({ length: 12 }, (_, k) => 'fichas/ficha-' + String(k + 1).padStart(2, '0') + '.md'), 'anexo-a.md', 'anexo-b.md'];
const children = [];
// portada breve
const logo = path.join(DIR, '..', 'assets', 'marca', 'cea-favicon-32.png');
children.push(
  new Paragraph({ spacing: { before: 2400, after: 120 }, children: [new TextRun({ text: 'CARTILLA IA PARA DOCENTES DE EDUCACIÓN SUPERIOR', font: 'Consolas', size: 20, color: SEC, characterSpacing: 40 })] }),
  new Paragraph({ spacing: { after: 240 }, children: [new TextRun({ text: 'Borrador integrado', font: HEAD, bold: true, size: 56, color: TINTA })] }),
  new Paragraph({ spacing: { after: 480 }, children: [new TextRun({ text: 'Apartados 0 a 8, banco de fichas y anexos. Aportes del equipo: JT (0, 1 y 5), MO (2 y 7) y WF (3 y evaluación del 6). Apartados 4, 6, 8, banco de fichas y anexos completados con apoyo de IA para revisión del equipo.', font: HEAD, size: 24, color: TINTA })] }),
  new Paragraph({ border: { top: { style: BorderStyle.SINGLE, size: 6, color: LINEA, space: 8 } }, children: [new TextRun({ text: 'Centro de Innovación Pedagógica y Educación Digital (CEA) · Universidad de San Buenaventura Cali', color: SEC, size: 20 })] }),
  new Paragraph({ children: [new TextRun({ text: 'Borrador para revisión editorial · diciembre de 2026', color: SEC, size: 20, italics: true })] }),
);
children.push(
  new Paragraph({ children: [new PageBreak()] }),
  new Paragraph({ spacing: { after: 200 }, children: [new TextRun({ text: 'Contenido', font: HEAD, bold: true, size: 36, color: TINTA })] }),
  new TableOfContents('Contenido', { hyperlink: true, headingStyleRange: '1-2' }),
);
files.forEach((f, k) => {
  const p = path.join(DIR, f);
  if (!fs.existsSync(p)) { console.error('Falta', f); process.exit(1); }
  children.push(...convert(fs.readFileSync(p, 'utf8'), false));
});

const hstyle = (size, color, before, after) => ({ run: { font: HEAD, size, bold: true, color }, paragraph: { spacing: { before, after }, keepNext: true, keepLines: true } });
const doc = new Document({
  creator: 'CEA – USB Cali',
  title: 'Cartilla IA para docentes — Borrador integrado',
  styles: {
    default: {
      document: { run: { font: BODY, size: 22, color: TINTA }, paragraph: { spacing: { after: 140, line: 288 } } },
      heading1: hstyle(36, TINTA, 0, 80),
      heading2: hstyle(28, '06538c', 300, 120),
      heading3: hstyle(24, TINTA, 220, 100),
    },
  },
  numbering: {
    config: [
      { reference: 'vinetas', levels: [
        { level: 0, format: LevelFormat.BULLET, text: '•', alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 567, hanging: 283 } } } },
        { level: 1, format: LevelFormat.BULLET, text: '–', alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 1134, hanging: 283 } } } },
      ] },
      { reference: 'casillas', levels: [
        { level: 0, format: LevelFormat.BULLET, text: '☐', alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 567, hanging: 340 } } } },
      ] },
      { reference: 'num', levels: [
        { level: 0, format: LevelFormat.DECIMAL, text: '%1.', alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 567, hanging: 340 } } } },
      ] },
    ],
  },
  sections: [{
    properties: { page: { size: { width: 12240, height: 15840 }, margin: { top: 1440, bottom: 1440, left: 1440, right: 1440 } } },
    footers: { default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.RIGHT, children: [new TextRun({ text: 'Cartilla IA para docentes · CEA · ', color: SEC, size: 18 }), new TextRun({ children: [PageNumber.CURRENT], color: SEC, size: 18 })] })] }) },
    children,
  }],
});
Packer.toBuffer(doc).then(b => { fs.writeFileSync(OUT, b); console.log('OK', OUT); });
