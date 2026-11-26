// Genera Relazione_Homework_2026.docx a partire dagli appunti Markdown di ogni homework.
// Uso:  NODE_PATH=<cartella con node_modules di "docx"> node build_relazione.js
// Per aggiungere un homework: aggiungere una voce a CHAPTERS.

const fs = require("fs");
const path = require("path");
const {
  Document, Packer, Paragraph, TextRun, HeadingLevel, AlignmentType, Table, TableRow,
  TableCell, WidthType, BorderStyle, ShadingType, LevelFormat, TableOfContents, Header,
  Footer, PageNumber, PageBreak, TabStopType,
} = require("docx");

const ROOT = path.resolve(__dirname, "..");
const OUT = path.join(ROOT, "Relazione_Homework_2026.docx");

// ---- Homework inclusi nella relazione (in ordine) ----
const CHAPTERS = [
  { file: "HW1/appunti.md", title: "HW1 – OpenSSL" },
  // { file: "HW2/appunti.md", title: "HW2 – Java Cryptography Architecture" },
];

const HOMEWORK_STATUS = [
  ["HW1", "OpenSSL: chiavi simmetriche e asimmetriche, certificati X.509 v3, catena di certificati, PKCS#12 e keytool", "Completato"],
  ["HW2", "Java Cryptography Architecture: stessi esercizi in Java, firme CAdES/PAdES, estrazione dei campi di un certificato", "Da svolgere"],
  ["HW3", "Apache/Tomcat con HTTPS e hardening del server (linee guida Apache, CIS Benchmark, OWASP), analisi delle vulnerabilità note", "Da svolgere"],
  ["HW4", "Identity Management e Access Control con Keycloak e OpenID Connect, threat analysis, contromisure NIST", "Da svolgere"],
  ["HW5", "Protezione delle credenziali con HashiCorp Vault", "Da svolgere"],
];

// ---- Stile ----
const FONT = "Calibri";
const HEAD_FONT = "Cambria";
const MONO = "Consolas";
const ACCENT = "1F4E5F";      // petrolio scuro
const ACCENT_LIGHT = "DCE8EC";
const CMD_BG = "EAF1F4";
const OUT_BG = "F4F4F4";
const QUOTE_BG = "FFF6E0";
const BORDER = "B7C4CA";
const PAGE_W = 11906, MARGIN = 1134;            // A4, margini 2 cm
const CONTENT_W = PAGE_W - 2 * MARGIN;          // 9638 DXA

// ---------- Inline Markdown -> TextRun ----------
function inline(text, base = {}) {
  const runs = [];
  // link [testo](url) -> testo
  text = text.replace(/\[([^\]]+)\]\([^)]+\)/g, "$1");
  const re = /(`[^`]+`)|(\*\*[^*]+?\*\*)|(~~[^~]+~~)|(\*[^*\s][^*]*?\*)/g;
  let last = 0, m;
  while ((m = re.exec(text)) !== null) {
    if (m.index > last) runs.push(new TextRun({ text: text.slice(last, m.index), ...base }));
    const tok = m[0];
    if (tok.startsWith("`")) {
      runs.push(new TextRun({ text: tok.slice(1, -1), ...base, font: MONO, size: base.size ? base.size - 2 : 19,
        shading: base.noCodeShade ? undefined : { type: ShadingType.CLEAR, fill: "EEF0F1", color: "auto" } }));
    } else if (tok.startsWith("**")) {
      runs.push(...inline(tok.slice(2, -2), { ...base, bold: true }));
    } else if (tok.startsWith("~~")) {
      runs.push(...inline(tok.slice(2, -2), { ...base, strike: true }));
    } else {
      runs.push(...inline(tok.slice(1, -1), { ...base, italics: true }));
    }
    last = m.index + tok.length;
  }
  if (last < text.length) runs.push(new TextRun({ text: text.slice(last), ...base }));
  return runs;
}

// ---------- Blocchi ----------
const HEAD = { 2: HeadingLevel.HEADING_2, 3: HeadingLevel.HEADING_3, 4: HeadingLevel.HEADING_4 };

function codeBlock(lines, isCommand, inQuote) {
  const fill = isCommand ? CMD_BG : OUT_BG;
  const b = { style: BorderStyle.SINGLE, size: 4, color: BORDER, space: 4 };
  return lines.map((l, i) => new Paragraph({
    children: [new TextRun({ text: l.length ? l : " ", font: MONO, size: 17, color: isCommand ? "16323C" : "333333" })],
    shading: { type: ShadingType.CLEAR, fill, color: "auto" },
    border: { top: b, bottom: b, left: b, right: b },
    spacing: { before: i === 0 ? 80 : 0, after: i === lines.length - 1 ? 160 : 0, line: 240 },
    indent: { left: inQuote ? 400 : 100, right: 100 },
    keepLines: true,
    keepNext: i < lines.length - 1 && lines.length < 25,
  }));
}

function splitRow(line) {
  let s = line.trim();
  if (s.startsWith("|")) s = s.slice(1);
  if (s.endsWith("|")) s = s.slice(0, -1);
  // non spezzare sui \| e sulle pipe dentro i backtick
  const cells = []; let cur = "", inCode = false;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === "`") inCode = !inCode;
    if (c === "|" && !inCode && s[i - 1] !== "\\") { cells.push(cur.trim()); cur = ""; continue; }
    cur += c;
  }
  cells.push(cur.trim());
  return cells;
}

function table(rows) {
  const header = splitRow(rows[0]);
  const body = rows.slice(2).map(splitRow);
  const n = header.length;
  // larghezze proporzionali alla lunghezza dei contenuti
  const len = Array(n).fill(0);
  [header, ...body].forEach(r => r.forEach((c, i) => { if (i < n) len[i] = Math.max(len[i], Math.min(c.length, 60)); }));
  const weights = len.map(l => Math.max(l, 8));
  const tot = weights.reduce((a, b) => a + b, 0);
  let widths = weights.map(w => Math.floor(CONTENT_W * w / tot));
  widths[n - 1] += CONTENT_W - widths.reduce((a, b) => a + b, 0);
  const bd = { style: BorderStyle.SINGLE, size: 4, color: BORDER };
  const borders = { top: bd, bottom: bd, left: bd, right: bd };
  const mk = (cells, isHead) => new TableRow({
    tableHeader: isHead, cantSplit: true,
    children: Array.from({ length: n }, (_, i) => new TableCell({
      width: { size: widths[i], type: WidthType.DXA }, borders,
      shading: { type: ShadingType.CLEAR, fill: isHead ? ACCENT : "FFFFFF", color: "auto" },
      margins: { top: 60, bottom: 60, left: 100, right: 100 },
      children: [new Paragraph({
        spacing: { before: 0, after: 0 },
        children: inline((cells[i] || "").replace(/\\\|/g, "|"), isHead
          ? { bold: true, color: "FFFFFF", size: 20, noCodeShade: true } : { size: 20 }),
      })],
    })),
  });
  return [
    new Table({ width: { size: CONTENT_W, type: WidthType.DXA }, columnWidths: widths,
      rows: [mk(header, true), ...body.map(r => mk(r, false))] }),
    new Paragraph({ spacing: { before: 0, after: 120 }, children: [] }),
  ];
}

function para(text, opts = {}) {
  return new Paragraph({
    children: inline(text),
    spacing: { before: 0, after: 120, line: 276 },
    alignment: AlignmentType.JUSTIFIED,
    ...(opts.quote ? { shading: { type: ShadingType.CLEAR, fill: QUOTE_BG, color: "auto" }, indent: { left: 300, right: 300 } } : {}),
  });
}

function bullet(text, level, quote) {
  return new Paragraph({
    numbering: { reference: "bullets", level },
    children: inline(text),
    spacing: { before: 0, after: 60, line: 276 },
    ...(quote ? { shading: { type: ShadingType.CLEAR, fill: QUOTE_BG, color: "auto" } } : {}),
  });
}

// ---------- Parser Markdown (sottoinsieme usato negli appunti) ----------
function parse(lines, quote = false) {
  const out = [];
  let i = 0;
  const isBlockStart = l => /^(#{1,6} |```|\||> |>$|\s*[-*] |\s*\d+\. |---\s*$)/.test(l);
  while (i < lines.length) {
    const line = lines[i];
    if (/^```/.test(line)) {
      const lang = line.slice(3).trim();
      const buf = []; i++;
      while (i < lines.length && !/^```/.test(lines[i])) buf.push(lines[i++]);
      i++;
      out.push(...codeBlock(buf, lang === "bash" || lang === "sh", quote));
      continue;
    }
    const h = line.match(/^(#{2,4}) (.*)$/);
    if (h) {
      out.push(new Paragraph({ heading: HEAD[h[1].length], children: inline(h[2], { noCodeShade: true }) }));
      i++; continue;
    }
    if (/^---\s*$/.test(line) || line.trim() === "") { i++; continue; }
    if (line.startsWith(">")) {
      const buf = [];
      while (i < lines.length && lines[i].startsWith(">")) buf.push(lines[i++].replace(/^> ?/, ""));
      out.push(...parse(buf, true));
      continue;
    }
    if (line.startsWith("|")) {
      const buf = [];
      while (i < lines.length && lines[i].startsWith("|")) buf.push(lines[i++]);
      out.push(...table(buf));
      continue;
    }
    const li = line.match(/^(\s*)([-*]|\d+\.) (.*)$/);
    if (li) {
      while (i < lines.length) {
        const m = lines[i].match(/^(\s*)([-*]|\d+\.) (.*)$/);
        if (!m) break;
        const level = Math.min(Math.floor(m[1].length / 2), 2);
        const txt = /\d+\./.test(m[2]) ? `${m[2]} ${m[3]}` : m[3];
        out.push(bullet(txt, level, quote));
        i++;
      }
      continue;
    }
    // paragrafo: unisce le righe consecutive
    const buf = [line.trim()]; i++;
    while (i < lines.length && lines[i].trim() !== "" && !isBlockStart(lines[i])) buf.push(lines[i++].trim());
    out.push(para(buf.join(" "), { quote }));
  }
  return out;
}

function chapterFromNotes(file, title) {
  const md = fs.readFileSync(path.join(ROOT, file), "utf8").replace(/\r/g, "").split("\n");
  // salta titolo, nota iniziale e indice degli appunti: si parte dalla prima sezione "## " dopo l'Indice
  let start = md.findIndex((l, idx) => /^## /.test(l) && !/^## Indice/.test(l) && idx > 0);
  const body = md.slice(start);
  return [
    new Paragraph({ children: [new PageBreak()] }),
    new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun(title)] }),
    ...parse(body),
  ];
}

// ---------- Frontespizio e introduzione ----------
function centered(text, opts = {}) {
  return new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: opts.before || 0, after: opts.after || 120 },
    children: [new TextRun({ text, font: opts.font || HEAD_FONT, size: opts.size || 24, bold: opts.bold, color: opts.color || "222222", italics: opts.italics })] });
}

function cover() {
  return [
    centered("Università degli Studi di Napoli Federico II", { size: 32, bold: true, color: ACCENT, before: 1200 }),
    centered("Corso di System Security", { size: 26, after: 2000 }),
    centered("Relazione degli Homework 2026", { size: 52, bold: true, color: ACCENT }),
    centered("Crittografia applicata, PKI, hardening e gestione delle identità", { size: 26, italics: true, color: "555555", after: 2400 }),
    centered("Studente: [Nome Cognome]", { font: FONT, size: 24 }),
    centered("Matricola: [N86/XXXXX]", { font: FONT, size: 24 }),
    centered("Docente: [Nome docente]", { font: FONT, size: 24, after: 1600 }),
    centered("Anno accademico 2026/2027", { font: FONT, size: 22, color: "555555" }),
    new Paragraph({ children: [new PageBreak()] }),
    new Paragraph({ heading: HeadingLevel.HEADING_1, pageBreakBefore: false, children: [new TextRun("Indice")] }),
    new TableOfContents("Indice", { hyperlink: true, headingStyleRange: "1-3" }),
  ];
}

function intro() {
  const rows = [
    "| Homework | Contenuto | Stato |", "|---|---|---|",
    ...HOMEWORK_STATUS.map(r => `| **${r[0]}** | ${r[1]} | ${r[2]} |`),
  ];
  const env = [
    "| Componente | Versione / dettaglio |", "|---|---|",
    "| Sistema operativo | Windows 11 Home |",
    "| Shell | Git Bash (MINGW64) |",
    "| OpenSSL | 3.5.3 (16 settembre 2025) |",
    "| Java | JDK 21 (`keytool`), runtime Java 25 |",
    "| Altri strumenti | Maven 3.9, Docker Desktop |",
  ];
  return [
    new Paragraph({ children: [new PageBreak()] }),
    new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun("Introduzione")] }),
    para("Questa relazione documenta lo svolgimento degli homework del corso di System Security (anno 2026). Per ogni esercizio sono riportati gli **obiettivi**, i **comandi eseguiti** con la spiegazione delle opzioni, gli **output reali** ottenuti e un'**analisi** dei risultati dal punto di vista della sicurezza, con riferimenti alla teoria e agli standard (NIST, RFC, OWASP)."),
    para("I blocchi di codice su sfondo azzurro contengono i **comandi** eseguiti; quelli su sfondo grigio riportano l'**output** prodotto. Le chiavi private generate durante gli esercizi non vengono riportate nel documento."),
    new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun("Stato di avanzamento")] }),
    ...table(rows),
    new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun("Ambiente di lavoro")] }),
    ...table(env),
  ];
}

// ---------- Documento ----------
const children = [...cover(), ...intro()];
for (const c of CHAPTERS) children.push(...chapterFromNotes(c.file, c.title));

const hStyle = (size, color, before, after) => ({
  run: { font: HEAD_FONT, size, bold: true, color },
  paragraph: { spacing: { before, after }, keepNext: true, keepLines: true },
});

const doc = new Document({
  creator: "Studente",
  title: "Relazione Homework 2026 – System Security",
  styles: {
    default: { document: { run: { font: FONT, size: 22 } } },
    paragraphStyles: [
      { id: "Heading1", name: "Heading 1", basedOn: "Normal", next: "Normal", quickFormat: true, ...hStyle(36, ACCENT, 0, 240), paragraph: { spacing: { before: 0, after: 240 }, keepNext: true, keepLines: true, outlineLevel: 0 } },
      { id: "Heading2", name: "Heading 2", basedOn: "Normal", next: "Normal", quickFormat: true, ...hStyle(30, ACCENT, 360, 160), paragraph: { spacing: { before: 360, after: 160 }, keepNext: true, keepLines: true, outlineLevel: 1 } },
      { id: "Heading3", name: "Heading 3", basedOn: "Normal", next: "Normal", quickFormat: true, ...hStyle(25, "2D6A7E", 280, 120), paragraph: { spacing: { before: 280, after: 120 }, keepNext: true, keepLines: true, outlineLevel: 2 } },
      { id: "Heading4", name: "Heading 4", basedOn: "Normal", next: "Normal", quickFormat: true, run: { font: FONT, size: 22, bold: true, color: "2D6A7E" }, paragraph: { spacing: { before: 200, after: 80 }, keepNext: true, keepLines: true, outlineLevel: 3 } },
    ],
  },
  numbering: {
    config: [{
      reference: "bullets",
      levels: [0, 1, 2].map(l => ({
        level: l, format: LevelFormat.BULLET, text: ["•", "–", "▪"][l], alignment: AlignmentType.LEFT,
        style: { paragraph: { indent: { left: 360 + 360 * l, hanging: 260 } } },
      })),
    }],
  },
  features: { updateFields: true },
  sections: [{
    properties: { page: { size: { width: PAGE_W, height: 16838 }, margin: { top: MARGIN, bottom: MARGIN, left: MARGIN, right: MARGIN } }, titlePage: true },
    headers: {
      default: new Header({ children: [new Paragraph({ alignment: AlignmentType.RIGHT,
        children: [new TextRun({ text: "System Security – Relazione Homework 2026", size: 18, color: "777777" })] })] }),
      first: new Header({ children: [new Paragraph({ children: [] })] }),
    },
    footers: {
      default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER,
        children: [new TextRun({ children: ["Pagina ", PageNumber.CURRENT, " di ", PageNumber.TOTAL_PAGES], size: 18, color: "777777" })] })] }),
      first: new Footer({ children: [new Paragraph({ children: [] })] }),
    },
    children,
  }],
});

Packer.toBuffer(doc).then(buf => { fs.writeFileSync(OUT, buf); console.log("Scritto:", OUT); });
