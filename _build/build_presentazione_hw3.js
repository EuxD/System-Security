// Genera HW3/Presentazione_HW3_hardening.pptx (installazione, HTTPS, hardening CIS; sezione 4 vulnerabilità da inserire)
// Uso: NODE_PATH=<node_modules con pptxgenjs> APPLY_THEME=<percorso di apply_theme.js> node build_presentazione_hw3.js
const path = require("path");
const pptxgen = require("pptxgenjs");
const { applyTheme } = require(process.env.APPLY_THEME);

const OUT = path.resolve(__dirname, "..", "HW3", "Presentazione_HW3_hardening.pptx");

// Stesso tema della presentazione dell'HW1
const THEME = {
  name: "Homework System Security",
  headFontFace: "Cambria",
  bodyFontFace: "Calibri",
  colors: {
    dk1: "1A1F24", lt1: "FFFFFF", dk2: "12343F", lt2: "EDF3F5",
    accent1: "1F7A8C", accent2: "E8A33D", accent3: "3BA57E", accent4: "D2554F",
    accent5: "5E8798", accent6: "BFD3DB", hlink: "1F7A8C", folHlink: "5E8798",
  },
};
const HEX = THEME.colors;

const pres = new pptxgen();
pres.layout = "LAYOUT_WIDE"; // 13.333 x 7.5
pres.title = "HW3 – Apache con HTTPS e hardening";
pres.author = "Studente";
pres.theme = { headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace };
const C = pres.SchemeColor;
const MONO = "Consolas";
const FOOTER = "HW3 – Apache HTTPS e hardening · System Security 2026";

// ---------------- Layout ----------------
pres.defineSlideMaster({
  title: "TITOLO",
  background: { color: C.text2 },
  objects: [
    { placeholder: { options: { name: "title", type: "title", x: 0.8, y: 2.0, w: 11.7, h: 1.6, fontSize: 50, bold: true, color: C.background1, fontFace: THEME.headFontFace, valign: "bottom", align: "left", margin: 0 }, text: "" } },
    { placeholder: { options: { name: "body", type: "body", x: 0.8, y: 3.75, w: 11.7, h: 1.2, fontSize: 22, color: C.accent6, valign: "top", margin: 0 }, text: "" } },
  ],
});
pres.defineSlideMaster({
  title: "SEZIONE",
  background: { color: C.text2 },
  objects: [
    { placeholder: { options: { name: "title", type: "title", x: 0.8, y: 3.4, w: 11.7, h: 1.2, fontSize: 44, bold: true, color: C.background1, fontFace: THEME.headFontFace, valign: "top", align: "left", margin: 0 }, text: "" } },
    { placeholder: { options: { name: "body", type: "body", x: 0.8, y: 4.6, w: 11.7, h: 1.0, fontSize: 20, color: C.accent6, valign: "top", margin: 0 }, text: "" } },
  ],
  slideNumber: { x: 11.9, y: 6.95, w: 0.9, h: 0.35, fontSize: 11, color: C.accent6, align: "right" },
});
pres.defineSlideMaster({
  title: "CONTENUTO",
  background: { color: C.background1 },
  objects: [
    { placeholder: { options: { name: "title", type: "title", x: 0.6, y: 0.35, w: 12.1, h: 0.85, fontSize: 34, bold: true, color: C.text2, fontFace: THEME.headFontFace, valign: "middle", align: "left", margin: 0 }, text: "" } },
    { text: { text: FOOTER, options: { x: 0.6, y: 6.98, w: 7, h: 0.3, fontSize: 10, color: C.accent5, margin: 0 } } },
  ],
  slideNumber: { x: 11.9, y: 6.95, w: 0.9, h: 0.35, fontSize: 11, color: C.accent5, align: "right" },
});

// ---------------- Helper ----------------
let n = 0;
const id = (s) => `${s}_${++n}`;
const shadow = () => ({ type: "outer", color: "000000", blur: 8, offset: 2, angle: 90, opacity: 0.12 });

function card(s, x, y, w, h, opts = {}) {
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h, rectRadius: 0.12, fill: { color: opts.fill || C.background2 },
    line: { color: opts.line || opts.fill || C.background2, width: opts.line ? 1.25 : 0.5 }, shadow: opts.shadow ? shadow() : undefined, objectName: id("card") });
}
function circle(s, x, y, d, label, fill = C.accent1, color = C.background1, size = 18) {
  s.addShape(pres.shapes.OVAL, { x, y, w: d, h: d, fill: { color: fill }, line: { color: fill }, objectName: id("cerchio") });
  s.addText(label, { x, y, w: d, h: d, fontSize: size, bold: true, color, align: "center", valign: "middle", margin: 0, isTextBox: true, objectName: id("etichetta") });
}
function txt(s, text, o) {
  s.addText(text, { isTextBox: true, margin: 0, valign: "top", fontSize: 16, color: C.text1, objectName: id("testo"), ...o });
}
// riquadro "terminale": lines = stringhe o array di run
function term(s, x, y, w, h, lines, o = {}) {
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h, rectRadius: 0.1, fill: { color: o.fill || C.text2 }, line: { color: o.fill || C.text2 }, objectName: id("terminale") });
  const runs = [];
  lines.forEach((l, i) => {
    const parts = Array.isArray(l) ? l : [{ text: l }];
    parts.forEach((p, j) => runs.push({ text: p.text, options: { color: p.color || C.background1, bold: !!p.bold,
      breakLine: j === parts.length - 1 && i < lines.length - 1 } }));
  });
  s.addText(runs, { x: x + 0.2, y: y + 0.15, w: w - 0.4, h: h - 0.3, fontFace: MONO, fontSize: o.size || 13, valign: o.valign || "top",
    margin: 0, isTextBox: true, paraSpaceAfter: 2, objectName: id("codice") });
}
function arrow(s, x1, y1, x2, y2, color = C.accent5) {
  s.addShape(pres.shapes.LINE, { x: Math.min(x1, x2), y: Math.min(y1, y2), w: Math.abs(x2 - x1) || 0.001, h: Math.abs(y2 - y1) || 0.001,
    flipH: x2 < x1, flipV: y2 < y1, line: { color, width: 2, endArrowType: "triangle" }, objectName: id("freccia") });
}
function stat(s, x, y, w, big, small, color = C.accent1) {
  txt(s, big, { x, y, w, h: 0.9, fontSize: 40, bold: true, color, fontFace: THEME.headFontFace, valign: "bottom" });
  txt(s, small, { x, y: y + 0.95, w, h: 0.7, fontSize: 14, color: C.accent5 });
}
function chip(s, x, y, w, label, fill = C.accent1, color = C.background1, size = 13) {
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h: 0.36, rectRadius: 0.18, fill: { color: fill }, line: { color: fill }, objectName: id("chip") });
  txt(s, label, { x, y, w, h: 0.36, fontSize: size, bold: true, color, align: "center", valign: "middle" });
}
// stato di una raccomandazione CIS
const STATO = {
  mod: { label: "Modificata", fill: C.accent1 },
  ok: { label: "Già conforme", fill: C.accent3 },
  na: { label: "Non applicabile", fill: C.accent5 },
  eq: { label: "Controllo equivalente", fill: C.accent5 },
  lab: { label: "Accettata (lab)", fill: C.accent2 },
  dopo: { label: "Vulnerabilità", fill: C.accent2 },
};
function content(sectionTitle, title, notes) {
  const s = pres.addSlide({ masterName: "CONTENUTO", sectionTitle });
  s.addText(title, { placeholder: "title" });
  if (notes) s.addNotes(notes);
  return s;
}
function section(sectionTitle, num, title, sub, notes) {
  const s = pres.addSlide({ masterName: "SEZIONE", sectionTitle });
  circle(s, 0.8, 1.9, 1.2, String(num), C.accent2, C.text2, 40);
  s.addText(title, { placeholder: "title" });
  s.addText(sub, { placeholder: "body" });
  if (notes) s.addNotes(notes);
  return s;
}
const cell = (text, o = {}) => ({ text, options: { fontSize: 13, color: C.text1, valign: "middle", ...o } });
const head = (text) => cell(text, { bold: true, color: C.background1, fill: { color: C.text2 } });
const tableOpts = (x, y, w, colW, rowH) => ({ x, y, w, colW, rowH, border: { type: "solid", pt: 0.75, color: HEX.accent6 },
  fill: { color: C.background1 }, margin: [0, 0.1, 0, 0.1], valign: "middle", objectName: id("tabella") });

// =====================================================================
// INTRODUZIONE
// =====================================================================
pres.addSection({ title: "Introduzione" });
{
  const s = pres.addSlide({ masterName: "TITOLO", sectionTitle: "Introduzione" });
  s.addText("HW3 – Apache con HTTPS e hardening", { placeholder: "title" });
  s.addText("Configurazione sicura di Apache httpd 2.4 secondo il CIS Benchmark", { placeholder: "body" });
  txt(s, "System Security · Homework 2026 · [Nome Cognome]", { x: 0.8, y: 6.3, w: 11.7, h: 0.4, fontSize: 16, color: C.accent6 });
  s.addNotes("Terzo homework: installare Apache, attivare HTTPS con i certificati generati nell'HW1 e configurare il server in modo sicuro seguendo le linee guida, con il CIS Apache HTTP Server 2.4 Benchmark come riferimento principale, e infine analizzare e mitigare le vulnerabilità note della versione installata.");
}
{
  const s = content("Introduzione", "Cosa chiede l'homework",
    "La traccia dell'HW3 chiede: generare i certificati per HTTPS (fatto nell'HW1 e riusato qui), configurare SSL in Apache, poi seguire le linee guida di configurazione sicura (documentazione Apache, CIS Benchmark, OWASP) e infine analizzare e mitigare le vulnerabilità note della versione installata. La presentazione segue questi quattro punti nell'ordine.");
  const items = [
    ["1", "Certificati per HTTPS", "Catena Root → Intermedia → server generata nell'HW1 e riusata qui"],
    ["2", "Configurare SSL", "mod_ssl, virtual host HTTPS, verifica con openssl e curl"],
    ["3", "Linee guida di sicurezza", "CIS Benchmark come riferimento, con documentazione Apache e OWASP"],
    ["4", "Vulnerabilità della versione", "Analisi con CVE, CWE e NVD, e mitigazione"],
  ];
  const cw = 2.85, gap = 0.233, y = 1.6;
  items.forEach(([num, h, body], i) => {
    const x = 0.6 + i * (cw + gap);
    card(s, x, y, cw, 3.7, { shadow: true, fill: C.background2 });
    circle(s, x + 0.3, y + 0.35, 0.75, num, C.accent1, C.background1, 24);
    txt(s, h, { x: x + 0.3, y: y + 1.35, w: cw - 0.6, h: 0.8, fontSize: 20, bold: true, color: C.text2, fontFace: THEME.headFontFace });
    txt(s, body, { x: x + 0.3, y: y + 2.2, w: cw - 0.6, h: 1.3, fontSize: 16, color: C.text1 });
  });
}
{
  const s = content("Introduzione", "Ambiente di laboratorio",
    "Tutto gira su un solo PC Windows 11. Apache è nell'immagine Docker ufficiale httpd:2.4.49, del settembre 2021, scelta volutamente vecchia e vulnerabile per la parte sulle vulnerabilità. Il container si chiama apache-hw3 e pubblica le porte solo sull'indirizzo locale 127.0.0.1: HTTP sulla 8080 e HTTPS sulla 8443. Il lavoro è in un repository GitHub di gruppo. Docker dà un Linux reale, una versione esatta e un ambiente isolato che si ricrea con un comando.");
  const rows = [
    ["Sistema", "Windows 11 · Git Bash (MINGW64)"],
    ["Container", "Docker Desktop 28.5.1 · Docker Compose"],
    ["Immagine", "httpd:2.4.49 (Debian 10, OpenSSL 1.1.1d)"],
    ["Nome", "apache-hw3"],
    ["Indirizzi", "http://localhost:8080 · https://localhost:8443"],
    ["Esposizione", "porte pubblicate solo su 127.0.0.1"],
    ["Lavoro", "repository GitHub del gruppo"],
  ];
  s.addTable(rows.map(([a, b]) => [cell(a, { bold: true, color: C.text2, fontSize: 15 }), cell(b, { fontSize: 15 })]),
    tableOpts(0.6, 1.55, 6.6, [1.7, 4.9], 0.6));
  txt(s, "Perché Apache in Docker", { x: 7.7, y: 1.5, w: 5.0, h: 0.45, fontSize: 20, bold: true, color: C.text2, fontFace: THEME.headFontFace });
  const why = [
    ["Linux reale", "il CIS presuppone Linux: utenti, permessi, moduli"],
    ["Versione esatta", "il tag 2.4.49 fissa il software da analizzare"],
    ["Vulnerabile di proposito", "CVE-2021-41773, nel catalogo CISA KEV"],
    ["Isolato e ripetibile", "non tocca il PC, si ricrea con un comando"],
  ];
  why.forEach(([h, b], i) => {
    const y = 2.1 + i * 1.12;
    card(s, 7.7, y, 5.0, 0.95);
    txt(s, h, { x: 7.95, y: y + 0.12, w: 4.6, h: 0.35, fontSize: 16, bold: true, color: C.accent1 });
    txt(s, b, { x: 7.95, y: y + 0.5, w: 4.6, h: 0.4, fontSize: 14 });
  });
}
{
  const s = content("Introduzione", "Struttura del progetto",
    "La cartella HW3 del repository contiene tutto. compose.yaml descrive il container; docker/Dockerfile estende l'immagine ufficiale (utente dedicato, file di root, script di esempio rimossi). La configurazione di Apache sta in conf/ ed è montata nel container in sola lettura, insieme al sito in htdocs/. conf/original/ è la copia di fabbrica, usata per i confronti con diff. La chiave privata sta in secrets/ e viene copiata in un volume Docker con permessi 0400 root. client/root_ca.crt serve per fidarsi del certificato solo nei comandi di test. scansioni/ contiene i risultati di sslscan prima e dopo l'hardening.");
  term(s, 0.6, 1.5, 7.3, 4.6, [
    [{ text: "HW3/", color: C.accent2, bold: true }],
    [{ text: "├─ compose.yaml       " }, { text: "avvio del container", color: C.accent6 }],
    [{ text: "├─ docker/Dockerfile  " }, { text: "utente apache, file root", color: C.accent6 }],
    [{ text: "├─ conf/              " }, { text: "configurazione (sola lettura)", color: C.accent6 }],
    [{ text: "│  ├─ httpd.conf" }],
    [{ text: "│  ├─ extra/httpd-ssl.conf" }],
    [{ text: "│  ├─ certs/server_chain.crt" }],
    [{ text: "│  └─ original/       " }, { text: "copia di fabbrica", color: C.accent6 }],
    [{ text: "├─ htdocs/index.html  " }, { text: "sito (sola lettura)", color: C.accent6 }],
    [{ text: "├─ secrets/server.key " }, { text: "→ volume Docker 0400", color: C.accent6 }],
    [{ text: "├─ client/root_ca.crt " }, { text: "fiducia solo nei test", color: C.accent6 }],
    [{ text: "├─ scansioni/         " }, { text: "sslscan prima / dopo", color: C.accent6 }],
    [{ text: "└─ appunti.md         " }, { text: "comandi, output, analisi", color: C.accent6 }],
  ], { size: 14 });
  // schema PC -> container
  txt(s, "PC (Windows)", { x: 8.4, y: 1.5, w: 2.0, h: 0.4, fontSize: 15, bold: true, color: C.text2, align: "center" });
  txt(s, "Container", { x: 10.7, y: 1.5, w: 2.0, h: 0.4, fontSize: 15, bold: true, color: C.text2, align: "center" });
  const map = [
    ["conf/", "…/conf", "sola lettura"],
    ["htdocs/", "…/htdocs", "sola lettura"],
    ["secrets/", "…/private", "volume 0400"],
  ];
  map.forEach(([a, b, lbl], i) => {
    const y = 2.1 + i * 1.45;
    card(s, 8.4, y, 2.0, 0.6, { fill: C.background2 });
    txt(s, a, { x: 8.4, y, w: 2.0, h: 0.6, fontSize: 15, fontFace: MONO, align: "center", valign: "middle", color: C.text2 });
    card(s, 10.7, y, 2.0, 0.6, { fill: C.accent1 });
    txt(s, b, { x: 10.7, y, w: 2.0, h: 0.6, fontSize: 15, fontFace: MONO, align: "center", valign: "middle", color: C.background1 });
    arrow(s, 10.45, y + 0.3, 10.65, y + 0.3);
    txt(s, lbl, { x: 8.4, y: y + 0.68, w: 4.3, h: 0.35, fontSize: 13, color: C.accent5, align: "center" });
  });
  txt(s, "Porte: 127.0.0.1:8080 → 80 · 127.0.0.1:8443 → 443", { x: 8.4, y: 6.15, w: 4.3, h: 0.4, fontSize: 13, color: C.accent5, align: "center" });
}
{
  const s = content("Introduzione", "Riferimenti e metodo",
    "Il riferimento principale è il CIS Apache HTTP Server 2.4 Benchmark versione 2.4.0: per ogni raccomandazione indica una verifica (Audit) e una correzione (Remediation), e abbiamo applicato i suoi valori. La documentazione Apache e le linee guida OWASP servono per capire le direttive e come termine di confronto. Il metodo: si esegue la verifica del CIS, si applica la correzione, si verifica di nuovo. Uno strumento esterno è stato usato solo dove il CIS lo indica, cioè sslscan per i cifrari. Ogni modifica è stata prima provata in un container usa e getta. Le raccomandazioni già soddisfatte sono segnate come conformi, con la prova.");
  card(s, 0.6, 1.5, 6.2, 1.55, { fill: C.text2 });
  txt(s, "CIS Apache HTTP Server 2.4 Benchmark v2.4.0", { x: 0.9, y: 1.65, w: 5.7, h: 0.5, fontSize: 19, bold: true, color: C.background1, fontFace: THEME.headFontFace });
  txt(s, "Riferimento principale: 12 capitoli, 86 raccomandazioni, ognuna con verifica (Audit) e correzione (Remediation)", { x: 0.9, y: 2.2, w: 5.7, h: 0.75, fontSize: 14, color: C.accent6 });
  const refs = [
    ["Apache", "Security Tips · SSL/TLS How-To · documentazione di mod_ssl"],
    ["OWASP", "TLS e HSTS Cheat Sheet · Secure Headers Project · WSTG"],
    ["Mozilla", "SSL Configuration Generator (confronto per i cifrari)"],
  ];
  refs.forEach(([h, b], i) => {
    const y = 3.3 + i * 1.05;
    card(s, 0.6, y, 6.2, 0.85);
    txt(s, h, { x: 0.9, y: y + 0.1, w: 1.4, h: 0.65, fontSize: 16, bold: true, color: C.accent1, valign: "middle" });
    txt(s, b, { x: 2.3, y: y + 0.1, w: 4.3, h: 0.65, fontSize: 14, valign: "middle" });
  });
  txt(s, "Metodo", { x: 7.4, y: 1.5, w: 5.3, h: 0.45, fontSize: 20, bold: true, color: C.text2, fontFace: THEME.headFontFace });
  const steps = [
    ["1", "Verifica (Audit)", "comando o strumento indicato dal CIS"],
    ["2", "Correzione (Remediation)", "valore del CIS, provato prima in un container usa e getta"],
    ["3", "Nuova verifica", "stesso controllo: risultato prima e dopo"],
  ];
  steps.forEach(([num, h, b], i) => {
    const y = 2.1 + i * 1.25;
    circle(s, 7.4, y, 0.6, num, C.accent1, C.background1, 18);
    txt(s, h, { x: 8.2, y, w: 4.5, h: 0.4, fontSize: 17, bold: true, color: C.text2 });
    txt(s, b, { x: 8.2, y: y + 0.42, w: 4.5, h: 0.6, fontSize: 14 });
  });
  card(s, 7.4, 5.85, 5.3, 0.8, { fill: C.background2 });
  txt(s, "Strumenti solo se indicati dal CIS (sslscan per i cifrari). Già conformi = nessuna modifica, con la prova.", { x: 7.6, y: 5.92, w: 4.9, h: 0.66, fontSize: 13, color: C.text2, valign: "middle" });
}

// =====================================================================
// 1-2. INSTALLAZIONE E HTTPS
// =====================================================================
pres.addSection({ title: "Installazione e HTTPS" });
section("Installazione e HTTPS", 1, "Installazione e HTTPS", "Apache 2.4.49 di fabbrica e certificati dell'HW1",
  "Prima parte: Apache così come esce dall'immagine ufficiale, poi l'attivazione di HTTPS con la catena di certificati costruita nell'HW1.");
{
  const s = content("Installazione e HTTPS", "Situazione di partenza",
    "Il server di fabbrica funziona, ma ha tutti i difetti tipici di una configurazione predefinita: serve il sito solo in HTTP, cioè in chiaro; l'header Server rivela la versione esatta; mostra la pagina di esempio 'It works!'; carica 22 moduli, molti dei quali inutili. La copia di fabbrica della configurazione è stata salvata in conf/original per poter confrontare ogni modifica.");
  stat(s, 0.6, 1.4, 2.8, "2.4.49", "Apache, settembre 2021");
  stat(s, 3.65, 1.4, 2.8, "HTTP", "solo in chiaro, nessun HTTPS", C.accent4);
  stat(s, 6.7, 1.4, 2.8, "22", "moduli caricati");
  stat(s, 9.75, 1.4, 2.9, "Server:", "versione esposta in ogni risposta", C.accent4);
  term(s, 0.6, 3.5, 7.2, 2.55, [
    [{ text: "$ ", color: C.accent2 }, { text: "curl -i http://localhost:8080/" }],
    "HTTP/1.1 200 OK",
    [{ text: "Server: Apache/2.4.49 (Unix)", color: C.accent2 }],
    "ETag: \"2d-…\"",
    "Content-Type: text/html",
    "",
    "<html><body><h1>It works!</h1></body></html>",
  ], { size: 14 });
  const probs = ["Traffico in chiaro", "Versione rivelata (fingerprinting)", "Pagina di esempio pubblica", "Moduli inutili caricati"];
  probs.forEach((p, i) => {
    const y = 3.55 + i * 0.72;
    circle(s, 8.3, y + 0.03, 0.45, "!", C.accent4, C.background1, 16);
    txt(s, p, { x: 8.95, y, w: 3.8, h: 0.5, fontSize: 16, valign: "middle" });
  });
}
{
  const s = content("Installazione e HTTPS", "HTTPS con la catena dell'HW1",
    "HTTPS usa la catena costruita nell'HW1: Root CA, CA intermedia e certificato del server per localhost, con SAN localhost e 127.0.0.1. In httpd.conf si caricano mod_ssl e la cache delle sessioni e si include httpd-ssl.conf; lì si indicano il certificato con la catena e la chiave. La verifica con openssl s_client mostra TLS 1.3, scambio di chiavi X25519 e catena verificata. La Root CA non è stata installata nel trust store di Windows: la sua chiave privata è nel repository pubblico, quindi chiunque potrebbe usarla per emettere certificati falsi. La fiducia è limitata ai comandi di test con -CAfile e --cacert.");
  const chain = [["Root CA", C.text2], ["CA Intermedia", C.accent5], ["Server\nCN=localhost", C.accent1]];
  chain.forEach(([lbl, col], i) => {
    const y = 1.55 + i * 1.35;
    card(s, 0.6, y, 2.9, 0.95, { fill: col });
    txt(s, lbl, { x: 0.6, y, w: 2.9, h: 0.95, fontSize: 16, bold: true, color: C.background1, align: "center", valign: "middle" });
    if (i < 2) arrow(s, 2.05, y + 0.98, 2.05, y + 1.32);
  });
  txt(s, "SAN: localhost, 127.0.0.1", { x: 0.6, y: 5.6, w: 2.9, h: 0.35, fontSize: 13, color: C.accent5, align: "center" });
  term(s, 3.9, 1.5, 4.5, 4.45, [
    [{ text: "# httpd.conf", color: C.accent6 }],
    "LoadModule socache_shmcb_module …",
    "LoadModule ssl_module …",
    "Include conf/extra/httpd-ssl.conf",
    "",
    [{ text: "# httpd-ssl.conf", color: C.accent6 }],
    "ServerName localhost:443",
    "SSLCertificateFile …/server_chain.crt",
    "SSLCertificateKeyFile …/server.key",
    "",
    [{ text: "# compose.yaml", color: C.accent6 }],
    "\"127.0.0.1:8443:443\"",
  ], { size: 13 });
  term(s, 8.8, 1.5, 3.9, 1.85, [
    [{ text: "$ ", color: C.accent2 }, { text: "openssl s_client … -brief" }],
    "Protocol version: TLSv1.3",
    "Ciphersuite: TLS_AES_256_GCM_SHA384",
    "Peer Temp Key: X25519",
    [{ text: "Verification: OK", color: C.accent3, bold: true }],
  ], { size: 12 });
  card(s, 8.8, 3.6, 3.9, 2.35, { fill: C.background2 });
  txt(s, "Root CA non installata in Windows", { x: 9.05, y: 3.8, w: 3.45, h: 0.4, fontSize: 16, bold: true, color: C.accent4 });
  txt(s, "La sua chiave privata è nel repository pubblico: chiunque potrebbe emettere certificati falsi. La fiducia resta limitata ai test (-CAfile, --cacert)", { x: 9.05, y: 4.3, w: 3.45, h: 1.5, fontSize: 14 });
}

// =====================================================================
// 3.A SSL/TLS
// =====================================================================
pres.addSection({ title: "SSL/TLS – CIS capitolo 7" });
section("SSL/TLS – CIS capitolo 7", 2, "SSL/TLS", "CIS capitolo 7: protocolli, cifrari, HTTPS ovunque, chiave privata",
  "Seconda parte: la configurazione TLS secondo il capitolo 7 del CIS Benchmark, verificata con sslscan, lo scanner che il CIS indica nella procedura di verifica delle raccomandazioni sui cifrari.");
{
  const s = content("SSL/TLS – CIS capitolo 7", "Verifica con sslscan: prima e dopo",
    "Per il capitolo 7 abbiamo usato sslscan, lo strumento indicato dal CIS nell'Audit delle raccomandazioni 7.5, 7.8 e 7.12. L'immagine è costruita dal repository ufficiale, versione 2.2.4, e include una propria copia di OpenSSL che supporta anche i protocolli vecchi, così può verificare se il server li accetta. Il container di sslscan condivide la rete di quello di Apache. Risultati: TLS 1.0 e 1.1 erano accettati e ora sono rifiutati; i cifrari TLS 1.2 sono passati da 46 a 29 e quelli senza forward secrecy da 17 a zero; HTTP ora reindirizza su HTTPS e c'è HSTS. Le due scansioni complete sono salvate in scansioni/.");
  const stats = [
    ["TLS 1.0 / 1.1", "accettati", "rifiutati"],
    ["Cifrari TLS 1.2", "46", "29"],
    ["Senza forward secrecy", "17", "0"],
    ["HTTP (porta 80)", "200, in chiaro", "301 → HTTPS"],
    ["Header HSTS", "assente", "max-age=600"],
  ];
  stats.forEach(([lbl, a, b], i) => {
    const y = 1.5 + i * 0.95;
    txt(s, lbl, { x: 0.6, y, w: 3.4, h: 0.75, fontSize: 17, bold: true, color: C.text2, valign: "middle" });
    card(s, 4.1, y, 2.5, 0.75, { fill: C.background2 });
    txt(s, a, { x: 4.1, y, w: 2.5, h: 0.75, fontSize: 18, bold: true, color: C.accent4, align: "center", valign: "middle" });
    arrow(s, 6.7, y + 0.375, 7.15, y + 0.375);
    card(s, 7.25, y, 2.5, 0.75, { fill: C.accent3 });
    txt(s, b, { x: 7.25, y, w: 2.5, h: 0.75, fontSize: 18, bold: true, color: C.background1, align: "center", valign: "middle" });
  });
  txt(s, "Prima", { x: 4.1, y: 6.3, w: 2.5, h: 0.35, fontSize: 13, color: C.accent5, align: "center" });
  txt(s, "Dopo", { x: 7.25, y: 6.3, w: 2.5, h: 0.35, fontSize: 13, color: C.accent5, align: "center" });
  card(s, 10.2, 1.5, 2.5, 4.65, { fill: C.text2 });
  txt(s, "sslscan 2.2.4", { x: 10.4, y: 1.7, w: 2.1, h: 0.45, fontSize: 18, bold: true, color: C.accent2, fontFace: THEME.headFontFace });
  txt(s, [
    { text: "Indicato dal CIS nell'Audit di 7.5, 7.8, 7.12", options: { breakLine: true } },
    { text: " ", options: { breakLine: true } },
    { text: "Costruito dal repository ufficiale", options: { breakLine: true } },
    { text: " ", options: { breakLine: true } },
    { text: "Eseguito nella rete del container di Apache" },
  ], { x: 10.4, y: 2.3, w: 2.1, h: 3.6, fontSize: 14, color: C.background1 });
}
{
  const s = content("SSL/TLS – CIS capitolo 7", "Capitolo 7, raccomandazione per raccomandazione",
    "Sette raccomandazioni hanno richiesto una modifica, tre erano già soddisfatte dai valori predefiniti di Apache (mod_ssl attivato al passo 2, rinegoziazione e compressione disattivate). La 7.2, certificato fidato, è accettata per il laboratorio perché la CA è quella privata dell'HW1. La 7.10, OCSP stapling, non è applicabile: la nostra PKI non ha un servizio OCSP e attivarla produrrebbe solo errori nei log.");
  const rows = [
    ["7.1", "mod_ssl installato", "ok", "attivato al passo 2"],
    ["7.2", "certificato valido e fidato", "lab", "CA privata dell'HW1"],
    ["7.3", "chiave privata protetta", "mod", "volume Docker, 0400 root:root"],
    ["7.4", "TLS 1.0 e 1.1 disabilitati", "mod", "SSLProtocol -all +TLSv1.2 +TLSv1.3", true],
    ["7.5", "cifrari deboli disabilitati", "mod", "!NULL:!SSLv2:!aNULL", true],
    ["7.6", "rinegoziazione insicura disabilitata", "ok", "predefinito off"],
    ["7.7", "compressione disabilitata", "ok", "predefinito off"],
    ["7.8", "cifrari medi (3DES, IDEA) disabilitati", "mod", "!IDEA", true],
    ["7.9", "tutto il contenuto via HTTPS", "mod", "Redirect permanent sulla porta 80"],
    ["7.10", "OCSP stapling (Level 2)", "na", "la PKI non ha un servizio OCSP"],
    ["7.11", "HSTS", "mod", "max-age=600", true],
    ["7.12", "solo forward secrecy (Level 2)", "mod", "SSLCipherSuite ECDHE:DHE:…", true],
  ];
  const data = [[head("CIS"), head("Raccomandazione"), head("Esito"), head("Modifica o motivo")]];
  rows.forEach(([c, r, st, m, mono]) => data.push([
    cell(c, { bold: true, color: C.text2 }), cell(r),
    cell(STATO[st].label, { bold: true, color: C.background1, fill: { color: STATO[st].fill }, align: "center" }),
    cell(m, mono ? { fontFace: MONO, fontSize: 12 } : {}),
  ]));
  s.addTable(data, tableOpts(0.6, 1.45, 12.1, [0.8, 4.3, 2.0, 5.0], 0.39));
}
{
  const s = content("SSL/TLS – CIS capitolo 7", "Configurazione TLS risultante",
    "Queste sono tutte le righe cambiate per il capitolo 7. La stringa dei cifrari è quella indicata dal CIS: ammette solo lo scambio di chiavi effimero ECDHE o DHE, ed esclude i cifrari deboli e quelli di media robustezza. Il redirect sta in un virtual host dedicato alla porta 80, altrimenti il sito HTTPS lo erediterebbe e reindirizzerebbe verso se stesso all'infinito. Il max-age di HSTS è quello del CIS, volutamente breve, perché HSTS vale per tutto l'host localhost. La stringa del CIS lascia attivi anche cifrari non AEAD (CBC): Mozilla e OWASP sarebbero più restrittivi, ed è un possibile miglioramento.");
  term(s, 0.6, 1.5, 7.8, 4.2, [
    [{ text: "# conf/extra/httpd-ssl.conf", color: C.accent6 }],
    [{ text: "SSLProtocol -all +TLSv1.2 +TLSv1.3" }, { text: "      7.4", color: C.accent2 }],
    [{ text: "SSLCipherSuite ECDHE:DHE:!NULL:!SSLv2:\\" }],
    [{ text: "  !RC4:!aNULL:!3DES:!IDEA" }, { text: "         7.5 7.8 7.12", color: C.accent2 }],
    [{ text: "SSLHonorCipherOrder on" }, { text: "            7.5", color: C.accent2 }],
    [{ text: "Header always set Strict-Transport-\\" }],
    [{ text: "  Security \"max-age=600\"" }, { text: "           7.11", color: C.accent2 }],
    [{ text: "SSLCertificateKeyFile \\" }],
    [{ text: "  \"/usr/local/apache2/private/server.key\"" }, { text: " 7.3", color: C.accent2 }],
    "",
    [{ text: "# conf/httpd.conf", color: C.accent6 }],
    [{ text: "<VirtualHost *:80>" }, { text: "                7.9", color: C.accent2 }],
    "  Redirect permanent / https://localhost:8443/",
    "</VirtualHost>",
  ], { size: 13 });
  const notes = [
    ["Redirect nel <VirtualHost *:80>", "Nella configurazione generale lo erediterebbe anche HTTPS: loop infinito"],
    ["HSTS breve (600 s)", "Valore del CIS: HSTS vale per tutto localhost, su ogni porta"],
    ["Oltre il CIS", "La stringa CIS ammette ancora cifrari CBC: Mozilla e OWASP solo AEAD"],
  ];
  notes.forEach(([h, b], i) => {
    const y = 1.5 + i * 1.45;
    card(s, 8.8, y, 3.9, 1.25, { fill: C.background2 });
    txt(s, h, { x: 9.05, y: y + 0.15, w: 3.45, h: 0.45, fontSize: 15, bold: true, color: C.accent1 });
    txt(s, b, { x: 9.05, y: y + 0.58, w: 3.45, h: 0.6, fontSize: 13 });
  });
}
{
  const s = content("SSL/TLS – CIS capitolo 7", "Chiave privata: dal bind mount al volume (7.3)",
    "Il CIS 7.3 chiede che la chiave privata appartenga a root con permessi 0400, cioè leggibile solo da root. Il processo padre di Apache gira come root e legge la chiave una volta all'avvio; i processi figli, che rispondono alle richieste, girano come utente non privilegiato. Con il bind mount da Windows i permessi Unix non esistono e il file appariva come 0777: lo abbiamo dimostrato facendo leggere la chiave all'utente dei processi figli. chmod non è possibile su una cartella montata in sola lettura. La soluzione è un volume Docker, che vive nel file system Linux di Docker: la chiave è copiata con install -m 0400 e montata in sola lettura in /usr/local/apache2/private.");
  const cols = [
    ["Prima: bind mount da Windows", C.accent4, ["conf/certs/server.key", "-rwxrwxrwx  root root", "daemon PUÒ leggere la chiave"]],
    ["Dopo: volume Docker", C.accent3, ["/usr/local/apache2/private/server.key", "-r--------  root root", "il processo figlio NON può leggerla"]],
  ];
  cols.forEach(([h, col, lines], i) => {
    const x = 0.6 + i * 6.25;
    card(s, x, 1.5, 5.85, 2.95, { shadow: true, fill: C.background1, line: HEX.accent6 });
    chip(s, x + 0.3, 1.75, 3.6, h, col, C.background1, 14);
    txt(s, lines[0], { x: x + 0.3, y: 2.45, w: 5.3, h: 0.45, fontSize: 15, fontFace: MONO, color: C.text2 });
    txt(s, lines[1], { x: x + 0.3, y: 3.05, w: 5.3, h: 0.6, fontSize: 24, bold: true, fontFace: MONO, color: col });
    txt(s, lines[2], { x: x + 0.3, y: 3.85, w: 5.3, h: 0.5, fontSize: 16, color: C.text1 });
  });
  term(s, 0.6, 4.75, 12.1, 1.2, [
    [{ text: "# Dockerfile e compose: chiave copiata una volta nel volume, poi montata in sola lettura", color: C.accent6 }],
    [{ text: "$ ", color: C.accent2 }, { text: "docker run --rm -v apache-hw3-key:/key -v …/secrets:/src:ro httpd:2.4.49 \\" }],
    "    install -o root -g root -m 0400 /src/server.key /key/server.key",
  ], { size: 13 });
}

// =====================================================================
// 3.B WEB SERVER
// =====================================================================
pres.addSection({ title: "Web server – CIS capitoli 1-12" });
section("Web server – CIS capitoli 1-12", 3, "Configurazione del web server", "CIS capitoli 1-6 e 8-12: moduli, utenti, accessi, funzionalità, log, limiti",
  "Terza parte: tutti gli altri capitoli del CIS Benchmark, uno alla volta, nell'ordine del benchmark.");
{
  const s = content("Web server – CIS capitoli 1-12", "Panoramica dei capitoli",
    "Panoramica dei capitoli del CIS diversi dal 7. Due capitoli erano già conformi senza modifiche (1 e 4). Sette hanno richiesto modifiche. I capitoli 11 e 12, SELinux e AppArmor, non sono applicabili in Docker Desktop, che non li usa: l'isolamento è dato dal container (seccomp, capabilities ridotte, utente non root, cartelle in sola lettura).");
  const caps = [
    ["1", "Pianificazione", "ok", "scelte documentate, immagine ufficiale"],
    ["2", "Moduli", "mod", "8 moduli disattivati"],
    ["3", "Utenti e permessi", "mod", "utente apache, file di root"],
    ["4", "Controllo accessi", "ok", "radice negata, AllowOverride None"],
    ["5", "Funzionalità", "mod", "15 modifiche su 18"],
    ["6", "Log", "mod", "formato completo, livello, rotazione"],
    ["8", "Fuga di informazioni", "mod", "ServerTokens Prod"],
    ["9", "Denial of Service", "mod", "Timeout 10"],
    ["10", "Limiti richieste", "mod", "LimitRequest* · corpo max 100 KB"],
    ["11-12", "SELinux / AppArmor", "na", "isolamento del container"],
  ];
  const cw = 2.3, ch = 2.5, gx = 0.15, gy = 0.2;
  caps.forEach(([num, h, st, b], i) => {
    const col = i % 5, row = Math.floor(i / 5);
    const x = 0.6 + col * (cw + gx), y = 1.5 + row * (ch + gy);
    card(s, x, y, cw, ch, { shadow: true });
    txt(s, "Cap. " + num, { x: x + 0.2, y: y + 0.18, w: cw - 0.4, h: 0.35, fontSize: 13, color: C.accent5, bold: true });
    txt(s, h, { x: x + 0.2, y: y + 0.5, w: cw - 0.4, h: 0.75, fontSize: 16, bold: true, color: C.text2, fontFace: THEME.headFontFace });
    chip(s, x + 0.2, y + 1.32, cw - 0.4, STATO[st].label, STATO[st].fill, C.background1, 12);
    txt(s, b, { x: x + 0.2, y: y + 1.8, w: cw - 0.4, h: 0.6, fontSize: 13 });
  });
}
{
  const s = content("Web server – CIS capitoli 1-12", "Moduli e utente dedicato (capitoli 2-3)",
    "Capitolo 2: ogni modulo caricato è codice in più che un attaccante può sfruttare. Il sito non usa autenticazione, quindi sono stati disattivati i moduli di autenticazione inutili (resta solo authz_core, che fornisce Require), mod_status e mod_autoindex. Sono stati aggiunti solo i moduli richiesti da altre raccomandazioni: ssl e la cache delle sessioni per HTTPS, rewrite per il capitolo 5. Capitolo 3: Apache girava come daemon, un utente condiviso con altri servizi; il CIS vuole un utente dedicato, di sistema, senza shell e bloccato. L'utente e la proprietà dei file sono caratteristiche dell'immagine, quindi abbiamo esteso l'immagine ufficiale con un Dockerfile.");
  txt(s, "Moduli disattivati", { x: 0.6, y: 1.45, w: 5.6, h: 0.45, fontSize: 19, bold: true, color: C.text2, fontFace: THEME.headFontFace });
  const mods = [["authn_file · authn_core", "2.1"], ["authz_host · authz_groupfile · authz_user", "2.1"], ["auth_basic", "2.9"], ["status", "2.4"], ["autoindex", "2.5"]];
  mods.forEach(([m, c], i) => {
    const y = 2.0 + i * 0.62;
    circle(s, 0.6, y + 0.04, 0.42, "✕", C.accent4, C.background1, 14);
    txt(s, m, { x: 1.2, y, w: 4.5, h: 0.5, fontSize: 14, fontFace: MONO, valign: "middle" });
    txt(s, c, { x: 5.7, y, w: 0.5, h: 0.5, fontSize: 14, color: C.accent5, valign: "middle", align: "right" });
  });
  stat(s, 0.6, 5.05, 2.6, "22 → 17", "LoadModule attivi");
  txt(s, "Aggiunti solo quelli richiesti: ssl, socache_shmcb, rewrite", { x: 3.3, y: 5.55, w: 2.9, h: 0.9, fontSize: 13, color: C.accent5 });
  term(s, 6.7, 1.5, 6.0, 2.6, [
    [{ text: "# docker/Dockerfile", color: C.accent6 }],
    "FROM httpd:2.4.49",
    [{ text: "# 3.1-3.3: utente di sistema, senza shell", color: C.accent6 }],
    "RUN groupadd -r apache \\",
    " && useradd -r -g apache \\",
    "      -s /usr/sbin/nologin apache",
    [{ text: "# 3.4-3.5: file di proprietà root", color: C.accent6 }],
    "RUN chown -R root:root /usr/local/apache2",
  ], { size: 13 });
  term(s, 6.7, 4.35, 6.0, 1.6, [
    [{ text: "$ ", color: C.accent2 }, { text: "docker top apache-hw3" }],
    [{ text: "root  httpd", color: C.accent2 }, { text: "   processo padre (porte, chiave)", color: C.accent6 }],
    [{ text: "999   httpd", color: C.accent3 }, { text: "   processi figli = utente apache", color: C.accent6 }],
    [{ text: "999   httpd", color: C.accent3 }],
  ], { size: 13 });
}
{
  const s = content("Web server – CIS capitoli 1-12", "Capitolo 5: funzionalità ridotte, prima e dopo",
    "Il capitolo 5 è il più lungo: 18 raccomandazioni, di cui 15 hanno richiesto una modifica. Per ognuna abbiamo fatto una richiesta di prova prima e dopo. Gli script CGI di esempio venivano restituiti come codice sorgente, perché i CGI non sono attivi: ora sono rimossi dall'immagine. PUT e DELETE erano rifiutati solo perché il server non sapeva gestirli; ora li rifiuta una regola esplicita. TRACE e HTTP/1.0 sono disattivati, i file sensibili come .git o i backup sono bloccati, e le richieste fatte con l'indirizzo IP invece del nome vengono rifiutate. Le opzioni delle cartelle sono tutte a None. La 5.15, Listen con indirizzo esplicito, è coperta da Docker, che pubblica le porte solo su 127.0.0.1.");
  const rows = [
    ["5.1-5.2", "opzioni delle cartelle", "Indexes FollowSymLinks", "None"],
    ["5.4", "pagina predefinita", "It works!", "pagina del laboratorio"],
    ["5.5-5.6", "/cgi-bin/printenv, test-cgi", "200 (codice sorgente)", "404", true],
    ["5.7", "PUT, DELETE", "405 (per caso)", "403 (regola)", true],
    ["5.8", "TRACE", "200", "405", true],
    ["5.9", "richiesta HTTP/1.0", "200", "403"],
    ["5.11-5.13", ".git/config, .svn, backup.bak", "serviti", "403", true],
    ["5.14", "https://127.0.0.1:8443/", "200", "403", true],
    ["5.15", "Listen senza indirizzo", "tutte le interfacce", "porte solo su 127.0.0.1"],
  ];
  const data = [[head("CIS"), head("Prova"), head("Prima"), head("Dopo")]];
  rows.forEach(([c, p, a, b, mono]) => data.push([cell(c, { bold: true, color: C.text2 }), cell(p, mono ? { fontFace: MONO, fontSize: 12 } : {}),
    cell(a, { color: C.accent4, bold: true }), cell(b, { color: C.accent3, bold: true })]));
  s.addTable(data, tableOpts(0.6, 1.45, 8.6, [1.2, 3.2, 2.2, 2.0], 0.49));
  card(s, 9.6, 1.45, 3.1, 4.95, { fill: C.background2 });
  txt(s, "Esito del capitolo 5", { x: 9.85, y: 1.65, w: 2.6, h: 0.45, fontSize: 17, bold: true, color: C.text2, fontFace: THEME.headFontFace });
  stat(s, 9.85, 2.05, 2.6, "15", "raccomandazioni modificate");
  stat(s, 9.85, 3.55, 2.6, "2", "già conformi (5.3, 5.10)", C.accent3);
  txt(s, "5.15 coperta dalla configurazione delle porte di Docker", { x: 9.85, y: 5.3, w: 2.6, h: 0.9, fontSize: 13, color: C.accent5 });
}
{
  const s = content("Web server – CIS capitoli 1-12", "Header di sicurezza e informazioni esposte",
    "La risposta del server ora contiene gli header di sicurezza richiesti dal CIS: Content-Security-Policy con frame-ancestors 'self' contro il clickjacking (5.16), Referrer-Policy no-referrer (5.17, valore raccomandato dall'OWASP Secure Headers Project perché il CIS non fissa il valore), Permissions-Policy che nega posizione, fotocamera e microfono (5.18), oltre a HSTS del capitolo 7. L'header Server non rivela più versione e OpenSSL grazie a ServerTokens Prod (8.1). L'ETag contiene solo dimensione e data di modifica, senza inode (8.4, già conforme).");
  term(s, 0.6, 1.5, 7.2, 4.05, [
    [{ text: "$ ", color: C.accent2 }, { text: "curl -sI https://localhost:8443/" }],
    "HTTP/1.1 200 OK",
    [{ text: "Server: Apache", color: C.accent2 }],
    [{ text: "Strict-Transport-Security: max-age=600", color: C.accent3 }],
    [{ text: "Content-Security-Policy:", color: C.accent3 }],
    [{ text: "    frame-ancestors 'self'", color: C.accent3 }],
    [{ text: "Referrer-Policy: no-referrer", color: C.accent3 }],
    [{ text: "Permissions-Policy: geolocation=(),", color: C.accent3 }],
    [{ text: "    camera=(), microphone=()", color: C.accent3 }],
    "ETag: \"b7-66144582b6e14\"",
    "Content-Type: text/html",
  ], { size: 14 });
  const hs = [
    ["8.1", "Server: Apache", "prima: Apache/2.4.49 (Unix) OpenSSL/1.1.1d"],
    ["5.16", "Content-Security-Policy", "solo il sito stesso può incorporarlo: no clickjacking"],
    ["5.17", "Referrer-Policy", "l'indirizzo di provenienza non va ad altri siti"],
    ["5.18", "Permissions-Policy", "negate posizione, fotocamera e microfono"],
  ];
  hs.forEach(([c, h, b], i) => {
    const y = 1.5 + i * 1.25;
    chip(s, 8.2, y, 0.85, c, C.accent1, C.background1, 13);
    txt(s, h, { x: 9.2, y: y - 0.02, w: 3.5, h: 0.4, fontSize: 16, bold: true, color: C.text2 });
    txt(s, b, { x: 9.2, y: y + 0.4, w: 3.5, h: 0.7, fontSize: 13 });
  });
}
{
  const s = content("Web server – CIS capitoli 1-12", "Gli esempi del CIS vanno verificati",
    "Ogni modifica è stata provata prima in un container usa e getta, e tre esempi del CIS, applicati alla lettera, non funzionavano come previsto. Primo: per la 5.7 il CIS propone LimitExcept con Require all denied, ma nella stessa cartella c'è Require all granted e Apache 2.4 combina le regole con un OR: il metodo escluso passava. Lo abbiamo risolto spostando Require all granted dentro un blocco Limit. Secondo: la regola della 5.13 che nega tutti i file bloccava la home page e annullava la regola sui metodi; la risolve un'espressione che ammette anche il nome vuoto e Require method. Terzo: la regola delle estensioni ammesse, applicata dopo il blocco della cartella .git, riapriva i file .txt al suo interno; la risolve una regola di mod_rewrite che agisce prima dei controlli di accesso.");
  const cases = [
    ["5.7", "Metodi HTTP", "<LimitExcept> con Require all denied, sotto Require all granted", "Apache combina le Require con un OR: il metodo escluso passava (200)", "Require all granted dentro <Limit GET POST OPTIONS>"],
    ["5.13", "Estensioni ammesse", "nega tutti i file, poi ammette le estensioni con Require all granted", "home page 403; PUT tornava 405: la 5.7 annullata", "nome vuoto ammesso e Require method GET POST OPTIONS"],
    ["5.11 + 5.13", "Cartella .git", "<DirectoryMatch \"/\\.git\"> più la regola delle estensioni", "/.git/nota.txt → 200: le sezioni Files vengono dopo le Directory", "RewriteRule \"/\\.(git|svn)(/|$)\" - [F]"],
  ];
  const cw = 3.9, gap = 0.2;
  cases.forEach(([c, h, ex, prob, fix], i) => {
    const x = 0.6 + i * (cw + gap);
    card(s, x, 1.5, cw, 5.05, { shadow: true });
    chip(s, x + 0.25, 1.72, 1.6, c, C.accent1, C.background1, 13);
    txt(s, h, { x: x + 0.25, y: 2.2, w: cw - 0.5, h: 0.45, fontSize: 18, bold: true, color: C.text2, fontFace: THEME.headFontFace });
    txt(s, "Esempio CIS", { x: x + 0.25, y: 2.75, w: cw - 0.5, h: 0.3, fontSize: 12, bold: true, color: C.accent5 });
    txt(s, ex, { x: x + 0.25, y: 3.05, w: cw - 0.5, h: 0.8, fontSize: 13 });
    txt(s, "Problema", { x: x + 0.25, y: 3.9, w: cw - 0.5, h: 0.3, fontSize: 12, bold: true, color: C.accent4 });
    txt(s, prob, { x: x + 0.25, y: 4.2, w: cw - 0.5, h: 0.8, fontSize: 13 });
    txt(s, "Soluzione", { x: x + 0.25, y: 5.05, w: cw - 0.5, h: 0.3, fontSize: 12, bold: true, color: C.accent3 });
    txt(s, fix, { x: x + 0.25, y: 5.35, w: cw - 0.5, h: 1.05, fontSize: 13, fontFace: MONO, color: C.text2 });
  });
}
{
  const s = content("Web server – CIS capitoli 1-12", "Log, DoS e limiti (capitoli 6, 9, 10)",
    "Capitolo 6: il log degli accessi ora usa il formato combined, con pagina di provenienza e programma del client; il livello notice core:info registra anche le richieste di file inesistenti, tipiche degli scanner; i log raccolti da Docker non crescono più all'infinito ma ruotano a 10 MB per un massimo di 5 file. Capitolo 9: Timeout ridotto da 60 a 10 secondi; keep-alive e i limiti di mod_reqtimeout contro Slowloris erano già conformi con i valori predefiniti. Capitolo 10: i limiti sulle richieste ora sono espliciti, e il corpo di una richiesta è limitato a 100 KB: un POST da 200 KB, prima accettato, ora riceve 413.");
  const blocks = [
    ["6", "Log", [["LogLevel", "warn", "notice core:info"], ["Formato accessi", "common", "combined"], ["Log di Docker", "illimitati", "10 MB × 5"]]],
    ["9", "Denial of Service", [["Timeout", "60 s", "10 s"], ["KeepAlive, mod_reqtimeout", null, "già conformi (predefiniti)"]]],
    ["10", "Limiti richieste", [["POST da 200 KB", "200", "413"], ["LimitRequest*", "assenti", "espliciti"]]],
  ];
  const cw = 3.9, gap = 0.2;
  blocks.forEach(([num, h, rows], i) => {
    const x = 0.6 + i * (cw + gap);
    card(s, x, 1.5, cw, 5.05, { shadow: true });
    circle(s, x + 0.25, 1.72, 0.65, num, C.accent1, C.background1, 18);
    txt(s, h, { x: x + 1.05, y: 1.72, w: cw - 1.3, h: 0.65, fontSize: 19, bold: true, color: C.text2, fontFace: THEME.headFontFace, valign: "middle" });
    rows.forEach(([lbl, a, b], j) => {
      const y = 2.65 + j * 1.25;
      txt(s, lbl, { x: x + 0.25, y, w: cw - 0.5, h: 0.35, fontSize: 14, bold: true, color: C.accent5 });
      if (a === null) {
        txt(s, b, { x: x + 0.25, y: y + 0.4, w: cw - 0.5, h: 0.5, fontSize: 15, bold: true, color: C.accent3, valign: "middle" });
        return;
      }
      txt(s, a, { x: x + 0.25, y: y + 0.4, w: 1.35, h: 0.5, fontSize: 14, bold: true, color: C.accent4, fontFace: MONO, valign: "middle" });
      arrow(s, x + 1.6, y + 0.65, x + 1.85, y + 0.65);
      txt(s, b, { x: x + 1.9, y: y + 0.4, w: cw - 2.1, h: 0.5, fontSize: 14, bold: true, color: C.accent3, fontFace: MONO, valign: "middle" });
    });
  });
}

// --- riepilogo dell'hardening (chiude la sezione 3) ---
{
  const s = content("Web server – CIS capitoli 1-12", "Cosa non è stato modificato, e perché",
    "Non tutte le raccomandazioni si applicano a un laboratorio in Docker su Windows, e per ognuna non applicata abbiamo scritto il motivo. Il certificato è emesso dalla CA privata dell'HW1: va bene per il laboratorio, in produzione servirebbe una CA pubblica. OCSP stapling richiede un servizio OCSP che la nostra PKI non ha. La 5.15 è coperta dalla pubblicazione delle porte solo su 127.0.0.1. Syslog richiede un server di log che nel laboratorio non c'è. Patch e ModSecurity riguardano la versione vulnerabile e sono trattati nella sezione sulle vulnerabilità. SELinux e AppArmor non sono disponibili in Docker Desktop: l'isolamento è dato dal container. Inoltre 32 raccomandazioni erano già soddisfatte dai valori predefiniti, senza bisogno di modifiche.");
  const rows = [
    ["3.13", "cartelle scrivibili per le applicazioni", "na", "nessuna applicazione con cartelle scrivibili"],
    ["5.15", "Listen con indirizzo IP", "eq", "nel container l'IP cambia; porte pubblicate solo su 127.0.0.1"],
    ["6.2", "errori a syslog", "na", "nessun server syslog nel laboratorio"],
    ["6.5", "patch applicate", "dopo", "versione vulnerabile voluta: aggiornamento nella sezione 4"],
    ["6.6", "ModSecurity", "dopo", "non incluso nell'immagine: valutato nella sezione 4"],
    ["7.2", "certificato fidato", "lab", "CA privata dell'HW1; in produzione una CA pubblica"],
    ["7.10", "OCSP stapling", "na", "nessun servizio OCSP: attivarlo dà solo errori nei log"],
    ["11-12", "SELinux, AppArmor", "na", "assenti in Docker Desktop: seccomp, capabilities ridotte"],
  ];
  const data = [[head("CIS"), head("Raccomandazione"), head("Esito"), head("Motivo")]];
  rows.forEach(([c, r, st, m]) => data.push([cell(c, { bold: true, color: C.text2 }), cell(r),
    cell(STATO[st].label, { bold: true, color: C.background1, fill: { color: STATO[st].fill }, align: "center", fontSize: 12 }), cell(m)]));
  s.addTable(data, tableOpts(0.6, 1.45, 12.1, [0.9, 2.9, 2.3, 6.0], 0.47));
  txt(s, "Già conformi senza modifiche: 32 raccomandazioni (es. capitoli 1 e 4, 7.6, 7.7, 8.2-8.4, 9.2-9.6)", { x: 0.6, y: 6.0, w: 12.1, h: 0.45, fontSize: 15, italic: true, color: C.accent5 });
}
{
  const s = content("Web server – CIS capitoli 1-12", "Riepilogo dell'hardening",
    "In totale abbiamo verificato tutte le 86 raccomandazioni del CIS Apache 2.4 Benchmark: 40 hanno richiesto una modifica, 32 erano già soddisfatte e 14 non sono state applicate, ognuna con una motivazione. Il server ora usa solo TLS 1.2 e 1.3 con forward secrecy, reindirizza tutto su HTTPS, gira con un utente dedicato, carica solo i moduli necessari e non rivela la versione. Ogni modifica è stata verificata con il controllo di Audit indicato dal CIS, con sslscan per i cifrari e con prove dirette tramite curl.");
  stat(s, 0.6, 1.45, 2.8, "86", "raccomandazioni CIS verificate");
  stat(s, 3.65, 1.45, 2.8, "40", "modificate", C.accent1);
  stat(s, 6.7, 1.45, 2.8, "32", "già conformi", C.accent3);
  stat(s, 9.75, 1.45, 2.9, "14", "non applicate, con motivazione", C.accent5);
  const done = ["Solo TLS 1.2 e 1.3, cifrari con forward secrecy", "Tutto su HTTPS, con redirect e HSTS", "Utente dedicato e chiave leggibile solo da root", "Moduli, metodi e contenuti ridotti al necessario", "Versione nascosta, header di sicurezza, log completi"];
  done.forEach((t, i) => {
    const y = 3.5 + i * 0.6;
    circle(s, 0.6, y + 0.04, 0.42, "✓", C.accent3, C.background1, 14);
    txt(s, t, { x: 1.2, y, w: 6.2, h: 0.5, fontSize: 16, valign: "middle" });
  });
  card(s, 7.9, 3.45, 4.8, 3.05, { fill: C.text2 });
  txt(s, "Come è stato verificato", { x: 8.2, y: 3.65, w: 4.2, h: 0.45, fontSize: 19, bold: true, color: C.accent2, fontFace: THEME.headFontFace });
  txt(s, [
    { text: "Controllo di Audit del CIS per ogni raccomandazione", options: { bullet: true, breakLine: true } },
    { text: "sslscan prima e dopo per protocolli e cifrari", options: { bullet: true, breakLine: true } },
    { text: "Prove con curl su metodi, file, redirect e header", options: { bullet: true, breakLine: true } },
    { text: "httpd -t prima di ogni riavvio", options: { bullet: true } },
  ], { x: 8.2, y: 4.2, w: 4.2, h: 2.2, fontSize: 15, color: C.background1, paraSpaceAfter: 6 });
}

// =====================================================================
// SEZIONE 4 – VULNERABILITÀ: le slide vanno inserite qui
// (pres.addSection + section(..., 4, ...) come le sezioni precedenti)
// =====================================================================

// =====================================================================
// CONCLUSIONI
// =====================================================================
pres.addSection({ title: "Conclusioni" });
{
  const s = pres.addSlide({ masterName: "TITOLO", sectionTitle: "Conclusioni" });
  s.addText("Grazie", { placeholder: "title" });
  s.addText("Domande?", { placeholder: "body" });
  txt(s, "Comandi, output completi e analisi: HW3/appunti.md e Relazione Homework 2026", { x: 0.8, y: 6.3, w: 11.7, h: 0.4, fontSize: 16, color: C.accent6 });
  s.addNotes("Chiusura. Tutti i comandi, gli output e le verifiche sono negli appunti dell'HW3 e nella relazione.");
}

(async () => {
  await pres.writeFile({ fileName: OUT });
  await applyTheme(OUT, THEME);
  console.log("Scritto:", OUT);
})();
