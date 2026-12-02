// Genera HW3/Presentazione_HW3_hardening.pptx (installazione, HTTPS, hardening CIS; sezione 3 vulnerabilità da inserire)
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
    "La traccia dell'HW3 ha tre passi. Primo: generare i certificati per HTTPS; li abbiamo creati nell'HW1 con OpenSSL e qui li riusiamo. Secondo: configurare Apache in modo sicuro; per farlo abbiamo seguito il CIS Apache HTTP Server 2.4 Benchmark, che comprende anche la configurazione SSL/TLS nel capitolo 7. Terzo: analizzare le vulnerabilità note della versione installata, cercandole nei cataloghi pubblici.");
  const items = [
    ["1", "Generare i certificati per HTTPS", "Catena Root → Intermedia → server, creata nell'HW1 e riusata qui", C.accent1, "OpenSSL · PKI dell'HW1"],
    ["2", "Configurare Apache in sicurezza", "Seguendo il CIS Benchmark, che comprende anche la configurazione SSL/TLS (capitolo 7)", C.accent3, "CIS Benchmark v2.4.0"],
    ["3", "Analizzare le vulnerabilità", "Vulnerabilità note della versione installata, cercate nei cataloghi pubblici", C.accent4, "CVE · CWE · NVD · KEV"],
  ];
  const gap = 0.45, cw = (12.1 - 2 * gap) / 3, y = 1.5, band = 1.75;
  items.forEach(([num, h, body, col, tool], i) => {
    const x = 0.6 + i * (cw + gap);
    card(s, x, y, cw, 4.0, { shadow: true, fill: C.background2 });
    // fascia colorata in alto (angoli inferiori squadrati)
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w: cw, h: band, rectRadius: 0.12, fill: { color: col }, line: { color: col }, objectName: id("fascia") });
    s.addShape(pres.shapes.RECTANGLE, { x, y: y + band - 0.2, w: cw, h: 0.2, fill: { color: col }, line: { color: col }, objectName: id("fascia") });
    circle(s, x + 0.3, y + 0.25, 0.62, num, C.background1, col, 22);
    txt(s, h, { x: x + 0.3, y: y + 0.95, w: cw - 0.6, h: 0.75, fontSize: 19, bold: true, color: C.background1, fontFace: THEME.headFontFace, valign: "middle" });
    txt(s, body, { x: x + 0.3, y: y + band + 0.25, w: cw - 0.6, h: 1.4, fontSize: 17, color: C.text1 });
    chip(s, x + 0.3, y + 3.45, cw - 0.6, tool, col, C.background1, 13);
    if (i < items.length - 1) arrow(s, x + cw + 0.07, y + band / 2, x + cw + gap - 0.07, y + band / 2, C.accent2);
  });
  txt(s, "Dall'HW1 alla configurazione sicura, fino all'analisi delle vulnerabilità della versione installata", { x: 0.6, y: 5.85, w: 12.1, h: 0.45, fontSize: 16, italic: true, color: C.accent5, align: "center" });
}
{
  const s = content("Introduzione", "Ambiente e struttura del progetto",
    "Tutto gira su un PC Windows 11 con Docker Desktop. Apache è nell'immagine Docker ufficiale httpd:2.4.49, del settembre 2021. Abbiamo usato Docker per due motivi: l'immagine ufficiale installa esattamente la versione 2.4.49, che è quella da analizzare per le vulnerabilità, e fornisce un sistema Linux, che è il sistema per cui è scritto il CIS Benchmark. Le porte sono pubblicate solo sull'indirizzo locale 127.0.0.1: HTTP sulla 8080 e HTTPS sulla 8443. A destra la cartella del progetto: compose.yaml avvia il container, il Dockerfile estende l'immagine ufficiale con l'utente dedicato. La configurazione di Apache sta in conf/ e il sito in htdocs/, entrambi montati nel container in sola lettura; conf/original/ è la copia di fabbrica usata per i confronti. La chiave privata viene copiata in un volume Docker leggibile solo da root. La Root CA in client/ serve solo nei comandi di test, scansioni/ contiene i risultati di sslscan.");
  txt(s, "Ambiente", { x: 0.6, y: 1.4, w: 6.1, h: 0.45, fontSize: 20, bold: true, color: C.accent1, fontFace: THEME.headFontFace });
  const rows = [
    ["Sistema", "Windows 11 · Git Bash"],
    ["Container", "Docker Desktop 28.5.1 · Docker Compose"],
    ["Versione", "httpd:2.4.49 (Debian 10, OpenSSL 1.1.1d)"],
    ["Indirizzi", "http://localhost:8080 · https://localhost:8443"],
    ["Esposizione", "porte pubblicate solo su 127.0.0.1"],
  ];
  s.addTable(rows.map(([a, b], i) => [
    cell(a, { bold: true, color: C.background1, fill: { color: C.accent1 }, fontSize: 15 }),
    cell(b, { fontSize: 15, bold: i === 2, color: i === 2 ? C.accent4 : C.text1, fill: { color: i % 2 ? C.background1 : C.background2 } })]),
    tableOpts(0.6, 1.95, 6.1, [1.6, 4.5], 0.52));
  txt(s, "Perché Apache in Docker", { x: 0.6, y: 4.8, w: 6.1, h: 0.45, fontSize: 20, bold: true, color: C.accent1, fontFace: THEME.headFontFace });
  const why = [
    ["Versione esatta", "l'immagine ufficiale installa proprio la 2.4.49, quella da analizzare", C.accent4],
    ["Sistema Linux", "il CIS Benchmark è scritto per Apache su Linux", C.accent3],
  ];
  why.forEach(([h, b, col], i) => {
    const yy = 5.35 + i * 0.72;
    card(s, 0.6, yy, 6.1, 0.62, { fill: C.background2 });
    s.addShape(pres.shapes.RECTANGLE, { x: 0.6, y: yy, w: 0.1, h: 0.62, fill: { color: col }, line: { color: col }, objectName: id("barra") });
    txt(s, h, { x: 0.85, y: yy, w: 1.75, h: 0.62, fontSize: 15, bold: true, color: col, valign: "middle" });
    txt(s, b, { x: 2.6, y: yy, w: 4.0, h: 0.62, fontSize: 14, valign: "middle" });
  });
  txt(s, "Struttura della cartella HW3", { x: 7.1, y: 1.4, w: 5.6, h: 0.45, fontSize: 20, bold: true, color: C.accent1, fontFace: THEME.headFontFace });
  const D = C.accent3, F = C.background1, K = C.accent6, A = C.accent2;
  term(s, 7.1, 1.95, 5.6, 4.75, [
    [{ text: "HW3/", color: A, bold: true }],
    [{ text: "├─ " }, { text: "compose.yaml        ", color: F }, { text: "avvio del container", color: K }],
    [{ text: "├─ " }, { text: "docker/", color: D, bold: true }, { text: "Dockerfile   ", color: F }, { text: "immagine estesa", color: K }],
    [{ text: "├─ " }, { text: "conf/               ", color: D, bold: true }, { text: "sola lettura", color: A }],
    [{ text: "│  ├─ httpd.conf" }],
    [{ text: "│  ├─ " }, { text: "extra/", color: D, bold: true }, { text: "httpd-ssl.conf" }],
    [{ text: "│  ├─ " }, { text: "certs/", color: D, bold: true }, { text: "server_chain.crt" }],
    [{ text: "│  └─ " }, { text: "original/        ", color: D, bold: true }, { text: "copia di fabbrica", color: K }],
    [{ text: "├─ " }, { text: "htdocs/             ", color: D, bold: true }, { text: "sola lettura", color: A }],
    [{ text: "├─ " }, { text: "secrets/", color: D, bold: true }, { text: "server.key  " }, { text: "→ volume 0400 root", color: A }],
    [{ text: "├─ " }, { text: "client/", color: D, bold: true }, { text: "root_ca.crt  " }, { text: "solo per i test", color: K }],
    [{ text: "├─ " }, { text: "scansioni/          ", color: D, bold: true }, { text: "sslscan prima/dopo", color: K }],
    [{ text: "└─ " }, { text: "appunti.md          " }, { text: "comandi e output", color: K }],
  ], { size: 14, valign: "middle" });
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
  ];
  refs.forEach(([h, b], i) => {
    const y = 3.3 + i * 1.45;
    card(s, 0.6, y, 6.2, 1.2);
    txt(s, h, { x: 0.9, y: y + 0.1, w: 1.4, h: 1.0, fontSize: 17, bold: true, color: C.accent1, valign: "middle" });
    txt(s, b, { x: 2.3, y: y + 0.1, w: 4.3, h: 1.0, fontSize: 15, valign: "middle" });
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
// 1. INSTALLAZIONE E CERTIFICATI HTTPS
// =====================================================================
const SEC1 = "Installazione e HTTPS";
pres.addSection({ title: SEC1 });
section(SEC1, 1, "Installazione e HTTPS", "Apache 2.4.49 di fabbrica e certificati dell'HW1",
  "Primo passo: Apache così come esce dall'immagine ufficiale, poi l'attivazione di HTTPS con la catena di certificati costruita nell'HW1.");
{
  const s = content(SEC1, "Situazione di partenza",
    "Il server di fabbrica funziona, ma ha tutti i difetti tipici di una configurazione predefinita: serve il sito solo in HTTP, cioè in chiaro; l'header Server rivela la versione esatta; mostra la pagina di esempio 'It works!'; carica 22 moduli, molti dei quali inutili. La copia di fabbrica della configurazione è stata salvata in conf/original per poter confrontare ogni modifica.");
  stat(s, 0.6, 1.4, 2.8, "2.4.49", "Apache, settembre 2021");
  stat(s, 3.65, 1.4, 2.8, "HTTP", "solo in chiaro, nessun HTTPS", C.accent4);
  stat(s, 6.7, 1.4, 2.8, "22", "moduli caricati");
  stat(s, 9.75, 1.4, 2.9, "Server:", "versione esposta in ogni risposta", C.accent4);
  term(s, 0.6, 3.5, 7.2, 2.55, [
    [{ text: "$ ", color: C.accent2 }, { text: "curl -i http://localhost:8080/" }],
    "HTTP/1.1 200 OK",
    [{ text: "Server: Apache/2.4.49 (Unix)", color: C.accent2 }],
    "ETag: \"2d-432a5e4a73a80\"",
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
  const s = content(SEC1, "HTTPS con la catena dell'HW1",
    "HTTPS usa la catena costruita nell'HW1: Root CA, CA intermedia e certificato del server per localhost, con SAN localhost e 127.0.0.1. In httpd.conf abbiamo tolto il cancelletto davanti a tre righe: il modulo socache_shmcb, cioè la cache in memoria condivisa delle sessioni TLS, che permette a un client che si ricollega di riprendere la sessione senza rifare tutto l'handshake; mod_ssl, il modulo che implementa TLS; e l'Include del file httpd-ssl.conf, che contiene il sito HTTPS. httpd-ssl.conf contiene già un virtual host HTTPS pronto, ma punta a nomi e file di esempio: abbiamo cambiato tre righe. Alla riga 125 il nome del sito diventa localhost, lo stesso nome scritto nel certificato. Alla riga 144 SSLCertificateFile punta al nostro certificato del server, nel file che contiene anche la CA intermedia, cioè la catena. Alla riga 154 SSLCertificateKeyFile punta alla chiave privata; la chiave verrà poi spostata in un volume Docker per il CIS 7.3. compose.yaml pubblica la porta 443 del container sulla 8443 del PC, solo su 127.0.0.1. La verifica con openssl s_client mostra TLS 1.3, scambio di chiavi X25519 e catena verificata. La Root CA non è stata installata nel trust store di Windows: la sua chiave privata non è protetta come quella di una vera CA, quindi chi la ottiene potrebbe emettere certificati falsi che il PC accetterebbe. La fiducia è limitata ai comandi di test con -CAfile e --cacert.");
  const K = C.accent6, V = C.accent3;
  term(s, 0.6, 1.5, 7.8, 5.15, [
    [{ text: "# httpd.conf: tolto il # davanti a queste tre righe", color: K }],
    [{ text: "# cache delle sessioni TLS in memoria condivisa", color: K }],
    [{ text: "LoadModule socache_shmcb_module modules/mod_socache_shmcb.so", color: V }],
    [{ text: "# mod_ssl: il modulo che implementa SSL/TLS", color: K }],
    [{ text: "LoadModule ssl_module modules/mod_ssl.so", color: V }],
    [{ text: "# legge la configurazione del sito HTTPS", color: K }],
    [{ text: "Include conf/extra/httpd-ssl.conf", color: V }],
    "",
    [{ text: "# httpd-ssl.conf, <VirtualHost _default_:443>: 3 righe modificate", color: K }],
    [{ text: "# (in rosso il valore di fabbrica, in verde quello nuovo)", color: K }],
    [{ text: "# riga 125: nome del sito = nome nel certificato", color: K }],
    [{ text: "- ServerName www.example.com:443", color: C.accent4 }],
    [{ text: "+ ServerName localhost:443", color: V }],
    [{ text: "# riga 144: certificato del server + CA intermedia (la catena)", color: K }],
    [{ text: "- SSLCertificateFile \"/usr/local/apache2/conf/server.crt\"", color: C.accent4 }],
    [{ text: "+ SSLCertificateFile \"/usr/local/apache2/conf/certs/server_chain.crt\"", color: V }],
    [{ text: "# riga 154: chiave privata del server (poi spostata: CIS 7.3)", color: K }],
    [{ text: "- SSLCertificateKeyFile \"/usr/local/apache2/conf/server.key\"", color: C.accent4 }],
    [{ text: "+ SSLCertificateKeyFile \"/usr/local/apache2/conf/certs/server.key\"", color: V }],
    "",
    [{ text: "# compose.yaml: porta 443 del container → 8443 del PC", color: K }],
    "ports:",
    "  - \"127.0.0.1:8443:443\"",
  ], { size: 10.5 });
  const chain = [["Root CA", C.text2], ["CA Intermedia", C.accent5], ["Server · CN=localhost", C.accent1]];
  chain.forEach(([lbl, col], i) => {
    const y = 1.5 + i * 0.55;
    card(s, 8.75, y, 3.95, 0.42, { fill: col });
    txt(s, lbl, { x: 8.75, y, w: 3.95, h: 0.42, fontSize: 14, bold: true, color: C.background1, align: "center", valign: "middle" });
    if (i < 2) arrow(s, 10.72, y + 0.43, 10.72, y + 0.54);
  });
  txt(s, "SAN: localhost, 127.0.0.1", { x: 8.75, y: 3.04, w: 3.95, h: 0.28, fontSize: 12, color: C.accent5, align: "center" });
  term(s, 8.75, 3.4, 3.95, 2.3, [
    [{ text: "$ ", color: C.accent2 }, { text: "openssl s_client \\" }],
    "    -connect localhost:8443 \\",
    "    -servername localhost \\",
    "    -CAfile client/root_ca.crt \\",
    "    -brief </dev/null",
    "Protocol version: TLSv1.3",
    "Ciphersuite: TLS_AES_256_GCM_SHA384",
    "Peer Temp Key: X25519, 253 bits",
    [{ text: "Verification: OK", color: C.accent3, bold: true }],
  ], { size: 10.5 });
  card(s, 8.75, 5.85, 3.95, 0.8, { fill: C.background2 });
  txt(s, [{ text: "Root CA non installata in Windows: ", options: { bold: true, color: C.accent4 } }, { text: "fiducia solo nei test (-CAfile, --cacert)" }],
    { x: 8.95, y: 5.9, w: 3.6, h: 0.7, fontSize: 12, valign: "middle" });
}

// =====================================================================
// 2. CONFIGURAZIONE SICURA (CIS BENCHMARK), capitolo per capitolo
// =====================================================================
const SEC2 = "Configurazione sicura (CIS)";
const CAPSEC = {
  "1": "Cap. 1 – Pianificazione", "2": "Cap. 2 – Moduli", "3": "Cap. 3 – Utenti e permessi", "4": "Cap. 4 – Controllo accessi",
  "5": "Cap. 5 – Funzionalità", "6": "Cap. 6 – Log", "7": "Cap. 7 – SSL/TLS", "8": "Cap. 8 – Informazioni esposte",
  "9": "Cap. 9 – Denial of Service", "10": "Cap. 10 – Limiti richieste", "11-12": "Cap. 11-12 – SELinux e AppArmor",
};
const SECRIEP = "Riepilogo hardening";

// etichetta del capitolo in alto a destra
// descrizione generale di cosa chiede il CIS, mostrata sotto il titolo delle slide di approfondimento
// (parafrasi del CIS Apache HTTP Server 2.4 Benchmark v2.4.0)
const CISDESC = {
  "Moduli di autenticazione non usati (2.1)":
    "In Apache 2.4 i moduli authn_* gestiscono l'autenticazione (chi è l'utente) e i moduli authz_* l'autorizzazione (cosa può fare): il CIS 2.1 chiede di abilitare solo quelli che il sito usa davvero.",
  "Status, autoindex e login Basic (2.4, 2.5, 2.9)":
    "Il CIS chiede di disattivare mod_status, che pubblica statistiche in tempo reale sul server (2.4), mod_autoindex, che elenca i file delle cartelle senza index.html (2.5), e i moduli di login HTTP Basic e Digest (2.9).",
  "Utente dedicato per Apache (3.1-3.3)":
    "Il CIS chiede che i processi di Apache usino un utente e un gruppo dedicati, non root né utenti condivisi come daemon (3.1), con una shell non valida (3.2) e con l'account bloccato, senza una password utilizzabile (3.3).",
  "File di Apache di proprietà di root (3.4-3.5)":
    "Il CIS chiede che tutte le cartelle e i file del software Apache abbiano root come proprietario (3.4) e come gruppo (3.5); per il gruppo l'unica eccezione ammessa è la document root.",
  "Opzioni e contenuti predefiniti (5.1-5.2, 5.4-5.6)":
    "Il CIS chiede Options None sulla radice del file system (5.1) e sulla cartella del sito (5.2), e di rimuovere i contenuti di esempio: pagina di benvenuto e manuale (5.4), script CGI printenv (5.5) e test-cgi (5.6).",
  "Metodi HTTP limitati (5.7)":
    "Il CIS 5.7 chiede di accettare solo i metodi HTTP GET, HEAD, POST e OPTIONS e di rifiutare tutti gli altri, per esempio PUT e DELETE, con la direttiva <LimitExcept>.",
  "TRACE e versioni vecchie di HTTP (5.8-5.9)":
    "Il CIS chiede di disattivare il metodo TRACE con TraceEnable off (5.8) e di rifiutare con mod_rewrite le richieste che non usano HTTP/1.1, come HTTP/1.0 e precedenti (5.9).",
  "File sensibili: .git, .svn ed estensioni (5.11-5.13)":
    "Il CIS chiede di negare l'accesso a file e cartelle .git (5.11) e .svn (5.12), e di permettere solo le estensioni di file che fanno parte del sito, negando tutte le altre (5.13).",
  "Richieste per indirizzo IP rifiutate (5.14-5.15)":
    "Il CIS chiede di rifiutare le richieste che usano l'indirizzo IP del server invece del nome del sito (5.14) e di indicare nella direttiva Listen un indirizzo IP preciso, mai solo la porta o 0.0.0.0 (5.15).",
  "Header di sicurezza (5.16-5.18)":
    "Il CIS chiede tre header di risposta: uno che vieti ad altri siti di incorporare le pagine in un frame (5.16), Referrer-Policy (5.17) e Permissions-Policy, che limita funzioni del browser come posizione e fotocamera (5.18).",
  "Log di Apache: livello e formato (6.1, 6.3)":
    "Il CIS chiede un log degli errori con livello notice per i moduli e info per il core, così da registrare anche i file non trovati (6.1), e un log degli accessi completo, con Referer e User-Agent (6.3).",
  "Rotazione dei log (6.4)":
    "Il CIS 6.4 chiede spazio su disco sufficiente per i log e una rotazione che li conservi per almeno 13 settimane (3 mesi), se non si usa un server di log centrale.",
  "Protocolli e cifrari (7.4, 7.5, 7.8, 7.12)":
    "Il CIS chiede di accettare solo TLS 1.2 e 1.3 (7.4), di escludere i cifrari deboli e far scegliere il cifrario al server (7.5), di escludere 3DES e IDEA (7.8) e di ammettere solo cifrari con forward secrecy, ECDHE o DHE (7.12).",
  "HTTPS ovunque: redirect e HSTS (7.9, 7.11)":
    "Il CIS chiede di servire tutto il sito in HTTPS, con un redirect da HTTP a HTTPS (7.9), e di inviare l'header Strict-Transport-Security (HSTS), che dice al browser di usare solo HTTPS (7.11).",
  "Chiave privata: dal bind mount al volume (7.3)":
    "Il CIS 7.3 chiede di proteggere la chiave privata del server: in un file separato dal certificato, con proprietario root:root e permessi 0400, cioè leggibile solo da root.",
  "Versione del server nascosta (8.1)":
    "Il CIS 8.1 chiede di impostare ServerTokens a Prod: l'header Server deve dire solo \"Apache\", senza versione né moduli installati.",
  "Timeout ridotto (9.1)":
    "Il CIS 9.1 chiede di impostare la direttiva Timeout, cioè il tempo massimo per cui Apache attende un client, a 10 secondi o meno.",
  "Limiti sulle richieste (10.1-10.4)":
    "Il CIS chiede di limitare le richieste: prima riga fino a 8190 byte (10.1), al massimo 100 header (10.2), ogni header fino a 8190 byte (10.3) e corpo fino a 102400 byte, cioè 100 KB (10.4). Nessun limite può valere 0.",
};
// sposta in basso il contenuto di una slide per lasciare spazio alla descrizione del CIS:
// tutto ciò che parte da y >= 1.45 viene rimappato da [1.5, 6.65] a [1.85, 6.65]
const Y0 = 1.5, Y1 = 1.85, YB = 6.65, KY = (YB - Y1) / (YB - Y0);
function abbassa(s) {
  const mappa = (o) => {
    if (!o || typeof o.y !== "number" || o.y < 1.45) return o;
    const r = { ...o, y: Y1 + (o.y - Y0) * KY };
    if (typeof o.h === "number") r.h = o.h * KY;
    if (o.rowH) r.rowH = Array.isArray(o.rowH) ? o.rowH.map((v) => v * KY) : o.rowH * KY;
    return r;
  };
  for (const m of ["addText", "addShape", "addTable"]) { const f = s[m].bind(s); s[m] = (a, o) => f(a, mappa(o)); }
  const fi = s.addImage.bind(s); s.addImage = (o) => fi(mappa(o));
}
function capSlide(cap, title, notes) {
  const desc = CISDESC[title];
  const s = content(CAPSEC[cap], title, desc ? "Cosa chiede il CIS. " + desc + " " + notes : notes);
  chip(s, 10.6, 0.14, 2.1, (cap.includes("-") ? "Capitoli " : "Capitolo ") + cap, C.accent2, C.text2, 13);
  if (desc) {
    // casella sotto il titolo: cosa chiede il CIS per i punti della slide
    s.addShape(pres.shapes.RECTANGLE, { x: 0.6, y: 1.24, w: 0.07, h: 0.48, fill: { color: C.accent1 }, line: { color: C.accent1 }, objectName: id("barra") });
    txt(s, desc, { x: 0.82, y: 1.2, w: 11.88, h: 0.56, fontSize: 13, color: C.text1, valign: "middle" });
    abbassa(s);
  }
  return s;
}
// riquadro "Perché" con barra colorata
function perche(s, x, y, w, h, text, title = "Perché", fs = 14) {
  card(s, x, y, w, h, { fill: C.background2 });
  s.addShape(pres.shapes.RECTANGLE, { x, y, w: 0.09, h, fill: { color: C.accent2 }, line: { color: C.accent2 }, objectName: id("barra") });
  txt(s, title, { x: x + 0.3, y: y + 0.12, w: w - 0.45, h: 0.38, fontSize: 15, bold: true, color: C.text2 });
  txt(s, text, { x: x + 0.3, y: y + 0.52, w: w - 0.45, h: h - 0.62, fontSize: fs });
}
// righe prima → dopo
function confronto(s, x, y, w, rows, o = {}) {
  const lw = o.lw || 2.6, bw = (w - lw - 0.6) / 2, rh = o.rh || 0.75, gap = o.gap || 0.2, fs = o.fs || 15;
  txt(s, "Prima", { x: x + lw, y: y - 0.38, w: bw, h: 0.3, fontSize: 12, bold: true, color: C.accent4, align: "center" });
  txt(s, "Dopo", { x: x + lw + bw + 0.6, y: y - 0.38, w: bw, h: 0.3, fontSize: 12, bold: true, color: C.accent3, align: "center" });
  rows.forEach(([lbl, a, b], i) => {
    const yy = y + i * (rh + gap);
    txt(s, lbl, { x, y: yy, w: lw - 0.15, h: rh, fontSize: fs - 1, bold: true, color: C.text2, valign: "middle" });
    card(s, x + lw, yy, bw, rh, { fill: C.background2 });
    txt(s, a, { x: x + lw + 0.08, y: yy, w: bw - 0.16, h: rh, fontSize: fs, bold: true, color: C.accent4, align: "center", valign: "middle", fontFace: o.mono ? MONO : undefined });
    arrow(s, x + lw + bw + 0.08, yy + rh / 2, x + lw + bw + 0.52, yy + rh / 2);
    card(s, x + lw + bw + 0.6, yy, bw, rh, { fill: C.accent3 });
    txt(s, b, { x: x + lw + bw + 0.68, y: yy, w: bw - 0.16, h: rh, fontSize: fs, bold: true, color: C.background1, align: "center", valign: "middle", fontFace: o.mono ? MONO : undefined });
  });
}
// slide di apertura del capitolo: cosa era già a posto e cosa è stato modificato
// items: [codice, raccomandazione, stato, nota]
function riepilogoCap(cap, title, intro, notes, items) {
  const s = content(CAPSEC[cap], title, notes);
  txt(s, intro, { x: 0.6, y: 1.25, w: 12.1, h: 0.6, fontSize: 15, color: C.accent5, italic: true, valign: "middle" });
  const mods = items.filter((it) => it[2] === "mod"), altri = items.filter((it) => it[2] !== "mod");
  const nOk = altri.filter((it) => it[2] === "ok").length, nNa = altri.length - nOk;
  const leg = [
    [mods.length, mods.length === 1 ? "modificata" : "modificate", C.accent1],
    [nOk, nOk === 1 ? "già conforme" : "già conformi", C.accent3],
    [nNa, nNa === 1 ? "non applicata" : "non applicate", C.accent5],
  ].filter((l) => l[0]);
  leg.forEach(([n, lbl, col], i) => chip(s, 0.6 + i * 2.45, 1.95, 2.3, `${n} ${lbl}`, col, C.background1, 13));
  const top = 2.55, bottom = 6.75;
  const colonna = (lista, x, w, titolo, col) => {
    s.addShape(pres.shapes.RECTANGLE, { x, y: top, w, h: 0.42, fill: { color: col }, line: { color: col }, objectName: id("intestazione") });
    txt(s, titolo, { x: x + 0.15, y: top, w: w - 0.3, h: 0.42, fontSize: 15, bold: true, color: C.background1, valign: "middle" });
    const n = lista.length, fs = n <= 5 ? 14 : n <= 9 ? 12.5 : 11;
    const rowH = Math.min(0.62, (bottom - top - 0.5) / n);
    const rows = lista.map(([code, rec, st, note]) => [
      cell(code, { bold: true, color: C.background1, fill: { color: STATO[st].fill }, align: "center", fontSize: fs }),
      cell([{ text: rec, options: { bold: true, color: C.text2 } }, { text: note ? "  " + note : "", options: { color: C.accent5 } }], { fontSize: fs }),
    ]);
    s.addTable(rows, tableOpts(x, top + 0.5, w, [0.85, w - 0.85], rowH));
  };
  const titAltri = nNa ? (nOk ? "Già conformi o non applicate: nessuna modifica" : "Non applicate: nessuna modifica") : "Già conformi: nessuna modifica";
  if (mods.length && altri.length) {
    colonna(altri, 0.6, 5.2, titAltri, nOk ? C.accent3 : C.accent5);
    colonna(mods, 6.1, 6.6, "Non conformi: modificate", C.accent1);
  } else if (mods.length) colonna(mods, 0.6, 12.1, "Non conformi: modificate", C.accent1);
  else colonna(altri, 0.6, 12.1, titAltri, nOk ? C.accent3 : C.accent5);
  return s;
}

pres.addSection({ title: SEC2 });
section(SEC2, 2, "Configurazione sicura", "CIS Apache HTTP Server 2.4 Benchmark: i 12 capitoli nell'ordine del benchmark",
  "Secondo passo: configurare Apache in modo sicuro seguendo il CIS Benchmark, capitolo per capitolo e nell'ordine del benchmark. Per ogni capitolo una prima slide riassume cosa era già a posto e cosa no; le slide successive approfondiscono le modifiche.");
{
  const s = content(SEC2, "I 12 capitoli del CIS Benchmark",
    "Questa è la mappa del lavoro: per ogni capitolo quante raccomandazioni sono state modificate, quante erano già conformi e quante non sono state applicate, ognuna con un motivo. In totale 86 raccomandazioni: 40 modificate, 32 già conformi, 14 non applicate. Il capitolo 7, SSL/TLS, è stato il primo affrontato, ma qui lo presentiamo nell'ordine del benchmark.");
  const caps = [
    ["1", "Pianificazione e installazione", 0, 3, 0], ["2", "Moduli", 4, 5, 0], ["3", "Utenti e permessi", 5, 7, 1],
    ["4", "Controllo degli accessi", 0, 4, 0], ["5", "Funzionalità e contenuti", 15, 2, 1], ["6", "Log e manutenzione", 3, 0, 3],
    ["7", "SSL/TLS", 7, 3, 2], ["8", "Fuga di informazioni", 1, 3, 0], ["9", "Denial of Service", 1, 5, 0],
    ["10", "Limiti sulle richieste", 4, 0, 0], ["11-12", "SELinux e AppArmor", 0, 0, 7],
  ];
  const cw = 1.89, ch = 2.3, gx = 0.152, gy = 0.15;
  const cols3 = [C.accent1, C.accent3, C.accent5];
  const box = (x, y, vals, light) => {
    let bx = x;
    vals.forEach((v, k) => {
      if (!v) return;
      s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: bx, y, w: 0.5, h: 0.5, rectRadius: 0.08, fill: { color: cols3[k] }, line: { color: light ? C.background1 : cols3[k] }, objectName: id("conteggio") });
      txt(s, String(v), { x: bx, y, w: 0.5, h: 0.5, fontSize: 15, bold: true, color: C.background1, align: "center", valign: "middle" });
      bx += 0.56;
    });
  };
  caps.forEach(([num, h, m, ok, na], i) => {
    const col = i % 6, row = Math.floor(i / 6);
    const x = 0.6 + col * (cw + gx), y = 1.45 + row * (ch + gy);
    card(s, x, y, cw, ch, { shadow: true });
    txt(s, "Cap. " + num, { x: x + 0.15, y: y + 0.15, w: cw - 0.3, h: 0.32, fontSize: 13, bold: true, color: C.accent2 });
    txt(s, h, { x: x + 0.15, y: y + 0.5, w: cw - 0.3, h: 0.95, fontSize: 15, bold: true, color: C.text2, fontFace: THEME.headFontFace });
    box(x + 0.15, y + 1.6, [m, ok, na]);
  });
  const x = 0.6 + 5 * (cw + gx), y = 1.45 + ch + gy;
  card(s, x, y, cw, ch, { shadow: true, fill: C.text2 });
  txt(s, "Totale", { x: x + 0.15, y: y + 0.15, w: cw - 0.3, h: 0.32, fontSize: 13, bold: true, color: C.accent2 });
  txt(s, "86", { x: x + 0.15, y: y + 0.45, w: cw - 0.3, h: 0.7, fontSize: 36, bold: true, color: C.background1, fontFace: THEME.headFontFace });
  txt(s, "raccomandazioni", { x: x + 0.15, y: y + 1.12, w: cw - 0.3, h: 0.35, fontSize: 13, color: C.accent6 });
  box(x + 0.15, y + 1.6, [40, 32, 14], true);
  [["Modificate", C.accent1], ["Già conformi", C.accent3], ["Non applicate (con motivo)", C.accent5]].forEach(([l, c], i) =>
    chip(s, 0.6 + i * 3.0, 6.42, i === 2 ? 3.0 : 2.8, l, c, C.background1, 13));
}

// ---------------- Capitolo 1 ----------------
pres.addSection({ title: CAPSEC["1"] });
{
  const s = riepilogoCap("1", "Capitolo 1 – Pianificazione e installazione",
    "Prima di installare si decide a cosa serve il server, dove si trova, quale versione si usa e da dove la si installa.",
    "Il capitolo 1 è organizzativo e non chiede modifiche alla configurazione: era già soddisfatto dalle scelte fatte prima di installare. Cosa serve: un sito statico di prova, senza applicazioni e senza login, quindi senza dati da proteggere oltre al traffico. Dove: in un container Docker, con le porte pubblicate solo sull'indirizzo locale 127.0.0.1, quindi raggiungibile solo dal PC. Quale versione: Apache 2.4.49, scelta volutamente vecchia per poterne analizzare le vulnerabilità nel terzo passo. Come si configura: configurazione e sito restano sul PC e sono montati nel container in sola lettura, con una copia della configurazione di fabbrica per confrontare ogni modifica. Il container esegue solo Apache, e Apache viene dall'immagine Docker ufficiale httpd, cioè da binari ufficiali.",
    [
      ["1.1", "Pianificazione prima dell'installazione", "ok", "le quattro scelte qui sotto, fatte prima di installare"],
      ["1.2", "Server dedicato, senza altri servizi", "ok", "il container esegue solo Apache, nessun altro servizio"],
      ["1.3", "Installazione da binari ufficiali", "ok", "immagine Docker ufficiale httpd:2.4.49"],
    ]);
  const scelte = [
    ["Cosa serve", "un sito statico di prova: nessuna applicazione, nessun login", C.accent1],
    ["Dove", "in un container Docker, raggiungibile solo dal PC (porte su 127.0.0.1)", C.accent3],
    ["Quale versione", "Apache 2.4.49, vecchia di proposito per analizzarne le vulnerabilità", C.accent4],
    ["Come si configura", "conf/ e htdocs/ sul PC, in sola lettura nel container; copia di fabbrica per i confronti", C.accent2],
  ];
  const gap = 0.2, cw = (12.1 - 3 * gap) / 4, y = 5.05;
  scelte.forEach(([h, b, col], i) => {
    const x = 0.6 + i * (cw + gap);
    card(s, x, y, cw, 1.6, { fill: C.background2 });
    s.addShape(pres.shapes.RECTANGLE, { x, y, w: cw, h: 0.08, fill: { color: col }, line: { color: col }, objectName: id("barra") });
    txt(s, h, { x: x + 0.2, y: y + 0.18, w: cw - 0.4, h: 0.35, fontSize: 15, bold: true, color: col });
    txt(s, b, { x: x + 0.2, y: y + 0.55, w: cw - 0.4, h: 0.98, fontSize: 12.5 });
  });
}

// ---------------- Capitolo 2 ----------------
pres.addSection({ title: CAPSEC["2"] });
riepilogoCap("2", "Capitolo 2 – Ridurre i moduli",
  "Ogni modulo caricato è codice in più che un attaccante può sfruttare: si tengono solo quelli necessari.",
  "Capitolo 2. Cinque raccomandazioni erano già soddisfatte: il modulo dei log è attivo e WebDAV, proxy, userdir e info non erano caricati. Quattro no: erano caricati i moduli di autenticazione, che il sito non usa, mod_status, mod_autoindex e l'autenticazione Basic. Verifica del CIS: httpd -M filtrato sui nomi dei moduli.",
  [
    ["2.2", "Modulo dei log attivo", "ok", "log_config caricato"],
    ["2.3", "WebDAV disabilitato", "ok", "non caricato"],
    ["2.6", "Moduli proxy disabilitati", "ok", "non caricati"],
    ["2.7", "mod_userdir disabilitato", "ok", "non caricato"],
    ["2.8", "mod_info disabilitato", "ok", "non caricato"],
    ["2.1", "Solo l'autenticazione necessaria", "mod", "5 moduli authn/authz non usati, disattivati"],
    ["2.4", "mod_status disabilitato", "mod", "era caricato: disattivato"],
    ["2.5", "mod_autoindex disabilitato", "mod", "era caricato: disattivato"],
    ["2.9", "Basic e Digest disabilitati", "mod", "auth_basic era caricato: disattivato"],
  ]);
{
  const s = capSlide("2", "Moduli di autenticazione non usati (2.1)",
    "CIS 2.1: caricare solo i moduli di autenticazione e autorizzazione che servono. In httpd.conf di fabbrica erano caricati sei moduli authn e authz. Il sito non ha login: nella configurazione non c'è nessuna direttiva Auth, né Require user, group o ip. Per disattivare un modulo si mette il cancelletto davanti alla sua riga LoadModule: la riga resta nel file, ma Apache la ignora, quindi si può riattivare togliendo il cancelletto. Riga 69, authn_file: legge utenti e password da un file. Riga 74, authn_core: la base comune dell'autenticazione, con le direttive AuthType e AuthName. Riga 75, authz_host: permessi in base all'indirizzo IP o al nome del client. Riga 76, authz_groupfile: permessi per gruppi di utenti letti da un file. Riga 77, authz_user: permessi per singoli utenti autenticati. Resta attivo solo authz_core, alla riga 81, perché fornisce Require all granted e Require all denied, che usiamo per i permessi nel capitolo 5.");
  const K = C.accent6, V = C.accent3, R = C.accent4;
  const diff = (riga, desc, mod) => [
    [{ text: `# riga ${riga}: ${desc}`, color: K }],
    [{ text: `- LoadModule ${mod}_module modules/mod_${mod}.so`, color: R }],
    [{ text: `+ #LoadModule ${mod}_module modules/mod_${mod}.so`, color: V }],
  ];
  term(s, 0.6, 1.5, 7.8, 5.15, [
    [{ text: "# httpd.conf: # davanti alla riga LoadModule = modulo disattivato", color: K }],
    [{ text: "# (in rosso la riga di fabbrica, in verde quella nuova)", color: K }],
    ...diff(69, "authn_file, utenti e password letti da un file", "authn_file"),
    ...diff(74, "authn_core, base dell'autenticazione (AuthType, AuthName)", "authn_core"),
    ...diff(75, "authz_host, permessi in base a IP o nome del client", "authz_host"),
    ...diff(76, "authz_groupfile, permessi per gruppi letti da un file", "authz_groupfile"),
    ...diff(77, "authz_user, permessi per singoli utenti autenticati", "authz_user"),
    "",
    [{ text: "# riga 81: resta attivo, fornisce Require all granted / denied", color: K }],
    "LoadModule authz_core_module modules/mod_authz_core.so",
  ], { size: 11 });
  card(s, 8.75, 1.5, 3.95, 1.55, { fill: C.text2 });
  txt(s, "6 → 1", { x: 9.0, y: 1.6, w: 3.5, h: 0.75, fontSize: 36, bold: true, color: C.accent2, fontFace: THEME.headFontFace });
  txt(s, "moduli authn_* e authz_* caricati", { x: 9.0, y: 2.38, w: 3.5, h: 0.5, fontSize: 14, color: C.background1 });
  perche(s, 8.75, 3.25, 3.95, 1.55, "fornisce Require all granted / denied, usato per i permessi nel capitolo 5", "Resta authz_core", 13);
  perche(s, 8.75, 5.0, 3.95, 1.65, "Il sito non ha login: nessuna direttiva Auth*, né Require user, group o ip. Un modulo non usato è solo codice in più da attaccare.", "Perché", 13);
}
{
  const s = capSlide("2", "Status, autoindex e login Basic (2.4, 2.5, 2.9)",
    "Le altre tre raccomandazioni del capitolo 2 non soddisfatte, sempre in httpd.conf e sempre mettendo il cancelletto davanti alla riga LoadModule. Riga 85, CIS 2.9: auth_basic, l'autenticazione Basic, che manda nome utente e password solo codificati in Base64, quindi leggibili da chi intercetta il traffico. Il CIS chiede di disattivare anche Digest, che usa MD5, ma alla riga 87 era già commentato di fabbrica. Riga 178, CIS 2.4: mod_status, che pubblica la pagina /server-status con le richieste in corso, gli URL e gli indirizzi IP dei client. Riga 179, CIS 2.5: mod_autoindex, che nelle cartelle senza index.html mostra l'elenco di tutti i file, compresi backup e configurazioni dimenticati.");
  const K = C.accent6, V = C.accent3, R = C.accent4;
  term(s, 0.6, 1.5, 7.8, 5.15, [
    [{ text: "# httpd.conf: # davanti alla riga LoadModule = modulo disattivato", color: K }],
    [{ text: "# (in rosso la riga di fabbrica, in verde quella nuova)", color: K }],
    "",
    [{ text: "# riga 85: auth_basic, login con utente e password (2.9)", color: K }],
    [{ text: "- LoadModule auth_basic_module modules/mod_auth_basic.so", color: R }],
    [{ text: "+ #LoadModule auth_basic_module modules/mod_auth_basic.so", color: V }],
    [{ text: "# riga 87: auth_digest (2.9), già commentato di fabbrica", color: K }],
    "#LoadModule auth_digest_module modules/mod_auth_digest.so",
    "",
    [{ text: "# riga 178: status, la pagina /server-status (2.4)", color: K }],
    [{ text: "- LoadModule status_module modules/mod_status.so", color: R }],
    [{ text: "+ #LoadModule status_module modules/mod_status.so", color: V }],
    "",
    [{ text: "# riga 179: autoindex, l'elenco dei file di una cartella (2.5)", color: K }],
    [{ text: "- LoadModule autoindex_module modules/mod_autoindex.so", color: R }],
    [{ text: "+ #LoadModule autoindex_module modules/mod_autoindex.so", color: V }],
  ], { size: 12 });
  const motivi = [
    ["2.9 · Basic e Digest", "Basic manda utente e password solo in Base64: chi intercetta li legge. Digest usa MD5, ormai debole."],
    ["2.4 · mod_status", "/server-status mostra le richieste in corso, gli URL e gli indirizzi IP dei client."],
    ["2.5 · mod_autoindex", "In una cartella senza index.html elenca tutti i file: backup e configurazioni diventano visibili."],
  ];
  motivi.forEach(([t, b], i) => perche(s, 8.75, 1.5 + i * 1.75, 3.95, 1.6, b, t, 13));
}
{
  const s = capSlide("2", "Verifica del capitolo 2",
    "La verifica proposta dal CIS: httpd -M elenca i moduli caricati, e grep tiene solo quelli che il capitolo 2 controlla. Con la configurazione di fabbrica il comando restituiva dieci moduli: in rosso quelli che abbiamo disattivato. Dopo le modifiche ne restano due, authz_core e log_config, che devono restare attivi: il primo fornisce Require, il secondo i log richiesti dal CIS 2.2. httpd -t conferma che la configurazione è ancora valida. In totale le righe LoadModule attive in httpd.conf passano da 22 a 17: otto commentate in questo capitolo e tre riattivate per altri motivi, cioè socache_shmcb e ssl per HTTPS e rewrite per il capitolo 5.");
  const K = C.accent6, V = C.accent3, R = C.accent4;
  term(s, 0.6, 1.5, 12.1, 0.95, [
    [{ text: "# verifica del CIS: moduli caricati, filtrati sui nomi che il capitolo 2 controlla", color: K }],
    [{ text: "$ ", color: C.accent2 }, { text: "docker exec apache-hw3 httpd -M 2>/dev/null | grep -E 'auth|ldap|log_config|dav|status|autoindex|proxy|userdir|info'" }],
  ], { size: 11.5 });
  chip(s, 0.6, 2.7, 3.9, "Prima: 10 moduli", C.accent4);
  chip(s, 4.75, 2.7, 3.9, "Dopo: 2 moduli", C.accent3);
  const prima = ["authn_file", "authn_core", "authz_host", "authz_groupfile", "authz_user", "authz_core", "auth_basic", "log_config", "status", "autoindex"];
  term(s, 0.6, 3.2, 3.9, 3.45, prima.map((m) => [{ text: ` ${m}_module (shared)`, color: (m === "authz_core" || m === "log_config") ? C.background1 : R }]), { size: 11.5 });
  term(s, 4.75, 3.2, 3.9, 3.45, [
    [{ text: " authz_core_module (shared)", color: V }],
    [{ text: " log_config_module (shared)", color: V }],
    "",
    [{ text: "# la configurazione è valida", color: K }],
    [{ text: "$ ", color: C.accent2 }, { text: "docker exec apache-hw3 httpd -t" }],
    [{ text: "Syntax OK", color: V, bold: true }],
  ], { size: 11.5 });
  card(s, 8.9, 2.7, 3.8, 3.95, { fill: C.text2 });
  txt(s, "22 → 17", { x: 9.15, y: 2.85, w: 3.3, h: 0.8, fontSize: 38, bold: true, color: C.accent2, fontFace: THEME.headFontFace });
  txt(s, "righe LoadModule attive in httpd.conf", { x: 9.15, y: 3.65, w: 3.3, h: 0.5, fontSize: 14, color: C.background1 });
  txt(s, [
    { text: "− 8 ", options: { bold: true, color: C.accent4 } }, { text: "commentate in questo capitolo", options: { breakLine: true } },
    { text: "+ 3 ", options: { bold: true, color: C.accent3 } }, { text: "riattivate: socache_shmcb (riga 94) e ssl (riga 161) per HTTPS, rewrite (riga 199) per il capitolo 5" },
  ], { x: 9.15, y: 4.3, w: 3.3, h: 2.2, fontSize: 13, color: C.background1, paraSpaceAfter: 8 });
}

// ---------------- Capitolo 3 ----------------
pres.addSection({ title: CAPSEC["3"] });
riepilogoCap("3", "Capitolo 3 – Utenti, permessi e proprietà dei file",
  "Apache parte come root, poi risponde alle richieste con un utente senza privilegi: deve essere dedicato e i file di Apache devono essere di root.",
  "Capitolo 3. Sette raccomandazioni erano già soddisfatte: core dump, lock, PID e scoreboard non creano file pericolosi, e le cartelle conf e htdocs sono montate in sola lettura, quindi nessun processo può scriverci anche se i permessi sembrano 0777. La 3.13 non si applica perché non ci sono applicazioni con cartelle scrivibili. Cinque raccomandazioni non erano soddisfatte: Apache usava l'utente condiviso daemon e i file appartenevano a www-data.",
  [
    ["3.6", "Nessuna scrittura per gli altri", "ok", "conf/ e htdocs/ in sola lettura"],
    ["3.7", "Cartella dei core dump", "ok", "non impostata"],
    ["3.8", "File di lock", "ok", "nessun file di lock"],
    ["3.9", "File del PID", "ok", "in logs/, di root"],
    ["3.10", "File dello scoreboard", "ok", "in memoria"],
    ["3.11", "Nessuna scrittura di gruppo", "ok", "sola lettura, come 3.6"],
    ["3.12", "Document root non scrivibile", "ok", "htdocs/ di root, sola lettura"],
    ["3.13", "Cartelle scrivibili delle app", "na", "nessuna applicazione"],
    ["3.1", "Utente dedicato, non root", "mod", "daemon (condiviso) → apache"],
    ["3.2", "Utente senza shell valida", "mod", "apache con /usr/sbin/nologin"],
    ["3.3", "Account bloccato", "mod", "apache senza password (L)"],
    ["3.4", "File di proprietà di root", "mod", "www-data, 504 → root"],
    ["3.5", "Gruppo dei file root", "mod", "www-data, staff → root"],
  ]);
{
  const s = capSlide("3", "Utente dedicato per Apache (3.1-3.3)",
    "Il processo padre di Apache gira come root, che serve per aprire le porte e leggere la chiave; i processi figli rispondono alle richieste e sono quelli esposti agli attacchi. Giravano come daemon, un utente condiviso con altri servizi: il CIS lo vieta, perché chi compromette Apache otterrebbe anche i file di quei servizi. Nel Dockerfile groupadd -r crea il gruppo di sistema apache; useradd -r crea l'utente di sistema apache, con UID sotto 1000, nel gruppo apache, con cartella /var/www e con shell /usr/sbin/nologin, cioè senza possibilità di aprire una sessione. Senza password l'account risulta bloccato. In httpd.conf User e Group diventano apache. docker top mostra il padre come root e i figli con UID 999, cioè apache; passwd -S mostra L, account bloccato.");
  confronto(s, 0.6, 1.9, 7.4, [
    ["User / Group (3.1)", "daemon", "apache"],
    ["Tipo di utente (3.1)", "condiviso", "dedicato, UID 999"],
    ["Shell (3.2)", "daemon: nologin", "apache: nologin"],
    ["Account (3.3)", "daemon: bloccato", "apache: bloccato"],
  ], { rh: 0.68, gap: 0.17 });
  perche(s, 0.6, 5.55, 7.4, 1.1, "I processi figli sono quelli esposti: devono avere meno privilegi possibile e non condividere l'utente con altri servizi.", "Perché", 13);
  const K = C.accent6;
  term(s, 8.3, 1.5, 4.4, 2.6, [
    [{ text: "# docker/Dockerfile", color: K }],
    "FROM httpd:2.4.49",
    [{ text: "# gruppo e utente di sistema apache", color: K }],
    "RUN groupadd -r apache \\",
    " && useradd -r -g apache \\",
    "    -d /var/www \\",
    "    -s /usr/sbin/nologin apache",
    [{ text: "# httpd.conf", color: K }],
    [{ text: "User apache", color: C.accent3 }],
    [{ text: "Group apache", color: C.accent3 }],
  ], { size: 11 });
  term(s, 8.3, 4.25, 4.4, 2.4, [
    [{ text: "$ ", color: C.accent2 }, { text: "docker top apache-hw3 -eo user,pid,comm" }],
    "USER  PID    COMMAND",
    [{ text: "root  69789  httpd", color: C.accent2 }, { text: "  # padre", color: K }],
    [{ text: "999   69806  httpd", color: C.accent3 }, { text: "  # figli = apache", color: K }],
    [{ text: "999   69807  httpd", color: C.accent3 }],
    [{ text: "999   69812  httpd", color: C.accent3 }],
    [{ text: "$ ", color: C.accent2 }, { text: "docker exec apache-hw3 passwd -S apache" }],
    [{ text: "apache " }, { text: "L", color: C.accent3, bold: true }, { text: " 11/26/2026 -1 -1 -1 -1" }],
    [{ text: "# L = account bloccato (locked)", color: K }],
  ], { size: 10.5 });
}
{
  const s = capSlide("3", "File di Apache di proprietà di root (3.4-3.5)",
    "Nell'immagine ufficiale i file di Apache appartenevano all'utente www-data e, per le icone, all'utente 504 di chi aveva creato l'archivio; il gruppo era www-data o staff. Il CIS vuole che solo root possa modificare programmi e configurazione: se i file appartenessero a un altro utente, chi controlla quell'utente potrebbe cambiarli. Nel Dockerfile chown -R root:root rende root proprietario di tutta la cartella di Apache. In compose.yaml l'immagine ora viene costruita dalla cartella docker, e docker compose up -d --build la ricostruisce e ricrea il container. Il comando find dell'Audit del CIS cerca i file che non appartengono a root: ora non trova nulla.");
  confronto(s, 0.6, 1.9, 7.4, [
    ["Proprietario (3.4)", "www-data, 504", "root"],
    ["Gruppo (3.5)", "www-data, staff", "root"],
    ["File non di root (find)", "molti file", "nessun file"],
  ], { rh: 0.75, gap: 0.2 });
  perche(s, 0.6, 4.8, 7.4, 1.85, "Solo root deve poter modificare programmi e configurazione: se i file appartenessero a un altro utente, chi controlla quell'utente potrebbe cambiarli.");
  const K = C.accent6;
  term(s, 8.3, 1.5, 4.4, 3.55, [
    [{ text: "# docker/Dockerfile", color: K }],
    [{ text: "RUN chown -R root:root /usr/local/apache2", color: C.accent3 }],
    [{ text: "# compose.yaml: immagine dal Dockerfile", color: K }],
    "build: ./docker",
    [{ text: "$ ", color: C.accent2 }, { text: "docker compose up -d --build" }],
    "",
    [{ text: "# Audit CIS 3.4: file non di root", color: K }],
    [{ text: "$ ", color: C.accent2 }, { text: "docker exec apache-hw3 \\" }],
    "    find /usr/local/apache2 \\",
    "    \\! -user root -ls",
    [{ text: "(nessun risultato)", color: C.accent3, bold: true }],
  ], { size: 11 });
  perche(s, 8.3, 5.2, 4.4, 1.45, "conf/ e htdocs/ sembrano 0777 (bind mount da Windows), ma sono in sola lettura.", "Già conformi: 3.6 e 3.11", 12);
}

// ---------------- Capitolo 4 ----------------
pres.addSection({ title: CAPSEC["4"] });
riepilogoCap("4", "Capitolo 4 – Controllo degli accessi",
  "Si nega tutto per default e si apre solo ciò che serve; i file .htaccess non possono cambiare la configurazione.",
  "Il capitolo 4 era già conforme con la configurazione predefinita di Apache 2.4: la radice del file system è negata, si usa la sintassi moderna Require e non Order, Allow, Deny, e AllowOverride è None su tutte le cartelle, quindi un file .htaccess non può cambiare la configurazione. httpd-userdir.conf contiene AllowOverride diversi, ma non è incluso nella configurazione attiva.",
  [
    ["4.1", "Accesso alla radice del file system negato", "ok", "<Directory /> con Require all denied"],
    ["4.2", "Accesso appropriato ai contenuti web", "ok", "sintassi Require, nessun Order / Allow / Deny"],
    ["4.3", "AllowOverride None sulla radice", "ok", "nessun AllowOverrideList"],
    ["4.4", "AllowOverride None su tutte le cartelle", "ok", "anche htdocs e cgi-bin"],
  ]);

// ---------------- Capitolo 5 ----------------
pres.addSection({ title: CAPSEC["5"] });
riepilogoCap("5", "Capitolo 5 – Funzionalità, contenuti e opzioni",
  "Il capitolo più lungo: si spengono opzioni, contenuti di esempio, metodi e versioni di HTTP non necessari, si proteggono i file sensibili.",
  "Il capitolo 5 ha 18 raccomandazioni. Solo due erano già soddisfatte: cgi-bin aveva già Options None e i file .ht* erano già protetti dalla configurazione predefinita. La 5.15 è coperta da un controllo equivalente di Docker. Le altre 15 hanno richiesto una modifica, raggruppate per argomento nelle slide successive.",
  [
    ["5.3", "Opzioni minime sulle altre cartelle", "ok", "cgi-bin già Options None"],
    ["5.10", "Accesso ai file .ht* negato", "ok", "regola predefinita"],
    ["5.15", "Listen con indirizzo IP", "eq", "porte solo su 127.0.0.1 (Docker)"],
    ["5.1", "Options None sulla radice", "mod", "era FollowSymLinks"],
    ["5.2", "Opzioni minime sulla document root", "mod", "era Indexes FollowSymLinks"],
    ["5.4", "Contenuti predefiniti rimossi", "mod", "pagina It works! sostituita"],
    ["5.5", "Script printenv rimosso", "mod", "restituiva il codice sorgente"],
    ["5.6", "Script test-cgi rimosso", "mod", "restituiva il codice sorgente"],
    ["5.7", "Metodi HTTP limitati", "mod", "solo GET, POST, OPTIONS"],
    ["5.8", "TRACE disabilitato", "mod", "TRACE rispondeva 200"],
    ["5.9", "Versioni vecchie di HTTP rifiutate", "mod", "HTTP/1.0 rispondeva 200"],
    ["5.11", "Accesso ai file .git negato", "mod", "nessuna regola"],
    ["5.12", "Accesso ai file .svn negato", "mod", "nessuna regola"],
    ["5.13", "Solo le estensioni previste", "mod", "ogni tipo di file era servito"],
    ["5.14", "Richieste per indirizzo IP rifiutate", "mod", "127.0.0.1 rispondeva 200"],
    ["5.16", "Framing limitato (clickjacking)", "mod", "header CSP assente"],
    ["5.17", "Referrer-Policy impostato", "mod", "header assente"],
    ["5.18", "Permissions-Policy impostato", "mod", "header assente"],
  ]);
{
  const s = capSlide("5", "Opzioni e contenuti predefiniti (5.1-5.2, 5.4-5.6)",
    "Le opzioni delle cartelle ora sono tutte None: Indexes mostrava l'elenco dei file delle cartelle senza index.html, FollowSymLinks faceva seguire i link simbolici, che possono portare fuori dal sito. La pagina 'It works!' rivela un'installazione standard ed è stata sostituita con una pagina del laboratorio. Gli script CGI di esempio printenv e test-cgi venivano restituiti come codice sorgente, perché i CGI non sono attivi; se eseguiti stamperebbero le variabili d'ambiente del server. Li abbiamo rimossi dall'immagine nel Dockerfile con rm -f, che cancella i file senza chiedere conferma. Il manuale e le pagine di stato non erano presenti o non erano inclusi.");
  confronto(s, 0.6, 1.9, 7.2, [
    ["Options su / (5.1)", "FollowSymLinks", "None"],
    ["Options su htdocs (5.2)", "Indexes FollowSymLinks", "None"],
    ["Pagina iniziale (5.4)", "It works!", "pagina del lab"],
    ["/cgi-bin/printenv (5.5)", "200, sorgente", "404"],
    ["/cgi-bin/test-cgi (5.6)", "200, sorgente", "404"],
  ], { rh: 0.72, gap: 0.15, fs: 14, lw: 2.6 });
  const K = C.accent6;
  term(s, 8.2, 1.5, 4.5, 2.35, [
    [{ text: "# httpd.conf (5.1, 5.2)", color: K }],
    "<Directory />",
    [{ text: "    Options None", color: C.accent3 }],
    "<Directory \"/usr/local/apache2/htdocs\">",
    [{ text: "    Options None", color: C.accent3 }],
  ], { size: 11 });
  term(s, 8.2, 4.0, 4.5, 2.65, [
    [{ text: "# docker/Dockerfile (5.5, 5.6)", color: K }],
    [{ text: "# rm -f: cancella senza chiedere conferma", color: K }],
    "RUN rm -f \\",
    "  /usr/local/apache2/cgi-bin/printenv \\",
    "  /usr/local/apache2/cgi-bin/printenv.vbs \\",
    "  /usr/local/apache2/cgi-bin/printenv.wsf \\",
    "  /usr/local/apache2/cgi-bin/test-cgi",
  ], { size: 11 });
}
{
  const s = capSlide("5", "Metodi HTTP limitati (5.7)",
    "Ammettere solo i metodi necessari riduce la superficie d'attacco: PUT e DELETE permetterebbero di caricare o cancellare file se un modulo come WebDAV li abilitasse. Prima PUT e DELETE ricevevano 405 solo perché nessun modulo li gestiva; ora li rifiuta una regola esplicita con 403. Require all granted sta dentro un blocco Limit che vale solo per GET, POST e OPTIONS; per tutti gli altri metodi vale Require all denied. GET comprende anche HEAD. L'esempio del CIS alla lettera non funzionava: lo vediamo nella slide sugli esempi del CIS.");
  term(s, 0.6, 1.5, 6.0, 4.0, [
    [{ text: "# httpd.conf, htdocs e cgi-bin", color: C.accent6 }],
    "<Directory \"/usr/local/apache2/htdocs\">",
    "    Options None",
    "    AllowOverride None",
    [{ text: "    <Limit GET POST OPTIONS>", color: C.accent3 }],
    [{ text: "        Require all granted", color: C.accent3 }],
    [{ text: "    </Limit>", color: C.accent3 }],
    [{ text: "    <LimitExcept GET POST OPTIONS>", color: C.accent2 }],
    [{ text: "        Require all denied", color: C.accent2 }],
    [{ text: "    </LimitExcept>", color: C.accent2 }],
    "</Directory>",
  ], { size: 13 });
  txt(s, "GET comprende anche HEAD", { x: 0.6, y: 5.65, w: 6.0, h: 0.35, fontSize: 13, italic: true, color: C.accent5 });
  confronto(s, 7.0, 1.9, 5.7, [
    ["GET, POST, OPTIONS", "200", "200"],
    ["PUT, DELETE", "405", "403"],
  ], { lw: 2.1, rh: 0.75, gap: 0.2, fs: 18 });
  perche(s, 7.0, 3.9, 5.7, 2.75, "PUT e DELETE permetterebbero di caricare o cancellare file se un modulo li abilitasse. Prima il 405 dipendeva solo dal fatto che nessun modulo li gestiva: ora li blocca una regola esplicita.");
}
{
  const s = capSlide("5", "TRACE e versioni vecchie di HTTP (5.8-5.9)",
    "TRACE rimanda al client la richiesta ricevuta, header compresi: con il Cross-Site Tracing uno script può leggere anche i cookie HttpOnly. Lo spegne TraceEnable off. HTTP/1.0 e 0.9 non hanno l'header Host e sono usati soprattutto da strumenti automatici: per rifiutarli serve mod_rewrite, che abbiamo caricato. RewriteEngine On attiva il motore delle regole; RewriteCond controlla THE_REQUEST, cioè la prima riga della richiesta, per esempio GET / HTTP/1.1: se non termina con HTTP/1.1, la RewriteRule risponde 403 Forbidden, che è il significato del flag F. Le regole scritte a livello di server non vengono ereditate dai virtual host: in entrambi servono RewriteEngine On e RewriteOptions Inherit.");
  confronto(s, 0.6, 1.9, 7.4, [
    ["TRACE (5.8)", "200", "405"],
    ["Richiesta HTTP/1.0 (5.9)", "200", "403"],
    ["Richiesta HTTP/1.1", "200", "200"],
  ], { rh: 0.75, gap: 0.2, fs: 18 });
  perche(s, 0.6, 4.8, 7.4, 1.85, "Con TRACE uno script può leggere anche i cookie HttpOnly (Cross-Site Tracing). HTTP/1.0 non ha l'header Host ed è usato soprattutto da strumenti automatici.");
  const K = C.accent6, V = C.accent3;
  term(s, 8.3, 1.5, 4.4, 5.15, [
    [{ text: "# httpd.conf, livello server", color: K }],
    [{ text: "# 5.8: rifiuta il metodo TRACE", color: K }],
    [{ text: "TraceEnable off", color: V }],
    [{ text: "# carica mod_rewrite (tolto il #)", color: K }],
    [{ text: "LoadModule rewrite_module \\", color: V }],
    [{ text: "    modules/mod_rewrite.so", color: V }],
    [{ text: "# 5.9: attiva le regole di riscrittura", color: K }],
    "RewriteEngine On",
    [{ text: "# se la prima riga della richiesta", color: K }],
    [{ text: "# non termina con HTTP/1.1", color: K }],
    [{ text: "RewriteCond %{THE_REQUEST} !HTTP/1\\.1$", color: V }],
    [{ text: "# allora rispondi 403 Forbidden ([F])", color: K }],
    [{ text: "RewriteRule .* - [F]", color: V }],
    [{ text: "# nei due VirtualHost: eredita le regole", color: K }],
    "RewriteEngine On",
    [{ text: "RewriteOptions Inherit", color: C.accent2 }],
  ], { size: 11 });
}
{
  const s = capSlide("5", "File sensibili: .git, .svn ed estensioni (5.11-5.13)",
    "Se un repository Git o Subversion finisce nella document root, chiunque può scaricare codice e cronologia, compresi eventuali segreti; e i file dimenticati, come i backup, verrebbero serviti. Abbiamo applicato i blocchi del CIS: FilesMatch e DirectoryMatch su .git e FilesMatch su .svn negano l'accesso. Poi una lista bianca: il primo FilesMatch nega tutti i file, il secondo riammette solo le estensioni previste, e solo con i metodi GET, POST e OPTIONS. Due adattamenti, spiegati nella prossima slide: l'espressione delle estensioni ammette anche il nome vuoto, così la home page funziona, e usa Require method al posto di Require all granted. In più una RewriteRule blocca .git e .svn prima dei controlli di accesso. Un 403 su un file inesistente conferma che la regola agisce prima di cercare il file.");
  const K = C.accent6, V = C.accent3;
  term(s, 0.6, 1.5, 7.4, 5.15, [
    [{ text: "# rinforzo: blocca .git e .svn prima dei controlli di accesso", color: K }],
    [{ text: "RewriteRule \"/\\.(git|svn)(/|$)\" - [F]", color: C.accent2 }],
    [{ text: "# 5.11: .git", color: K }],
    [{ text: "<FilesMatch \"/\\.git\">", color: V }, { text: "      Require all denied  </FilesMatch>" }],
    [{ text: "<DirectoryMatch \"/\\.git\">", color: V }, { text: "  Require all denied  </DirectoryMatch>" }],
    [{ text: "# 5.12: .svn", color: K }],
    [{ text: "<FilesMatch \"/\\.svn\">", color: V }, { text: "      Require all denied  </FilesMatch>" }],
    [{ text: "# 5.13: prima si nega ogni file", color: K }],
    [{ text: "<FilesMatch \"^.*$\">", color: V }],
    "    Require all denied",
    [{ text: "</FilesMatch>", color: V }],
    [{ text: "# poi si riammettono solo le estensioni previste", color: K }],
    [{ text: "<FilesMatch \"^(.*\\.(css|html?|js|pdf|txt|xml|xsl|gif|ico|jpe?g|png))?$\">", color: V }],
    [{ text: "    Require method GET POST OPTIONS", color: C.accent2 }],
    [{ text: "</FilesMatch>", color: V }],
  ], { size: 10.5 });
  const data = [[head("Richiesta"), head("Prima"), head("Dopo")]];
  [["/.git/config", "200", "403"], ["/.svn/entries", "200", "403"], ["/backup.bak", "200", "403"], ["/ e /index.html", "200", "200"]].forEach(([r, a, b]) =>
    data.push([cell(r, { fontFace: MONO, fontSize: 12 }), cell(a, { bold: true, color: C.accent4, align: "center" }), cell(b, { bold: true, color: C.accent3, align: "center" })]));
  s.addTable(data, tableOpts(8.35, 1.5, 4.35, [2.15, 1.1, 1.1], 0.46));
  perche(s, 8.35, 4.0, 4.35, 2.65, ".git e .svn contengono codice e cronologia, a volte segreti. I file dimenticati (.bak, .sql, .conf) verrebbero scaricati: si ammettono solo le estensioni previste.", "Perché", 13);
}
{
  const s = capSlide("5", "Gli esempi del CIS vanno verificati",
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
  const s = capSlide("5", "Richieste per indirizzo IP rifiutate (5.14-5.15)",
    "Worm e scanner automatici cercano i server per indirizzo IP, mentre gli utenti veri usano il nome del sito, che arriva nell'header Host. La regola di mod_rewrite del CIS ha due condizioni: l'header Host non inizia con localhost, senza distinguere maiuscole e minuscole (NC), e la pagina richiesta non è una pagina di errore. Se entrambe sono vere, la RewriteRule risponde 403 (F) e interrompe le altre regole (L). Ora 127.0.0.1 e un Host falso ricevono 403, localhost 200. La 5.15 chiede di indicare l'indirizzo IP nella direttiva Listen: nel container l'indirizzo della rete Docker cambia a ogni avvio e Listen 127.0.0.1 romperebbe l'inoltro delle porte. Il controllo equivalente è in compose.yaml, che pubblica le porte solo su 127.0.0.1 del PC: il server non è raggiungibile dalla rete.");
  confronto(s, 0.6, 1.9, 7.6, [
    ["https://localhost:8443/", "200", "200"],
    ["https://127.0.0.1:8443/", "200", "403"],
    ["Host: sito-falso.example", "200", "403"],
  ], { lw: 3.0, rh: 0.72, gap: 0.18, fs: 18 });
  perche(s, 0.6, 4.65, 7.6, 2.0, "Worm e scanner cercano i server per indirizzo IP; gli utenti veri usano il nome del sito (header Host).");
  const K = C.accent6, V = C.accent3;
  term(s, 8.5, 1.5, 4.2, 3.05, [
    [{ text: "# httpd.conf, 5.14", color: K }],
    [{ text: "# se l'host NON è localhost", color: K }],
    [{ text: "RewriteCond %{HTTP_HOST} \\", color: V }],
    [{ text: "    !^localhost [NC]", color: V }],
    [{ text: "# e non è una pagina di errore", color: K }],
    [{ text: "RewriteCond %{REQUEST_URI} \\", color: V }],
    [{ text: "    !^/error [NC]", color: V }],
    [{ text: "# allora rispondi 403 e fermati", color: K }],
    [{ text: "RewriteRule ^.(.*) - [L,F]", color: V }],
  ], { size: 11 });
  card(s, 8.5, 4.7, 4.2, 1.95, { fill: C.background2 });
  chip(s, 8.7, 4.85, 2.6, "5.15 · controllo equivalente", C.accent5, C.background1, 12);
  txt(s, [{ text: "compose.yaml: ", options: { bold: true } }, { text: "- \"127.0.0.1:8443:443\"", options: { fontFace: MONO } }, { text: " · nel container l'IP cambia, Listen 127.0.0.1 romperebbe l'inoltro di Docker." }],
    { x: 8.7, y: 5.3, w: 3.85, h: 1.3, fontSize: 12 });
}
{
  const s = capSlide("5", "Header di sicurezza (5.16-5.18)",
    "Tre direttive Header in httpd.conf, a livello di server. Header always append aggiunge l'header anche alle risposte di errore. Content-Security-Policy con frame-ancestors 'self' impedisce ad altri siti di incorporare il nostro in un iframe, contro il clickjacking (5.16). Referrer-Policy no-referrer non comunica ad altri siti l'indirizzo di provenienza (5.17): il CIS non fissa il valore e rimanda a OWASP, che raccomanda no-referrer. Permissions-Policy nega posizione, fotocamera e microfono, che il sito non usa: le parentesi vuote significano nessuno (5.18). La verifica con curl -sI chiede solo gli header della risposta; --cacert indica la nostra Root CA e --ssl-revoke-best-effort evita l'errore di Windows sul controllo di revoca, che la nostra PKI non offre. Nella risposta c'è anche HSTS, del capitolo 7.");
  const K = C.accent6, V = C.accent3;
  term(s, 0.6, 1.5, 7.4, 1.35, [
    [{ text: "# httpd.conf, livello server", color: K }],
    [{ text: "Header always append Content-Security-Policy \"frame-ancestors 'self'\"", color: V }],
    [{ text: "Header set Referrer-Policy \"no-referrer\"", color: V }],
    [{ text: "Header set Permissions-Policy \"geolocation=(), camera=(), microphone=()\"", color: V }],
  ], { size: 10.5 });
  term(s, 0.6, 3.0, 7.4, 3.65, [
    [{ text: "$ ", color: C.accent2 }, { text: "curl -sI --cacert client/root_ca.crt \\" }],
    "    --ssl-revoke-best-effort https://localhost:8443/",
    "HTTP/1.1 200 OK",
    "Server: Apache",
    [{ text: "Strict-Transport-Security: max-age=600", color: K }],
    [{ text: "Content-Security-Policy: frame-ancestors 'self'", color: V }],
    [{ text: "Referrer-Policy: no-referrer", color: V }],
    [{ text: "Permissions-Policy: geolocation=(), camera=(), microphone=()", color: V }],
    "Content-Type: text/html",
  ], { size: 12 });
  const hs = [
    ["5.16", "Content-Security-Policy", "solo il sito stesso può incorporarlo: niente clickjacking"],
    ["5.17", "Referrer-Policy", "l'indirizzo di provenienza non va ad altri siti"],
    ["5.18", "Permissions-Policy", "negate posizione, fotocamera e microfono"],
    ["7.11", "Strict-Transport-Security", "HSTS, nel capitolo 7"],
  ];
  hs.forEach(([c, h, b], i) => {
    const y = 1.5 + i * 1.1;
    chip(s, 8.4, y, 0.85, c, i < 3 ? C.accent1 : C.accent5, C.background1, 13);
    txt(s, h, { x: 9.4, y: y - 0.02, w: 3.3, h: 0.4, fontSize: 15, bold: true, color: C.text2 });
    txt(s, b, { x: 9.4, y: y + 0.38, w: 3.3, h: 0.6, fontSize: 12 });
  });
  txt(s, "Prima: nessuno dei tre header era presente", { x: 8.4, y: 5.95, w: 4.3, h: 0.6, fontSize: 14, bold: true, color: C.accent4, valign: "middle" });
}

// ---------------- Capitolo 6 ----------------
pres.addSection({ title: CAPSEC["6"] });
riepilogoCap("6", "Capitolo 6 – Log, monitoraggio e manutenzione",
  "Nel container Apache scrive i log su stdout e stderr; li raccoglie Docker. Servono log completi, conservati e ruotati.",
  "Capitolo 6. Tre raccomandazioni hanno richiesto una modifica: livello del log degli errori, formato del log degli accessi e rotazione. Tre non sono state applicate: syslog richiede un server di log centrale che nel laboratorio non c'è; aggiornamenti e ModSecurity riguardano la versione volutamente vulnerabile e sono trattati nella parte sulle vulnerabilità.",
  [
    ["6.2", "Errori inviati a syslog", "na", "nessun server syslog nel laboratorio"],
    ["6.5", "Patch applicate", "dopo", "versione vulnerabile voluta: sezione 3"],
    ["6.6", "ModSecurity installato", "dopo", "non incluso nell'immagine: sezione 3"],
    ["6.1", "Livello del log degli errori", "mod", "warn → notice core:info"],
    ["6.3", "Log degli accessi completo", "mod", "common → combined, anche in HTTPS"],
    ["6.4", "Conservazione e rotazione", "mod", "log di Docker illimitati → 10 MB × 5"],
  ]);
{
  const s = capSlide("6", "Log di Apache: livello e formato (6.1, 6.3)",
    "LogLevel notice core:info è il valore raccomandato dal CIS: livello notice per tutti i moduli e info per il nucleo di Apache, che così registra anche le richieste di file inesistenti, il segnale tipico di uno scanner. CustomLog /proc/self/fd/1 combined scrive il log degli accessi sullo standard output del container, dove lo raccoglie Docker, nel formato combined, che aggiunge al formato common la pagina di provenienza e il programma del client. Nel virtual host HTTPS c'era TransferLog con il formato predefinito: è diventato lo stesso CustomLog. Con Docker Desktop l'indirizzo registrato è quello del gateway della rete Docker, non quello reale del client.");
  confronto(s, 0.6, 1.9, 7.4, [
    ["LogLevel (6.1)", "warn", "notice core:info"],
    ["Formato accessi (6.3)", "common", "combined"],
    ["Virtual host HTTPS (6.3)", "TransferLog", "CustomLog combined"],
  ], { rh: 0.72, gap: 0.18, fs: 15, mono: true });
  perche(s, 0.6, 4.65, 7.4, 2.0, "Con core:info si vedono le richieste di file inesistenti, tipiche degli scanner. Referer e User-Agent servono per ricostruire un incidente.");
  const K = C.accent6, V = C.accent3;
  term(s, 8.3, 1.5, 4.4, 5.15, [
    [{ text: "# httpd.conf", color: K }],
    [{ text: "LogLevel notice core:info", color: V }],
    [{ text: "CustomLog /proc/self/fd/1 combined", color: V }],
    [{ text: "# httpd-ssl.conf, VirtualHost HTTPS", color: K }],
    [{ text: "CustomLog /proc/self/fd/1 combined", color: V }],
    "",
    [{ text: "# errori: richiesta di un file inesistente", color: K }],
    [{ text: "[Fri Nov 27 20:39:21.159351 2026]", color: C.accent2 }],
    [{ text: "[core:info] [pid 13:tid 126819953862400]", color: C.accent2 }],
    "[client 172.17.0.1:47740] AH00128:",
    "File does not exist:",
    "/usr/local/apache2/htdocs/nonesiste.html",
    "",
    [{ text: "# accessi, formato combined", color: K }],
    "172.18.0.1 - - [27/Nov/2026:21:16:46",
    "+0000] \"GET / HTTP/1.1\" 200 183",
    [{ text: "\"https://referer.example/\"", color: V }],
    [{ text: "\"Browser di prova\"", color: V }],
  ], { size: 10.5 });
}
{
  const s = capSlide("6", "Rotazione dei log (6.4)",
    "Docker raccoglie i log del container con il driver json-file, che per default non ha limiti: il file cresce fino a riempire il disco, un possibile DoS. In compose.yaml abbiamo impostato la rotazione: max-size apre un nuovo file ogni 10 MB e max-file ne tiene al massimo 5, quindi 50 MB in tutto, cancellando il più vecchio. docker inspect legge la configurazione dei log del container e conferma i due limiti. Il CIS chiede anche di conservare i log per almeno 13 settimane: la rotazione di Docker è per dimensione e non per tempo, quindi in produzione la conservazione si garantirebbe sul server di log centrale della 6.2.");
  confronto(s, 0.6, 1.9, 7.4, [
    ["Dimensione di un file", "illimitata", "10 MB"],
    ["File conservati", "illimitati", "5 (50 MB)"],
  ], { rh: 0.75, gap: 0.2, fs: 17 });
  perche(s, 0.6, 3.85, 7.4, 2.8, "Senza rotazione i log crescono fino a riempire il disco (possibile DoS). Il CIS chiede di conservarli almeno 13 settimane: la rotazione di Docker è per dimensione, in produzione la conservazione si farebbe sul server di log centrale.");
  const K = C.accent6, V = C.accent3;
  term(s, 8.3, 1.5, 4.4, 2.75, [
    [{ text: "# compose.yaml, servizio apache", color: K }],
    "logging:",
    "  driver: json-file",
    "  options:",
    [{ text: "    max-size: \"10m\"", color: V }, { text: "  # file da 10 MB", color: K }],
    [{ text: "    max-file: \"5\"", color: V }, { text: "    # al massimo 5", color: K }],
  ], { size: 12 });
  term(s, 8.3, 4.4, 4.4, 2.25, [
    [{ text: "$ ", color: C.accent2 }, { text: "docker inspect apache-hw3 \\" }],
    "    --format '{{.HostConfig.LogConfig.Type}}",
    "    {{.HostConfig.LogConfig.Config}}'",
    [{ text: "json-file map[max-file:5 max-size:10m]", color: V }],
  ], { size: 10.5 });
}

// ---------------- Capitolo 7 ----------------
pres.addSection({ title: CAPSEC["7"] });
riepilogoCap("7", "Capitolo 7 – Configurazione SSL/TLS",
  "Il primo capitolo affrontato: protocolli, cifrari, HTTPS ovunque e protezione della chiave privata. Verifica con sslscan, indicato dal CIS.",
  "Capitolo 7. Tre raccomandazioni erano già soddisfatte: mod_ssl era attivo dal passo precedente, rinegoziazione insicura e compressione sono disattivate per default. La 7.2 è accettata per il laboratorio, perché il certificato è emesso dalla CA privata dell'HW1; in produzione servirebbe una CA pubblica. La 7.10, OCSP stapling, non si applica: la nostra PKI non ha un servizio OCSP e attivarla produce solo errori nei log. Sette raccomandazioni hanno richiesto una modifica.",
  [
    ["7.1", "mod_ssl installato", "ok", "attivato per HTTPS"],
    ["7.6", "Rinegoziazione insicura disabilitata", "ok", "predefinito off"],
    ["7.7", "Compressione disabilitata", "ok", "predefinito off"],
    ["7.2", "Certificato valido e fidato", "lab", "CA privata dell'HW1"],
    ["7.10", "OCSP stapling", "na", "la PKI non ha un servizio OCSP"],
    ["7.3", "Chiave privata protetta", "mod", "0777 → volume Docker 0400 root"],
    ["7.4", "TLS 1.0 e 1.1 disabilitati", "mod", "erano accettati"],
    ["7.5", "Cifrari deboli disabilitati", "mod", "aggiunti !NULL:!SSLv2:!aNULL"],
    ["7.8", "Cifrari medi (3DES, IDEA) disabilitati", "mod", "aggiunto !IDEA"],
    ["7.9", "Tutto il contenuto via HTTPS", "mod", "HTTP serviva il sito in chiaro"],
    ["7.11", "HSTS", "mod", "header assente"],
    ["7.12", "Solo cifrari con forward secrecy", "mod", "17 cifrari con scambio RSA"],
  ]);
{
  const s = capSlide("7", "Protocolli e cifrari (7.4, 7.5, 7.8, 7.12)",
    "Abbiamo verificato con sslscan, lo strumento indicato dal CIS nell'Audit delle raccomandazioni sui cifrari, versione 2.2.4. Il container di sslscan viene eseguito nella rete del container di Apache, con --network container:apache-hw3, così localhost:443 è direttamente il server; --ipv4 usa solo IPv4, --show-certificate stampa anche il certificato e il risultato viene salvato in un file in scansioni. TLS 1.0 e 1.1 erano accettati e ora sono rifiutati: SSLProtocol disattiva tutti i protocolli e riattiva solo TLS 1.2 e 1.3. La stringa dei cifrari è quella del CIS: ECDHE e DHE, cioè solo scambio di chiavi effimero, e poi l'esclusione con il punto esclamativo dei cifrari nulli, senza autenticazione, RC4, 3DES e IDEA. SSLHonorCipherOrder on fa scegliere il cifrario al server. I cifrari TLS 1.2 passano da 46 a 29 e quelli senza forward secrecy da 17 a zero. Oltre il CIS: OWASP ammetterebbe solo cifrari AEAD, è un possibile miglioramento.");
  confronto(s, 0.6, 1.9, 7.6, [
    ["TLS 1.0 e 1.1 (7.4)", "accettati", "rifiutati"],
    ["Cifrari TLS 1.2", "46", "29"],
    ["Senza forward secrecy (7.12)", "17", "0"],
    ["NULL, aNULL, IDEA (7.5, 7.8)", "non esclusi", "esclusi"],
  ], { lw: 2.9, rh: 0.72, gap: 0.17, fs: 17 });
  perche(s, 0.6, 5.45, 7.6, 1.2, "Senza forward secrecy chi ottiene la chiave decifra anche il traffico registrato in passato.", "Perché", 13);
  const K = C.accent6, V = C.accent3;
  term(s, 8.5, 1.5, 4.2, 2.85, [
    [{ text: "# httpd-ssl.conf", color: K }],
    [{ text: "# solo TLS 1.2 e 1.3 (7.4)", color: K }],
    [{ text: "SSLProtocol -all +TLSv1.2 +TLSv1.3", color: V }],
    [{ text: "# solo scambio effimero, esclusi", color: K }],
    [{ text: "# i cifrari deboli (7.5, 7.8, 7.12)", color: K }],
    [{ text: "SSLCipherSuite ECDHE:DHE:!NULL:\\", color: V }],
    [{ text: "  !SSLv2:!RC4:!aNULL:!3DES:!IDEA", color: V }],
    [{ text: "# il cifrario lo sceglie il server", color: K }],
    "SSLHonorCipherOrder on",
  ], { size: 10.5 });
  term(s, 8.5, 4.5, 4.2, 2.15, [
    [{ text: "# sslscan: indicato dal CIS", color: K }],
    [{ text: "$ ", color: C.accent2 }, { text: "docker run --rm \\" }],
    "    --network container:apache-hw3 \\",
    "    sslscan:2.2.4 --no-colour --ipv4 \\",
    "    --show-certificate localhost:443 \\",
    "    > scansioni/sslscan_dopo.txt",
  ], { size: 10.5 });
}
{
  const s = capSlide("7", "HTTPS ovunque: redirect e HSTS (7.9, 7.11)",
    "Il sito era raggiungibile anche in HTTP, in chiaro. Ora la porta 80 risponde con un redirect permanente verso HTTPS. Il redirect sta in un virtual host dedicato alla porta 80: nella configurazione generale lo erediterebbe anche il sito HTTPS, che reindirizzerebbe verso se stesso all'infinito. Con il solo redirect, però, la prima richiesta parte ancora in chiaro e può essere intercettata: HSTS dice al browser di usare solo HTTPS con il sito per max-age secondi. Il valore 600 è quello del CIS, volutamente breve, perché HSTS vale per tutto l'host localhost, su ogni porta.");
  confronto(s, 0.6, 1.9, 7.4, [
    ["http://localhost:8080/ (7.9)", "200, in chiaro", "301 → HTTPS"],
    ["Header HSTS (7.11)", "assente", "max-age=600"],
  ], { lw: 2.8, rh: 0.8, gap: 0.22, fs: 16 });
  perche(s, 0.6, 4.0, 7.4, 2.65, "In HTTP chi sta in mezzo può leggere o alterare le pagine. Con il solo redirect la prima richiesta parte ancora in chiaro (SSL stripping): HSTS fa usare al browser solo HTTPS.");
  term(s, 8.4, 1.5, 4.3, 2.8, [
    [{ text: "# httpd.conf (7.9)", color: C.accent6 }],
    [{ text: "<VirtualHost *:80>", color: C.accent3 }],
    "  ServerName localhost",
    [{ text: "  Redirect permanent / \\", color: C.accent3 }],
    "    https://localhost:8443/",
    [{ text: "</VirtualHost>", color: C.accent3 }],
  ], { size: 12 });
  term(s, 8.4, 4.5, 4.3, 2.15, [
    [{ text: "# httpd-ssl.conf (7.11)", color: C.accent6 }],
    "Header always set \\",
    [{ text: "  Strict-Transport-Security \\", color: C.accent3 }],
    [{ text: "  \"max-age=600\"", color: C.accent3 }],
  ], { size: 12 });
}
{
  const s = capSlide("7", "Chiave privata: dal bind mount al volume (7.3)",
    "Il CIS 7.3 chiede che la chiave privata appartenga a root con permessi 0400, cioè leggibile solo da root. Il processo padre di Apache gira come root e legge la chiave una volta all'avvio; i processi figli, che rispondono alle richieste, girano come utente non privilegiato. Con il bind mount da Windows i permessi Unix non esistono e il file appariva come 0777: lo abbiamo dimostrato facendo leggere la chiave all'utente dei processi figli. chmod non è possibile su una cartella montata in sola lettura. La soluzione è un volume Docker, che vive nel file system Linux di Docker. docker volume create crea il volume; poi un container usa e getta monta il volume e la cartella secrets e copia la chiave con install, impostando proprietario root, gruppo root e permessi 0400. MSYS_NO_PATHCONV=1 impedisce a Git Bash di convertire i percorsi Linux in percorsi Windows, e pwd -W dà il percorso Windows della cartella corrente. compose.yaml monta il volume in sola lettura in /usr/local/apache2/private, e SSLCertificateKeyFile punta al nuovo percorso.");
  const cols = [
    ["Prima: bind mount da Windows", C.accent4, ["conf/certs/server.key", "-rwxrwxrwx  root root", "il processo figlio PUÒ leggere la chiave"]],
    ["Dopo: volume Docker", C.accent3, ["/usr/local/apache2/private/server.key", "-r--------  root root", "il processo figlio NON può leggerla"]],
  ];
  cols.forEach(([h, col, lines], i) => {
    const x = 0.6 + i * 6.25;
    card(s, x, 1.5, 5.85, 2.75, { shadow: true, fill: C.background1, line: HEX.accent6 });
    chip(s, x + 0.3, 1.7, 3.6, h, col, C.background1, 14);
    txt(s, lines[0], { x: x + 0.3, y: 2.3, w: 5.3, h: 0.45, fontSize: 15, fontFace: MONO, color: C.text2 });
    txt(s, lines[1], { x: x + 0.3, y: 2.85, w: 5.3, h: 0.6, fontSize: 24, bold: true, fontFace: MONO, color: col });
    txt(s, lines[2], { x: x + 0.3, y: 3.6, w: 5.3, h: 0.5, fontSize: 16, color: C.text1 });
  });
  arrow(s, 6.47, 2.87, 6.83, 2.87, C.accent2);
  const K = C.accent6, V = C.accent3;
  term(s, 0.6, 4.45, 12.1, 2.2, [
    [{ text: "# una volta sola: volume Docker e copia della chiave con proprietario root:root e permessi 0400", color: K }],
    [{ text: "$ ", color: C.accent2 }, { text: "docker volume create apache-hw3-key" }],
    [{ text: "$ ", color: C.accent2 }, { text: "MSYS_NO_PATHCONV=1 docker run --rm -v apache-hw3-key:/key -v \"$(pwd -W)/secrets:/src:ro\" \\" }],
    "    httpd:2.4.49 install -o root -g root -m 0400 /src/server.key /key/server.key",
    [{ text: "# compose.yaml, servizio apache: il volume è montato in sola lettura (:ro)", color: K }],
    "volumes:",
    [{ text: "  - apache-hw3-key:/usr/local/apache2/private:ro", color: V }],
    [{ text: "# httpd-ssl.conf: nuovo percorso della chiave", color: K }],
    [{ text: "SSLCertificateKeyFile \"/usr/local/apache2/private/server.key\"", color: V }],
  ], { size: 10.5 });
}

// ---------------- Capitolo 8 ----------------
pres.addSection({ title: CAPSEC["8"] });
riepilogoCap("8", "Capitolo 8 – Fuga di informazioni",
  "Le risposte del server non devono rivelare versione, moduli o dettagli del file system: aiuterebbero a cercare vulnerabilità note.",
  "Capitolo 8. Solo la 8.1 ha richiesto una modifica: l'header Server rivelava la versione esatta di Apache e di OpenSSL. La firma nelle pagine generate da Apache e l'inode nell'ETag erano già esclusi dai valori predefiniti; abbiamo comunque scritto le direttive in httpd.conf, così la scelta è esplicita. Le icone predefinite non sono raggiungibili, perché il file che definisce l'alias /icons/ non è incluso.",
  [
    ["8.2", "ServerSignature disattivata", "ok", "predefinito Off, reso esplicito"],
    ["8.3", "Contenuti predefiniti rimossi", "ok", "alias /icons/ non incluso"],
    ["8.4", "ETag senza inode", "ok", "predefinito MTime Size, reso esplicito"],
    ["8.1", "ServerTokens Prod", "mod", "l'header Server rivelava la versione"],
  ]);
{
  const s = capSlide("8", "Versione del server nascosta (8.1)",
    "Con la configurazione predefinita l'header Server, presente in ogni risposta, riportava la versione esatta di Apache e di OpenSSL: un attaccante sa subito quali vulnerabilità note cercare. Con ServerTokens Prod riporta solo Apache. Nascondere la versione non corregge le vulnerabilità, ma rende più difficile individuarle. Le direttive di 8.2 e 8.4 sono state scritte per rendere esplicito il valore predefinito, già conforme.");
  confronto(s, 0.6, 1.9, 12.1, [
    ["Header Server", "Apache/2.4.49 (Unix) OpenSSL/1.1.1d", "Apache"],
  ], { lw: 2.3, rh: 0.95, fs: 18, mono: true });
  perche(s, 0.6, 3.3, 6.6, 3.35, "Con la versione esatta un attaccante sa subito quali vulnerabilità note cercare (fingerprinting). Nasconderla non corregge le vulnerabilità, ma le rende più difficili da individuare.");
  term(s, 7.6, 3.3, 5.1, 3.35, [
    [{ text: "# httpd.conf", color: C.accent6 }],
    [{ text: "ServerTokens Prod", color: C.accent3 }, { text: "        8.1", color: C.accent2 }],
    "",
    [{ text: "# già predefiniti, resi espliciti", color: C.accent6 }],
    [{ text: "ServerSignature Off", color: C.accent6 }, { text: "      8.2", color: C.accent2 }],
    [{ text: "FileETag MTime Size", color: C.accent6 }, { text: "      8.4", color: C.accent2 }],
  ], { size: 14 });
}

// ---------------- Capitolo 9 ----------------
pres.addSection({ title: CAPSEC["9"] });
riepilogoCap("9", "Capitolo 9 – Mitigazione dei Denial of Service",
  "Ogni connessione occupa un processo: tempi di attesa brevi chiudono presto le connessioni lente o inattive (Slowloris, Slow POST).",
  "Capitolo 9. Le direttive del capitolo sono solo in httpd-default.conf, che non è incluso: valgono quindi i valori predefiniti di Apache. Cinque erano già conformi: keep-alive attivo con limiti adeguati e mod_reqtimeout caricato, con i suoi valori predefiniti per header e corpo delle richieste. Solo il Timeout, 60 secondi per default, era oltre il massimo del CIS.",
  [
    ["9.2", "KeepAlive attivo", "ok", "predefinito On"],
    ["9.3", "MaxKeepAliveRequests ≥ 100", "ok", "predefinito 100"],
    ["9.4", "KeepAliveTimeout ≤ 15", "ok", "predefinito 5 secondi"],
    ["9.5", "Tempo per gli header ≤ 40", "ok", "mod_reqtimeout: 20-40 s"],
    ["9.6", "Tempo per il corpo ≤ 20", "ok", "mod_reqtimeout: 20 s"],
    ["9.1", "Timeout ≤ 10", "mod", "predefinito 60 secondi"],
  ]);
{
  const s = capSlide("9", "Timeout ridotto (9.1)",
    "Un attacco DoS molto diffuso apre molte connessioni e le tiene occupate inviando i dati lentissimamente, finché il server non ha più posti liberi per gli utenti veri. Timeout è il tempo massimo di attesa del server per molte operazioni: con 60 secondi una connessione bloccata resta occupata a lungo. L'abbiamo portato a 10, il valore del CIS. L'effetto di mod_reqtimeout, già conforme, si vede nei log degli accessi letti con docker logs: una connessione aperta senza inviare nessuna richiesta viene chiusa dal server con il codice 408 Request Timeout; il trattino al posto della richiesta indica che non è arrivato nulla.");
  confronto(s, 0.6, 1.9, 7.4, [["Timeout", "60 s", "10 s"]], { lw: 2.4, rh: 0.95, fs: 24 });
  perche(s, 0.6, 3.25, 7.4, 3.4, "Slowloris apre molte connessioni e invia gli header un carattere alla volta, finché il server non ha più posti liberi. Con tempi di attesa brevi le connessioni lente vengono chiuse presto.");
  const K = C.accent6;
  term(s, 8.3, 1.5, 4.4, 1.6, [
    [{ text: "# httpd.conf, livello server", color: K }],
    [{ text: "# attesa massima: da 60 a 10 secondi", color: K }],
    [{ text: "Timeout 10", color: C.accent3 }],
  ], { size: 12 });
  term(s, 8.3, 3.3, 4.4, 3.35, [
    [{ text: "# mod_reqtimeout al lavoro (9.5)", color: K }],
    [{ text: "$ ", color: C.accent2 }, { text: "docker logs apache-hw3" }],
    "172.18.0.1 - - [27/Nov/2026:18:07:44",
    [{ text: "+0000] \"-\" " }, { text: "408", color: C.accent2, bold: true }, { text: " -" }],
    "",
    [{ text: "# \"-\": connessione aperta senza", color: K }],
    [{ text: "#      inviare nessuna richiesta", color: K }],
    [{ text: "# 408 = Request Timeout", color: K }],
  ], { size: 11 });
}

// ---------------- Capitolo 10 ----------------
pres.addSection({ title: CAPSEC["10"] });
riepilogoCap("10", "Capitolo 10 – Limiti sulle richieste",
  "Richieste anomale (righe lunghissime, centinaia di header, corpi enormi) possono esaurire la memoria o sfruttare errori dei moduli.",
  "Capitolo 10. Nessuna delle quattro direttive era scritta nella configurazione, e il CIS lo richiede. Per le prime tre il valore predefinito coincide già con quello del CIS: scriverle rende il limite esplicito e indipendente da come è stato compilato Apache. La 10.4 invece cambia davvero il comportamento: in Apache 2.4.49 il corpo delle richieste non aveva nessun limite.",
  [
    ["10.1", "LimitRequestLine ≤ 8190", "mod", "assente (predefinito 8190): reso esplicito"],
    ["10.2", "LimitRequestFields ≤ 100", "mod", "assente (predefinito 100): reso esplicito"],
    ["10.3", "LimitRequestFieldSize ≤ 8190", "mod", "assente (predefinito 8190): reso esplicito"],
    ["10.4", "LimitRequestBody ≤ 102400", "mod", "assente: predefinito 0 = nessun limite"],
  ]);
{
  const s = capSlide("10", "Limiti sulle richieste (10.1-10.4)",
    "Le quattro direttive sono a livello di server in httpd.conf. Se un limite viene superato, Apache scarta la richiesta prima che arrivi a chi la elaborerebbe, con i codici in tabella. La prova: head -c 200000 /dev/zero produce 200000 byte a zero, che curl invia con POST come corpo della richiesta, leggendolo dallo standard input con --data-binary @-. -o /dev/null scarta la pagina e -w stampa solo il codice di risposta. Un POST da 200 KB prima era accettato, ora riceve 413; uno da 50 KB passa ancora. Il limite di 100 KB vale anche per il caricamento di file: un sito con upload lo alzerebbe solo nella cartella che li riceve.");
  const data = [[head("Direttiva"), head("Limite"), head("Se superato")]];
  [["LimitRequestLine 8190", "prima riga ≤ 8190 byte", "414"], ["LimitRequestFields 100", "al massimo 100 header", "400"], ["LimitRequestFieldSize 8190", "ogni header ≤ 8190 byte", "400"], ["LimitRequestBody 102400", "corpo ≤ 100 KB", "413"]].forEach(([d, l, r], i) =>
    data.push([cell(d, { fontFace: MONO, fontSize: 13, color: i === 3 ? C.accent1 : C.text2, bold: i === 3 }), cell(l, { fontSize: 14 }), cell(r, { bold: true, color: C.accent4, align: "center", fontSize: 15 })]));
  s.addTable(data, tableOpts(0.6, 1.5, 7.6, [3.5, 2.8, 1.3], 0.6));
  perche(s, 0.6, 4.75, 7.6, 1.9, "Senza limite sul corpo un client può inviare gigabyte di dati: si esaurisce la memoria o si sfrutta un errore di un modulo che non si aspetta dati così grandi.");
  confronto(s, 8.6, 1.9, 4.1, [["POST 200 KB", "200", "413"], ["POST 50 KB", "200", "200"]], { lw: 1.6, rh: 0.6, gap: 0.15, fs: 17 });
  const K = C.accent6;
  term(s, 8.6, 3.45, 4.1, 3.2, [
    [{ text: "# corpo di 200 KB inviato con POST", color: K }],
    [{ text: "$ ", color: C.accent2 }, { text: "head -c 200000 /dev/zero | \\" }],
    "  curl -s --cacert client/root_ca.crt \\",
    "  --ssl-revoke-best-effort \\",
    "  -X POST --data-binary @- \\",
    "  -o /dev/null -w '%{http_code}\\n' \\",
    "  https://localhost:8443/index.html",
    [{ text: "413", color: C.accent3, bold: true }],
  ], { size: 10.5 });
}

// ---------------- Capitoli 11-12 ----------------
pres.addSection({ title: CAPSEC["11-12"] });
{
  const s = content(CAPSEC["11-12"], "Capitoli 11-12 – SELinux e AppArmor",
    "SELinux e AppArmor sono meccanismi del sistema operativo che confinano un processo: anche se Apache venisse compromesso, potrebbe accedere solo ai file previsti dal suo profilo. Le sette raccomandazioni sono tutte di Level 2. docker info mostra le opzioni di sicurezza e il kernel: è quello della macchina virtuale WSL2 di Docker Desktop e c'è solo seccomp. Nel container, il file /sys/module/apparmor/parameters/enabled vale N, cioè AppArmor non attivo; in /proc/1/status Seccomp 2 indica il filtro seccomp attivo e CapEff le capabilities ridotte. I capitoli non sono quindi applicabili. Un confinamento analogo è dato dal container: namespace, filtro seccomp, capabilities ridotte, utente non root e cartelle in sola lettura. Su un server di produzione si applicherebbero i profili del CIS.");
  txt(s, "Meccanismi del sistema operativo che confinano Apache: anche compromesso, accede solo ai file previsti dal suo profilo.", { x: 0.6, y: 1.25, w: 12.1, h: 0.6, fontSize: 15, color: C.accent5, italic: true, valign: "middle" });
  chip(s, 0.6, 1.95, 3.2, "7 non applicate (Level 2)", C.accent5, C.background1, 13);
  const data = [[head("CIS"), head("Raccomandazioni"), head("Esito")]];
  [["11.1-11.4", "SELinux attivo, in modalità enforcing, con il profilo di Apache"], ["12.1-12.3", "AppArmor attivo, con un profilo per Apache in modalità enforce"]].forEach(([c, r]) =>
    data.push([cell(c, { bold: true, color: C.background1, fill: { color: C.accent5 }, align: "center" }), cell(r), cell("non disponibile in Docker Desktop", { color: C.accent5, bold: true })]));
  s.addTable(data, tableOpts(0.6, 2.5, 7.8, [1.3, 4.2, 2.3], 0.5));
  const K = C.accent6;
  term(s, 0.6, 4.15, 7.8, 2.5, [
    [{ text: "$ ", color: C.accent2 }, { text: "docker info --format '{{.SecurityOptions}} {{.KernelVersion}}'" }],
    [{ text: "[name=seccomp,profile=builtin name=cgroupns] 6.6.87.2-microsoft-standard-WSL2", color: K }],
    [{ text: "$ ", color: C.accent2 }, { text: "MSYS_NO_PATHCONV=1 docker exec apache-hw3 sh -c \\" }],
    "    'cat /sys/module/apparmor/parameters/enabled; grep -E \"^Seccomp|^CapEff\" /proc/1/status'",
    [{ text: "N", color: C.accent4, bold: true }, { text: "                        # AppArmor non attivo", color: K }],
    [{ text: "CapEff:  00000000a80425fb" }, { text: "  # capabilities ridotte", color: K }],
    [{ text: "Seccomp: 2", color: C.accent3, bold: true }, { text: "                # filtro seccomp attivo", color: K }],
  ], { size: 10 });
  card(s, 8.75, 2.5, 3.95, 4.15, { fill: C.text2 });
  txt(s, "Controlli equivalenti", { x: 9.0, y: 2.7, w: 3.5, h: 0.4, fontSize: 17, bold: true, color: C.accent2, fontFace: THEME.headFontFace });
  txt(s, [
    { text: "namespace: il container vede solo i suoi processi e file", options: { bullet: true, breakLine: true } },
    { text: "seccomp e capabilities ridotte", options: { bullet: true, breakLine: true } },
    { text: "processi figli come utente apache (cap. 3)", options: { bullet: true, breakLine: true } },
    { text: "configurazione in sola lettura, chiave solo per root", options: { bullet: true } },
  ], { x: 9.0, y: 3.2, w: 3.55, h: 3.3, fontSize: 14, color: C.background1, paraSpaceAfter: 6 });
}

// ---------------- Riepilogo dell'hardening ----------------
pres.addSection({ title: SECRIEP });
{
  const s = content(SECRIEP, "Cosa non è stato modificato, e perché",
    "Non tutte le raccomandazioni si applicano a un laboratorio in Docker su Windows, e per ognuna non applicata abbiamo scritto il motivo. Il certificato è emesso dalla CA privata dell'HW1: va bene per il laboratorio, in produzione servirebbe una CA pubblica. OCSP stapling richiede un servizio OCSP che la nostra PKI non ha. La 5.15 è coperta dalla pubblicazione delle porte solo su 127.0.0.1. Syslog richiede un server di log che nel laboratorio non c'è. Patch e ModSecurity riguardano la versione vulnerabile e sono trattati nella sezione sulle vulnerabilità. SELinux e AppArmor non sono disponibili in Docker Desktop: l'isolamento è dato dal container. Inoltre 32 raccomandazioni erano già soddisfatte dai valori predefiniti, senza bisogno di modifiche.");
  const rows = [
    ["3.13", "cartelle scrivibili per le applicazioni", "na", "nessuna applicazione con cartelle scrivibili"],
    ["5.15", "Listen con indirizzo IP", "eq", "nel container l'IP cambia; porte pubblicate solo su 127.0.0.1"],
    ["6.2", "errori a syslog", "na", "nessun server syslog nel laboratorio"],
    ["6.5", "patch applicate", "dopo", "versione vulnerabile voluta: aggiornamento nella sezione 3"],
    ["6.6", "ModSecurity", "dopo", "non incluso nell'immagine: valutato nella sezione 3"],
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
  const s = content(SECRIEP, "Riepilogo dell'hardening",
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
// SEZIONE 3 – VULNERABILITÀ: le slide vanno inserite qui
// (pres.addSection + section(..., 3, ...) come le sezioni precedenti)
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
