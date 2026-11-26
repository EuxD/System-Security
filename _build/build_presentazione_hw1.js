// Genera HW1/Presentazione_HW1.pptx
// Uso: NODE_PATH=<node_modules con pptxgenjs> APPLY_THEME=<percorso di apply_theme.js> node build_presentazione_hw1.js
const path = require("path");
const pptxgen = require("pptxgenjs");
const { applyTheme } = require(process.env.APPLY_THEME);

const OUT = path.resolve(__dirname, "..", "HW1", "Presentazione_HW1.pptx");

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
pres.title = "HW1 – OpenSSL";
pres.author = "Studente";
pres.theme = { headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace };
const C = pres.SchemeColor;
const W = 13.333, H = 7.5;
const MONO = "Consolas";

// ---------------- Layout ----------------
pres.defineSlideMaster({
  title: "TITOLO",
  background: { color: C.text2 },
  objects: [
    { placeholder: { options: { name: "title", type: "title", x: 0.8, y: 2.2, w: 11.7, h: 1.4, fontSize: 54, bold: true, color: C.background1, fontFace: THEME.headFontFace, valign: "bottom", align: "left", margin: 0 }, text: "" } },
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
    { text: { text: "HW1 – OpenSSL · System Security 2026", options: { x: 0.6, y: 6.98, w: 6, h: 0.3, fontSize: 10, color: C.accent5, margin: 0 } } },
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
  txt(s, big, { x, y, w, h: 0.9, fontSize: 44, bold: true, color, fontFace: THEME.headFontFace, valign: "bottom" });
  txt(s, small, { x, y: y + 0.95, w, h: 0.7, fontSize: 14, color: C.accent5 });
}
function chip(s, x, y, w, label, fill = C.accent1, color = C.background1) {
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h: 0.42, rectRadius: 0.21, fill: { color: fill }, line: { color: fill }, objectName: id("chip") });
  txt(s, label, { x, y, w, h: 0.42, fontSize: 14, bold: true, color, align: "center", valign: "middle" });
}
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

// =====================================================================
// INTRODUZIONE
// =====================================================================
pres.addSection({ title: "Introduzione" });
{
  const s = pres.addSlide({ masterName: "TITOLO", sectionTitle: "Introduzione" });
  s.addText("HW1 – OpenSSL", { placeholder: "title" });
  s.addText("Crittografia simmetrica e asimmetrica, certificati X.509 v3 e conservazione della chiave privata", { placeholder: "body" });
  txt(s, "System Security · Homework 2026 · [Nome Cognome]", { x: 0.8, y: 6.3, w: 11.7, h: 0.4, fontSize: 16, color: C.accent6 });
  s.addNotes("Presentazione del primo homework: uso di OpenSSL da riga di comando per generare chiavi simmetriche e asimmetriche, cifrare e firmare file, costruire una catena di certificati X.509 v3 e conservare la chiave privata in formato PKCS#12 e nel keystore Java. Tutti i comandi sono stati eseguiti realmente; gli output sono riportati nella relazione.");
}
{
  const s = content("Introduzione", "Cosa chiede l'homework",
    "Il PDF del corso chiede quattro cose per OpenSSL: (1) generare chiavi simmetriche e usarle con diversi algoritmi; (2) generare chiavi asimmetriche e usarle per cifrare e firmare; (3) generare certificati X.509 v3 e una catena di certificati; (4) conservare la chiave privata in PKCS#12 e con keytool. La parte su Vault è rimandata all'HW5, come indicato nel PDF ('successivamente'). La presentazione segue questi quattro blocchi.");
  const items = [
    ["1", "Chiavi simmetriche", "3DES e AES, modalità ECB, CBC e CTR, chiavi derivate da password con PBKDF2"],
    ["2", "Chiavi asimmetriche", "RSA: cifratura, firma digitale e cifratura ibrida RSA + AES"],
    ["3", "Certificati X.509 v3", "Root CA → CA Intermedia → certificato del server, verifica della catena"],
    ["4", "Keystore", "PKCS#12 con OpenSSL, keytool, conversione JKS e truststore"],
  ];
  const cw = 2.85, gap = 0.233, y = 1.75;
  items.forEach(([num, head, body], i) => {
    const x = 0.6 + i * (cw + gap);
    card(s, x, y, cw, 3.6, { shadow: true });
    circle(s, x + 0.3, y + 0.35, 0.75, num, C.accent1, C.background1, 24);
    txt(s, head, { x: x + 0.3, y: y + 1.35, w: cw - 0.6, h: 0.8, fontSize: 20, bold: true, color: C.text2, fontFace: THEME.headFontFace });
    txt(s, body, { x: x + 0.3, y: y + 2.2, w: cw - 0.6, h: 1.3, fontSize: 16, color: C.text1 });
  });
  txt(s, "Ambiente: Windows 11 · Git Bash (MINGW64) · OpenSSL 3.5.3 · JDK 21 (keytool)", { x: 0.6, y: 5.75, w: 12.1, h: 0.4, fontSize: 15, color: C.accent5 });
}
{
  const s = content("Introduzione", "OpenSSL in breve",
    "OpenSSL è sia una libreria crittografica in C (usata da Apache, Nginx, curl, Python...) sia un programma da riga di comando. Ogni comando ha la forma 'openssl sottocomando opzioni'. In OpenSSL 3 gli algoritmi sono organizzati in provider: 'default' contiene quelli accettabili, 'legacy' quelli obsoleti come DES e RC4, 'fips' solo quelli certificati FIPS 140. Su Git Bash va impostato MSYS_NO_PATHCONV=1, altrimenti i nomi dei certificati come /C=IT/CN=... vengono scambiati per percorsi Windows.");
  term(s, 0.6, 1.55, 6.3, 0.75, [[{ text: "$ ", color: C.accent2 }, { text: "openssl <sottocomando> [opzioni]" }]], { size: 18, valign: "middle" });
  const rows = [
    ["rand", "byte casuali (chiavi, IV)"], ["enc", "cifratura simmetrica"], ["dgst", "hash e firme"],
    ["genpkey · pkey · pkeyutl", "chiavi asimmetriche"], ["req · x509", "CSR e certificati"], ["pkcs12", "archivi .p12"],
  ];
  s.addTable(rows.map(([a, b]) => [
    { text: a, options: { fontFace: MONO, fontSize: 15, color: C.text2, bold: true } },
    { text: b, options: { fontSize: 15, color: C.text1 } },
  ]), { x: 0.6, y: 2.55, w: 6.3, colW: [3.3, 3.0], rowH: 0.55, border: { type: "solid", pt: 0.75, color: HEX.accent6 }, fill: { color: C.background1 }, margin: [0, 0.12, 0, 0.12], valign: "middle", objectName: id("tabella") });
  const facts = [
    ["Libreria + CLI", "La stessa libreria usata dai web server per l'HTTPS"],
    ["Provider", "default · legacy (DES, RC4…) · fips: \"secure by default\""],
    ["Git Bash", "export MSYS_NO_PATHCONV=1 per i nomi /C=IT/CN=…"],
  ];
  facts.forEach(([h, b], i) => {
    const y = 1.55 + i * 1.6;
    card(s, 7.4, y, 5.3, 1.35);
    txt(s, h, { x: 7.7, y: y + 0.2, w: 4.8, h: 0.45, fontSize: 19, bold: true, color: C.accent1, fontFace: THEME.headFontFace });
    txt(s, b, { x: 7.7, y: y + 0.7, w: 4.8, h: 0.55, fontSize: 15 });
  });
}

// =====================================================================
// 1. SIMMETRICA
// =====================================================================
pres.addSection({ title: "Crittografia simmetrica" });
section("Crittografia simmetrica", 1, "Crittografia simmetrica", "3DES, modalità operative, PBKDF2 e AES",
  "Nella crittografia simmetrica mittente e destinatario condividono la stessa chiave. Partiamo da 3DES, l'ultimo argomento visto a teoria, e confrontiamo poi con AES come estensione.");
{
  const s = content("Crittografia simmetrica", "3DES: tre passaggi di DES",
    "DES ha blocchi da 64 bit e chiave da 56 bit: oggi si rompe per forza bruta (EFF Deep Crack, 1998, circa 56 ore). 3DES applica DES tre volte in modalità EDE: cifra con K1, decifra con K2, cifra con K3. La chiave totale è di 24 byte, ma la sicurezza effettiva è di circa 112 bit per l'attacco meet-in-the-middle. La struttura E-D-E serve alla retrocompatibilità: con K1 = K2 = K3 il risultato è un DES singolo. Il blocco resta da 64 bit, quindi l'IV è di 8 byte. Il NIST (SP 800-131A Rev.2) non lo ammette più per cifrare nuovi dati dal 2024.");
  const y = 1.9, bw = 1.9, bh = 1.1;
  const xs = [0.6, 2.9, 5.6, 8.3, 11.0];
  txt(s, "P", { x: xs[0], y, w: 1.6, h: bh, fontSize: 30, bold: true, color: C.text2, align: "center", valign: "middle", fontFace: THEME.headFontFace });
  [["E", "K1", C.accent1], ["D", "K2", C.accent5], ["E", "K3", C.accent1]].forEach(([op, k, col], i) => {
    const x = xs[i + 1];
    card(s, x, y, bw, bh, { fill: col });
    txt(s, [{ text: op, options: { fontSize: 30, bold: true, breakLine: true } }, { text: "DES con " + k, options: { fontSize: 14 } }],
      { x, y, w: bw, h: bh, color: C.background1, align: "center", valign: "middle" });
  });
  txt(s, "C", { x: xs[4], y, w: 1.6, h: bh, fontSize: 30, bold: true, color: C.text2, align: "center", valign: "middle", fontFace: THEME.headFontFace });
  [[2.1, 2.9], [4.8, 5.6], [7.5, 8.3], [10.2, 11.0]].forEach(([a, b]) => arrow(s, a + 0.05, y + bh / 2, b - 0.1, y + bh / 2));
  txt(s, "C = E_K3( D_K2( E_K1(P) ) )", { x: 0.6, y: 3.25, w: 12.1, h: 0.5, fontSize: 20, fontFace: MONO, color: C.text2, align: "center" });
  stat(s, 0.9, 4.2, 3.6, "64 bit", "blocco (IV da 8 byte)");
  stat(s, 4.85, 4.2, 3.6, "24 byte", "chiave K1‖K2‖K3 (48 caratteri hex)");
  stat(s, 8.8, 4.2, 3.9, "112 bit", "sicurezza effettiva (meet-in-the-middle)", C.accent2);
}
{
  const s = content("Crittografia simmetrica", "Cifrare un file con 3DES",
    "Chiave e IV si generano con openssl rand, che usa un generatore crittograficamente sicuro. Con -K (maiuscolo) si passa la chiave in esadecimale; -k minuscolo indica invece una password. Il file cifrato è più grande perché 3DES lavora su blocchi interi da 8 byte: 68 byte sono 8 blocchi più 4 byte, quindi il padding PKCS#7 aggiunge quattro byte di valore 04. Se il file fosse già un multiplo di 8 verrebbe aggiunto un blocco intero di padding, altrimenti in decifratura non si potrebbe distinguere il padding dai dati.");
  term(s, 0.6, 1.5, 7.6, 4.9, [
    [{ text: "# chiave (24 byte) e IV (8 byte)", color: C.accent6 }],
    [{ text: "$ ", color: C.accent2 }, { text: "openssl rand -hex 24 > 3des.key" }],
    [{ text: "$ ", color: C.accent2 }, { text: "openssl rand -hex 8 > 3des.iv" }],
    "",
    [{ text: "# cifratura e decifratura", color: C.accent6 }],
    [{ text: "$ ", color: C.accent2 }, { text: "openssl enc -des-ede3-cbc -in plain.txt" }],
    "    -out cipher_3des.bin -K $(cat 3des.key) -iv $(cat 3des.iv)",
    [{ text: "$ ", color: C.accent2 }, { text: "openssl enc -d -des-ede3-cbc ..." }],
    "",
    [{ text: "$ ", color: C.accent2 }, { text: "diff plain.txt decrypted.txt && echo OK" }],
    [{ text: "OK, identici", color: "8FD3B6" }],
  ], { size: 15 });
  card(s, 8.6, 1.5, 4.1, 4.9);
  txt(s, "Padding PKCS#7", { x: 8.9, y: 1.75, w: 3.5, h: 0.45, fontSize: 20, bold: true, color: C.text2, fontFace: THEME.headFontFace });
  txt(s, "68 → 72", { x: 8.9, y: 2.3, w: 3.5, h: 1.0, fontSize: 48, bold: true, color: C.accent1, fontFace: THEME.headFontFace });
  txt(s, "byte: file in chiaro → file cifrato", { x: 8.9, y: 3.3, w: 3.5, h: 0.4, fontSize: 14, color: C.accent5 });
  txt(s, [
    { text: "68 = 8 × 8 + 4", options: { bullet: true, breakLine: true } },
    { text: "mancano 4 byte: si aggiungono quattro byte 04", options: { bullet: true, breakLine: true } },
    { text: "file già multiplo di 8: si aggiunge un blocco intero", options: { bullet: true } },
  ], { x: 8.9, y: 3.9, w: 3.6, h: 2.3, fontSize: 15, paraSpaceAfter: 6 });
}
{
  const s = content("Crittografia simmetrica", "ECB contro CBC: stesso input, 4 blocchi uguali",
    "Il file contiene 32 lettere A, cioè 4 blocchi identici da 8 byte. In ECB ogni blocco viene cifrato da solo: stesso blocco in chiaro e stessa chiave danno lo stesso blocco cifrato, quindi chi osserva vede la struttura del messaggio (esempio famoso: il pinguino di Linux cifrato in ECB). In CBC ogni blocco viene messo in XOR con il blocco cifrato precedente prima di cifrarlo, quindi blocchi uguali producono uscite diverse. L'ultimo blocco, diverso in entrambi i casi, è la cifratura del blocco di padding: 32 è multiplo di 8. Lo stesso esperimento con AES dà lo stesso schema: il problema è della modalità, non dell'algoritmo.");
  const hl = C.accent2;
  txt(s, "ECB", { x: 0.6, y: 1.5, w: 5.9, h: 0.5, fontSize: 24, bold: true, color: C.accent4, fontFace: THEME.headFontFace });
  term(s, 0.6, 2.05, 5.9, 1.45, [
    [{ text: "678c9d5ac989e582 678c9d5ac989e582", color: hl, bold: true }],
    [{ text: "678c9d5ac989e582 678c9d5ac989e582", color: hl, bold: true }],
    [{ text: "5ebb886cf699d6df", color: C.accent6 }, { text: "   ← padding", color: C.accent6 }],
  ], { size: 16 });
  txt(s, "CBC", { x: 6.85, y: 1.5, w: 5.9, h: 0.5, fontSize: 24, bold: true, color: C.accent3, fontFace: THEME.headFontFace });
  term(s, 6.85, 2.05, 5.85, 1.45, [
    "17b30ffb6f49bb4e cdbeafef83225981",
    "5ebef4bc0f5f787e a74337eb07011f83",
    [{ text: "0192ccfd94477d3f", color: C.accent6 }, { text: "   ← padding", color: C.accent6 }],
  ], { size: 16 });
  txt(s, "C_i = E_K(P_i)", { x: 0.6, y: 3.75, w: 5.9, h: 0.45, fontSize: 18, fontFace: MONO, color: C.text2 });
  txt(s, "C_i = E_K(P_i ⊕ C_i-1),  C_0 = IV", { x: 6.85, y: 3.75, w: 5.9, h: 0.45, fontSize: 18, fontFace: MONO, color: C.text2 });
  card(s, 0.6, 4.55, 12.1, 1.75, { fill: C.background2 });
  txt(s, [
    { text: "ECB è deterministico: ", options: { bold: true } },
    { text: "blocchi uguali → cifrati uguali. Non svela la chiave, ma svela la struttura del messaggio e permette di spostare o sostituire blocchi.", options: { breakLine: true } },
    { text: "Con AES l'esperimento dà lo stesso schema: ", options: { bold: true } },
    { text: "la debolezza è della modalità, non dell'algoritmo." },
  ], { x: 0.9, y: 4.75, w: 11.5, h: 1.4, fontSize: 17, paraSpaceAfter: 8 });
}
{
  const s = content("Crittografia simmetrica", "Tre esperimenti sulla sicurezza",
    "Primo esperimento: in decifratura CBC il primo blocco è D(C1) XOR IV. Cambiando un bit dell'IV cambia esattamente lo stesso bit del testo in chiaro: 'w' (0x77) diventa 'v' (0x76). Un attaccante può quindi modificare il messaggio in modo controllato senza conoscere la chiave: CBC dà riservatezza ma non integrità. Secondo: con una chiave troppo corta OpenSSL dà solo un avviso e completa con zeri; K2 e K3 diventano uguali e si annullano, quindi il 3DES degenera in un DES singolo con 40 bit non nulli. Lo dimostra cmp, che trova i due file identici. Terzo: con una chiave sbagliata l'unico controllo è il padding; in circa 1 caso su 256 il padding risulta valido per caso e non c'è errore. Un server che rivela se il padding è valido è vulnerabile al padding oracle attack (Vaudenay, 2002). Per l'integrità servono un MAC o una modalità AEAD come GCM.");
  const cards = [
    ["Bit-flipping sull'IV", "1 bit dell'IV → 1 bit del testo", "La pass", "w", "v", "ord per il primo homework…", "CBC protegge la riservatezza, non l'integrità"],
    ["Chiave troppo corta", "-K 0123456789 → completata con zeri", null, null, null, "K2 = K3 = 0 → si annullano: il 3DES diventa DES singolo (cmp: IDENTICI)", "Le chiavi si generano sempre con openssl rand"],
    ["Chiave sbagliata", "l'unico controllo è il padding", null, null, null, "bad decrypt quasi sempre, ma in ~1 caso su 256 nessun errore", "Rischio di padding oracle: servono MAC o AEAD"],
  ];
  const cw = 3.85, gap = 0.275;
  cards.forEach(([head, sub, a, wch, vch, rest, lesson], i) => {
    const x = 0.6 + i * (cw + gap), y = 1.55;
    card(s, x, y, cw, 4.9, { shadow: true, fill: C.background1, line: HEX.accent6 });
    circle(s, x + 0.3, y + 0.3, 0.65, String(i + 1), C.accent4, C.background1, 20);
    txt(s, head, { x: x + 1.1, y: y + 0.3, w: cw - 1.3, h: 0.65, fontSize: 19, bold: true, color: C.text2, valign: "middle", fontFace: THEME.headFontFace });
    txt(s, sub, { x: x + 0.3, y: y + 1.15, w: cw - 0.6, h: 0.6, fontSize: 14, color: C.accent5, fontFace: MONO });
    if (a) {
      txt(s, [{ text: a }, { text: vch, options: { color: C.accent4, bold: true } }, { text: rest }],
        { x: x + 0.3, y: y + 1.9, w: cw - 0.6, h: 1.3, fontSize: 16, fontFace: MONO, color: C.text1 });
    } else {
      txt(s, rest, { x: x + 0.3, y: y + 1.9, w: cw - 0.6, h: 1.4, fontSize: 16, color: C.text1 });
    }
    card(s, x + 0.25, y + 3.55, cw - 0.5, 1.1, { fill: C.background2 });
    txt(s, lesson, { x: x + 0.45, y: y + 3.6, w: cw - 0.9, h: 1.0, fontSize: 14, bold: true, color: C.text2, valign: "middle" });
  });
}
{
  const s = content("Crittografia simmetrica", "Da password a chiave: PBKDF2",
    "Una password non è una chiave: è corta e prevedibile. PBKDF2 ne deriva chiave e IV applicando HMAC-SHA256 molte volte, con un salt casuale. Il salt non è segreto, viene salvato in chiaro dopo la stringa Salted__: serve a far sì che la stessa password dia chiavi diverse e a impedire le tabelle precalcolate. Il numero di iterazioni invece non è salvato nel file, e va ricordato: senza -iter OpenSSL usa 10.000 iterazioni e la decifratura fallisce. Misura sul mio PC: circa 0,2 microsecondi per iterazione. Con 1 iterazione un attaccante prova circa 5 milioni di password al secondo per core, con 600.000 iterazioni (valore OWASP) circa 8. Limite: le GPU vanno molto più veloci e una password debole resta debole; oggi si preferiscono KDF memory-hard come Argon2. La vecchia derivazione EVP_BytesToKey (senza -pbkdf2) usa una sola iterazione e OpenSSL la segnala come deprecata.");
  term(s, 0.6, 1.5, 12.1, 0.8, [[{ text: "chiave ‖ IV = PBKDF2( password, salt, iterazioni, HMAC-SHA256 )" }]], { size: 20, valign: "middle" });
  txt(s, "Formato del file prodotto da openssl enc -pbkdf2", { x: 0.6, y: 2.6, w: 6.5, h: 0.4, fontSize: 16, bold: true, color: C.text2 });
  const blocks = [["Salted__", "8 byte fissi", 2.0, C.accent5], ["salt", "8 byte casuali, in chiaro", 2.0, C.accent2], ["testo cifrato", "…", 2.5, C.accent1]];
  let bx = 0.6;
  blocks.forEach(([lab, sub, w, col]) => {
    card(s, bx, 3.1, w - 0.08, 0.8, { fill: col });
    txt(s, lab, { x: bx, y: 3.1, w: w - 0.08, h: 0.8, fontSize: 16, bold: true, color: C.background1, align: "center", valign: "middle", fontFace: MONO });
    txt(s, sub, { x: bx, y: 3.95, w: w - 0.08, h: 0.5, fontSize: 12, color: C.accent5, align: "center" });
    bx += w;
  });
  txt(s, [
    { text: "Il salt non è segreto: rende unica la chiave e blocca le tabelle precalcolate", options: { bullet: true, breakLine: true } },
    { text: "Iterazioni e algoritmo non sono nel file: senza -iter 600000 → bad decrypt", options: { bullet: true, breakLine: true } },
    { text: "Senza -pbkdf2: EVP_BytesToKey, 1 iterazione, deprecato", options: { bullet: true } },
  ], { x: 0.6, y: 4.65, w: 6.6, h: 1.9, fontSize: 15, paraSpaceAfter: 6 });
  card(s, 7.6, 2.6, 5.1, 3.95);
  txt(s, "Tentativi al secondo (1 core)", { x: 7.9, y: 2.8, w: 4.5, h: 0.4, fontSize: 16, bold: true, color: C.text2 });
  stat(s, 7.9, 3.25, 4.5, "~5.000.000", "con 1 iterazione", C.accent4);
  stat(s, 7.9, 4.85, 4.5, "~8", "con 600.000 iterazioni (OWASP)", C.accent3);
}
{
  const s = content("Crittografia simmetrica", "Extra: AES a confronto con 3DES",
    "AES (FIPS 197, 2001) ha blocchi da 128 bit e chiavi da 128, 192 o 256 bit; è una rete a sostituzione e permutazione, mentre DES è una rete di Feistel. Misurato con openssl speed sul mio PC, AES-256-CBC cifra circa 713 MB/s contro i 22 MB/s di 3DES: circa 32 volte più veloce, grazie alle istruzioni hardware AES-NI e ai soli 14 round contro i 48 di 3DES. Con blocchi da 128 bit non c'è il problema Sweet32 (collisioni dopo circa 32 GB con blocchi da 64 bit). Abbiamo provato anche CTR: AES cifra un contatore e il risultato va in XOR con il messaggio, quindi non serve padding e il file cifrato ha la stessa lunghezza; l'IV però non va mai riusato con la stessa chiave. GCM è AEAD (cifra e autentica con un tag), ma openssl enc non lo supporta: lo useremo in Java e in TLS.");
  s.addChart(pres.charts.BAR, [{ name: "MB/s", labels: ["3DES-CBC", "AES-256-CBC"], values: [22, 713] }], {
    x: 0.6, y: 1.5, w: 6.4, h: 4.9, barDir: "bar", chartColors: [HEX.accent5, HEX.accent1],
    showTitle: true, title: "Throughput misurato con openssl speed (MB/s)", titleFontSize: 15, titleColor: HEX.dk2, titleFontFace: "+mn-lt",
    showValue: true, dataLabelPosition: "outEnd", dataLabelFontSize: 16, dataLabelFontBold: true, dataLabelColor: HEX.dk2, dataLabelFontFace: "+mn-lt",
    catAxisLabelColor: HEX.dk2, catAxisLabelFontSize: 15, catAxisLabelFontFace: "+mn-lt", valAxisHidden: true,
    valGridLine: { style: "none" }, catGridLine: { style: "none" }, showLegend: false, barGapWidthPct: 60, objectName: id("grafico"),
  });
  const rows = [
    ["", "3DES", "AES-256"],
    ["Blocco", "64 bit", "128 bit"],
    ["Chiave", "~112 bit effettivi", "256 bit"],
    ["Round", "48", "14"],
    ["Sweet32", "dopo ~32 GB", "non rilevante"],
    ["NIST", "dismesso (2024)", "raccomandato"],
  ];
  s.addTable(rows.map((r, i) => r.map((c, j) => ({ text: c, options: {
    bold: i === 0 || j === 0, color: i === 0 ? C.background1 : C.text1, fill: { color: i === 0 ? C.text2 : C.background1 }, fontSize: 15 } }))),
  { x: 7.4, y: 1.5, w: 5.3, colW: [1.4, 2.0, 1.9], rowH: 0.5, border: { type: "solid", pt: 0.75, color: HEX.accent6 }, margin: [0, 0.1, 0, 0.1], valign: "middle", objectName: id("tabella") });
  chip(s, 7.4, 4.75, 2.55, "CTR: niente padding", C.accent1);
  chip(s, 10.15, 4.75, 2.55, "GCM: cifra e autentica", C.accent3);
  txt(s, "AES circa 32 volte più veloce grazie ad AES-NI; GCM non è supportato da openssl enc", { x: 7.4, y: 5.35, w: 5.3, h: 1.0, fontSize: 14, color: C.accent5 });
}

// =====================================================================
// 2. ASIMMETRICA
// =====================================================================
pres.addSection({ title: "Crittografia asimmetrica" });
section("Crittografia asimmetrica", 2, "Crittografia asimmetrica", "RSA: cifratura, firma digitale e cifratura ibrida",
  "Nella crittografia asimmetrica ogni utente ha una coppia di chiavi: la pubblica si distribuisce a tutti, la privata resta segreta. Non serve quindi condividere un segreto in anticipo.");
{
  const s = content("Crittografia asimmetrica", "RSA: una coppia di chiavi",
    "La chiave pubblica è formata dal modulo n e dall'esponente e; la privata contiene d e i due primi p e q. La sicurezza si basa sulla difficoltà di fattorizzare n = p·q. L'esponente pubblico standard è 65537: è primo e ha solo due bit a 1, quindi cifratura e verifica sono veloci. Con chiavi da 2048 bit il testo cifrato è sempre di 256 byte, qualunque sia la lunghezza del messaggio. Con il padding PKCS#1 v1.5 si cifrano al massimo 256 - 11 = 245 byte: per questo RSA si usa per cifrare chiavi, non file. Per la relazione: NIST SP 800-57 associa 2048 bit a 112 bit di sicurezza e 3072 bit a 128.");
  term(s, 0.6, 1.5, 12.1, 1.05, [
    [{ text: "$ ", color: C.accent2 }, { text: "openssl genpkey -algorithm RSA -pkeyopt rsa_keygen_bits:2048 -out rsa_priv.pem" }],
    [{ text: "$ ", color: C.accent2 }, { text: "openssl pkey -in rsa_priv.pem -pubout -out rsa_pub.pem" }],
  ], { size: 15, valign: "middle" });
  const keys = [
    ["Chiave pubblica", "(n, e)", "Si distribuisce a tutti", ["cifrare un messaggio per il proprietario", "verificare le sue firme"], C.accent1],
    ["Chiave privata", "(d, p, q)", "Resta solo al proprietario", ["decifrare", "firmare"], C.accent4],
  ];
  keys.forEach(([h, math, sub, uses, col], i) => {
    const x = 0.6 + i * 4.1, y = 2.85;
    card(s, x, y, 3.85, 3.6, { fill: C.background1, line: HEX.accent6, shadow: true });
    circle(s, x + 0.3, y + 0.3, 0.6, i === 0 ? "+" : "−", col, C.background1, 26);
    txt(s, h, { x: x + 1.05, y: y + 0.3, w: 2.6, h: 0.6, fontSize: 20, bold: true, color: C.text2, valign: "middle", fontFace: THEME.headFontFace });
    txt(s, math, { x: x + 0.3, y: y + 1.1, w: 3.3, h: 0.45, fontSize: 18, fontFace: MONO, color: col, bold: true });
    txt(s, sub, { x: x + 0.3, y: y + 1.6, w: 3.3, h: 0.4, fontSize: 14, color: C.accent5 });
    txt(s, uses.map((u, j) => ({ text: u, options: { bullet: true, breakLine: j < uses.length - 1 } })), { x: x + 0.3, y: y + 2.15, w: 3.3, h: 1.3, fontSize: 15, paraSpaceAfter: 6 });
  });
  stat(s, 9.0, 2.85, 3.7, "n = p · q", "2048 bit; e = 65537");
  stat(s, 9.0, 4.55, 3.7, "256 / 245", "byte cifrati / byte massimi cifrabili", C.accent2);
}
{
  const s = content("Crittografia asimmetrica", "Cifrare e firmare con RSA",
    "Per la riservatezza si cifra con la chiave pubblica del destinatario: solo lui, con la privata, può decifrare. Per la firma si fa l'inverso: si calcola l'hash SHA-256 del documento e lo si elabora con la chiave privata; chiunque può verificarlo con la pubblica. Dopo aver aggiunto una sola riga al file, la verifica dà 'Verification failure'. La firma garantisce integrità, autenticità e non ripudio: a differenza di un HMAC, la chiave privata è solo del firmatario. Non garantisce la riservatezza: il documento resta leggibile.");
  const flows = [
    ["Riservatezza", [["msg.txt", C.background2, C.text2], ["cifra con la PUBBLICA", C.accent1, C.background1], ["msg.enc", C.background2, C.text2], ["decifra con la PRIVATA", C.accent4, C.background1]],
      [[{ text: "$ ", color: C.accent2 }, { text: "openssl pkeyutl -encrypt -pubin -inkey rsa_pub.pem ..." }]]],
    ["Firma digitale", [["SHA-256(msg)", C.background2, C.text2], ["firma con la PRIVATA", C.accent4, C.background1], ["msg.sig", C.background2, C.text2], ["verifica con la PUBBLICA", C.accent1, C.background1]],
      [[{ text: "$ ", color: C.accent2 }, { text: "openssl dgst -sha256 -sign rsa_priv.pem -out msg.sig msg.txt" }]]],
  ];
  flows.forEach(([head, boxes, cmd], r) => {
    const y = 1.5 + r * 2.15;
    txt(s, head, { x: 0.6, y, w: 4, h: 0.45, fontSize: 20, bold: true, color: C.text2, fontFace: THEME.headFontFace });
    const bw = 2.6, gap = 0.55;
    boxes.forEach(([lab, fill, col], i) => {
      const x = 0.6 + i * (bw + gap);
      card(s, x, y + 0.55, bw, 0.75, { fill });
      txt(s, lab, { x, y: y + 0.55, w: bw, h: 0.75, fontSize: 15, bold: true, color: col, align: "center", valign: "middle" });
      if (i < boxes.length - 1) arrow(s, x + bw + 0.05, y + 0.92, x + bw + gap - 0.05, y + 0.92);
    });
    term(s, 0.6, y + 1.45, 12.1, 0.5, cmd, { size: 13, valign: "middle" });
  });
  term(s, 0.6, 5.9, 4.2, 0.6, [[{ text: "Verified OK", color: "8FD3B6", bold: true }, { text: "  →  dopo la modifica:" }]], { size: 14, valign: "middle" });
  term(s, 4.95, 5.9, 2.85, 0.6, [[{ text: "Verification failure", color: "F2A19C", bold: true }]], { size: 14, valign: "middle" });
  chip(s, 8.05, 5.99, 1.4, "Integrità", C.accent3);
  chip(s, 9.55, 5.99, 1.5, "Autenticità", C.accent3);
  chip(s, 11.15, 5.99, 1.55, "Non ripudio", C.accent3);
}
{
  const s = content("Crittografia asimmetrica", "Cifratura ibrida: il meglio dei due mondi",
    "RSA da solo non può cifrare il documento da 1591 byte: errore 'data too large for key size'. Soluzione: Alice genera una chiave di sessione AES casuale, cifra il documento con AES e cifra solo la chiave di sessione con la chiave pubblica di Bob. Invia tre file: documento.enc, session.key.enc e l'IV, che può viaggiare in chiaro. Un attaccante che li intercetta non ha la chiave privata di Bob, quindi non può ricavare la chiave AES. Il costo di RSA è fisso (256 byte), il lavoro pesante lo fa AES. È lo schema di S/MIME, PGP e del vecchio TLS con scambio di chiavi RSA; TLS 1.3 concorda invece la chiave con ECDHE, che dà la forward secrecy. Limite: Bob non sa se il mittente è davvero Alice (servirebbe anche una firma) e Alice deve fidarsi che la chiave pubblica sia davvero di Bob: è il problema che risolvono i certificati.");
  card(s, 0.6, 1.5, 5.0, 4.15, { fill: C.background2 });
  txt(s, "Alice (mittente)", { x: 0.9, y: 1.65, w: 4.4, h: 0.45, fontSize: 19, bold: true, color: C.text2, fontFace: THEME.headFontFace });
  const steps = [["1", "genera la chiave di sessione AES-256 e l'IV"], ["2", "cifra il documento con AES"], ["3", "cifra la chiave di sessione con la chiave PUBBLICA di Bob"]];
  steps.forEach(([nn, t], i) => {
    const y = 2.3 + i * 1.05;
    circle(s, 0.9, y, 0.5, nn, C.accent1, C.background1, 16);
    txt(s, t, { x: 1.55, y: y - 0.05, w: 3.8, h: 0.9, fontSize: 15 });
  });
  card(s, 7.7, 1.5, 5.0, 4.15, { fill: C.background2 });
  txt(s, "Bob (destinatario)", { x: 8.0, y: 1.65, w: 4.4, h: 0.45, fontSize: 19, bold: true, color: C.text2, fontFace: THEME.headFontFace });
  const steps2 = [["4", "recupera la chiave di sessione con la sua chiave PRIVATA"], ["5", "decifra il documento con AES"], ["6", "diff: documento identico"]];
  steps2.forEach(([nn, t], i) => {
    const y = 2.3 + i * 1.05;
    circle(s, 8.0, y, 0.5, nn, C.accent4, C.background1, 16);
    txt(s, t, { x: 8.65, y: y - 0.05, w: 3.8, h: 0.9, fontSize: 15 });
  });
  const files = ["documento.enc", "session.key.enc", "session.iv"];
  files.forEach((f, i) => {
    const y = 2.2 + i * 0.85;
    card(s, 5.85, y, 1.6, 0.6, { fill: C.text2 });
    txt(s, f, { x: 5.85, y, w: 1.6, h: 0.6, fontSize: 11, color: C.background1, fontFace: MONO, align: "center", valign: "middle" });
  });
  arrow(s, 5.65, 4.85, 7.6, 4.85, C.accent2);
  txt(s, "3 file inviati", { x: 5.65, y: 4.95, w: 2.0, h: 0.35, fontSize: 12, color: C.accent5, align: "center" });
  const st = [["1591 → 1600 B", "documento: solo padding AES"], ["256 B", "chiave di sessione cifrata con RSA (costo fisso)"], ["ECDHE in TLS 1.3", "la chiave si concorda, non si trasporta"]];
  st.forEach(([b, t], i) => {
    const x = 0.6 + i * 4.1;
    txt(s, b, { x, y: 5.85, w: 3.9, h: 0.45, fontSize: 20, bold: true, color: C.accent1, fontFace: THEME.headFontFace });
    txt(s, t, { x, y: 6.3, w: 3.9, h: 0.4, fontSize: 13, color: C.accent5 });
  });
}

// =====================================================================
// 3. CERTIFICATI
// =====================================================================
pres.addSection({ title: "Certificati X.509" });
section("Certificati X.509", 3, "Certificati X.509 v3", "Root CA, CA Intermedia, certificato del server e verifica della catena",
  "Un certificato lega un'identità a una chiave pubblica ed è firmato da una Certification Authority. Chi si fida della CA può fidarsi del legame. Così si risolve il problema rimasto aperto con RSA: sapere di chi è davvero una chiave pubblica.");
{
  const s = content("Certificati X.509", "Anatomia di un certificato X.509 v3",
    "Ecco i campi principali, visti con 'openssl x509 -text'. Version 3 compare come 0x2 perché in ASN.1 la numerazione parte da zero. Il serial number è casuale, di 160 bit. Issuer è chi firma, Subject il titolare. La versione 3 introduce le estensioni: basicConstraints dice se il certificato è una CA (critical: chi non la capisce deve rifiutare il certificato); keyUsage limita l'uso della chiave; extendedKeyUsage, per esempio serverAuth, limita l'uso a scopi precisi; il SAN elenca i nomi per cui il certificato vale, ed è il campo che i browser controllano davvero, non il CN; SKI e AKI identificano la chiave del titolare e quella di chi ha firmato, e servono a costruire la catena.");
  card(s, 0.6, 1.5, 5.6, 5.0, { fill: C.background1, line: HEX.accent6, shadow: true });
  const fields = [["Version", "3 (0x2)"], ["Serial Number", "160 bit casuali"], ["Signature Alg.", "sha256WithRSAEncryption"], ["Issuer", "chi firma"], ["Validity", "Not Before / Not After"], ["Subject", "il titolare"], ["Public Key", "RSA 3072, e = 65537"], ["Extensions", "solo in v3"], ["Signature", "firma dell'Issuer"]];
  fields.forEach(([k, v], i) => {
    const y = 1.7 + i * 0.52;
    txt(s, k, { x: 0.9, y, w: 2.1, h: 0.45, fontSize: 15, bold: true, color: i === 7 ? C.accent2 : C.text2, valign: "middle" });
    txt(s, v, { x: 3.0, y, w: 3.0, h: 0.45, fontSize: 14, color: C.text1, fontFace: MONO, valign: "middle" });
  });
  const ext = [
    ["basicConstraints", "CA:TRUE / FALSE, pathlen"],
    ["keyUsage", "keyCertSign, digitalSignature…"],
    ["extendedKeyUsage", "serverAuth, clientAuth"],
    ["subjectAltName", "DNS:localhost, IP:127.0.0.1"],
    ["SKI / AKI", "identificativo della mia chiave / di chi mi ha firmato"],
  ];
  txt(s, "Estensioni v3 usate", { x: 6.6, y: 1.5, w: 6.1, h: 0.45, fontSize: 20, bold: true, color: C.text2, fontFace: THEME.headFontFace });
  ext.forEach(([k, v], i) => {
    const y = 2.1 + i * 0.86;
    card(s, 6.6, y, 6.1, 0.72, { fill: C.background2 });
    txt(s, k, { x: 6.85, y, w: 2.5, h: 0.72, fontSize: 15, bold: true, color: C.accent1, fontFace: MONO, valign: "middle" });
    txt(s, v, { x: 9.35, y, w: 3.25, h: 0.72, fontSize: 14, valign: "middle" });
  });
}
{
  const s = content("Certificati X.509", "La catena: Root → Intermedia → Server",
    "La Root CA è autofirmata (Issuer uguale a Subject, AKI uguale a SKI): è il trust anchor, la cui fiducia nasce fuori banda perché è preinstallata nel trust store del sistema o del browser. Nella realtà la sua chiave sta offline, in un HSM. L'Intermedia fa il lavoro quotidiano: crea una CSR e la Root la firma; pathlen:0 vieta CA sotto di lei. Il server ha CA:FALSE, extendedKeyUsage serverAuth e il SAN per localhost. Ogni anello ha un AKI uguale allo SKI del padre, e la validità di ogni figlio è contenuta in quella del padre. Il comando di firma è 'openssl req -in CSR -CA ... -CAkey ... -addext ... -copy_extensions none': le estensioni le decide la CA, non chi fa la richiesta. Con '-copy_extensions copy' un richiedente potrebbe chiedere CA:TRUE.");
  const levels = [
    ["Root CA", "autofirmata · RSA 3072 · 10 anni", "CA:TRUE", "SKI 6B:90:5B…", C.text2],
    ["CA Intermedia", "firmata dalla Root · RSA 3072 · 5 anni", "CA:TRUE, pathlen:0", "AKI 6B:90:5B… · SKI 93:5B:6E…", C.accent1],
    ["Server localhost", "firmato dall'Intermedia · RSA 2048 · 1 anno", "CA:FALSE · serverAuth · SAN", "AKI 93:5B:6E… · SKI E4:FA:04…", C.accent5],
  ];
  levels.forEach(([h, sub, bc, ids, col], i) => {
    const y = 1.5 + i * 1.75, x = 0.6 + i * 0.5;
    card(s, x, y, 6.6, 1.35, { fill: col, shadow: true });
    txt(s, h, { x: x + 0.3, y: y + 0.12, w: 3.4, h: 0.5, fontSize: 20, bold: true, color: C.background1, fontFace: THEME.headFontFace });
    txt(s, bc, { x: x + 3.6, y: y + 0.12, w: 2.8, h: 0.5, fontSize: 13, bold: true, color: C.accent2, align: "right", fontFace: MONO });
    txt(s, sub, { x: x + 0.3, y: y + 0.6, w: 6.0, h: 0.35, fontSize: 14, color: C.background1 });
    txt(s, ids, { x: x + 0.3, y: y + 0.93, w: 6.0, h: 0.35, fontSize: 12, color: C.accent6, fontFace: MONO });
    if (i < 2) arrow(s, x + 1.0, y + 1.38, x + 1.0, y + 1.72, C.accent2);
  });
  txt(s, "AKI del figlio = SKI del padre", { x: 2.1, y: 6.45, w: 5.5, h: 0.4, fontSize: 14, italic: true, color: C.accent5 });
  card(s, 8.3, 1.5, 4.4, 5.0, { fill: C.background2 });
  txt(s, "Come nasce un certificato", { x: 8.6, y: 1.65, w: 3.9, h: 0.45, fontSize: 18, bold: true, color: C.text2, fontFace: THEME.headFontFace });
  const st = [["genpkey", "chiave privata"], ["req -new", "CSR: nome + chiave pubblica, firmata da chi chiede"], ["req -CA … -addext", "la CA firma e decide le estensioni"]];
  st.forEach(([c1, d], i) => {
    const y = 2.3 + i * 1.15;
    circle(s, 8.6, y, 0.45, String(i + 1), C.accent1, C.background1, 14);
    txt(s, c1, { x: 9.2, y: y - 0.02, w: 3.3, h: 0.4, fontSize: 15, bold: true, fontFace: MONO, color: C.accent1 });
    txt(s, d, { x: 9.2, y: y + 0.38, w: 3.3, h: 0.7, fontSize: 14 });
  });
  txt(s, "-copy_extensions none: le estensioni chieste nella CSR vengono ignorate", { x: 8.6, y: 5.75, w: 3.9, h: 0.65, fontSize: 13, color: C.accent5 });
}
{
  const s = content("Certificati X.509", "Verificare la catena",
    "Se do a OpenSSL solo la Root, la verifica del server fallisce con l'errore 20 'unable to get local issuer certificate': il server è firmato dall'Intermedia e il verificatore non la trova, quindi non riesce a risalire fino al trust anchor. Aggiungendo l'Intermedia con -untrusted la catena si costruisce: depth 0 è il certificato finale (leaf), 1 l'Intermedia, 2 la Root. 'Untrusted' vuol dire che quei certificati non vengono dal trust store: la loro validità è dimostrata risalendo fino alla Root. Per ogni livello si controllano firma, scadenza, basicConstraints, keyUsage e pathlen. In pratica il server deve inviare il proprio certificato più l'Intermedia (server_chain.crt), non la Root: dimenticare l'Intermedia è un errore comune nelle configurazioni HTTPS.");
  txt(s, "Solo la Root", { x: 0.6, y: 1.5, w: 5.9, h: 0.45, fontSize: 20, bold: true, color: C.accent4, fontFace: THEME.headFontFace });
  term(s, 0.6, 2.0, 5.9, 2.5, [
    [{ text: "$ ", color: C.accent2 }, { text: "openssl verify -CAfile root/root_ca.crt" }],
    "    server/server.crt",
    "",
    [{ text: "error 20 at 0 depth lookup:", color: "F2A19C", bold: true }],
    [{ text: "unable to get local issuer certificate", color: "F2A19C" }],
  ], { size: 14 });
  txt(s, "Root + Intermedia", { x: 6.85, y: 1.5, w: 5.9, h: 0.45, fontSize: 20, bold: true, color: C.accent3, fontFace: THEME.headFontFace });
  term(s, 6.85, 2.0, 5.85, 2.5, [
    [{ text: "$ ", color: C.accent2 }, { text: "openssl verify -CAfile root/root_ca.crt" }],
    "    -untrusted intermediate/inter_ca.crt -show_chain ...",
    [{ text: "server/server.crt: OK", color: "8FD3B6", bold: true }],
    "depth=0: CN=localhost (untrusted)",
    "depth=1: CN=Intermediate CA Homework (untrusted)",
    "depth=2: CN=Root CA Homework",
  ], { size: 13 });
  const d = [["0", "leaf", "il certificato del server"], ["1", "intermedia", "costruisce la catena"], ["2", "trust anchor", "la Root, già fidata"]];
  d.forEach(([k, h, t], i) => {
    const x = 0.6 + i * 2.75;
    card(s, x, 4.85, 2.55, 1.65);
    txt(s, "depth " + k, { x: x + 0.2, y: 4.95, w: 2.2, h: 0.55, fontSize: 22, bold: true, color: C.accent1, fontFace: THEME.headFontFace });
    txt(s, h, { x: x + 0.2, y: 5.5, w: 2.2, h: 0.4, fontSize: 15, bold: true });
    txt(s, t, { x: x + 0.2, y: 5.9, w: 2.2, h: 0.5, fontSize: 13, color: C.accent5 });
  });
  card(s, 8.85, 4.85, 3.85, 1.65, { fill: C.text2 });
  txt(s, [{ text: "server_chain.crt", options: { bold: true, fontFace: MONO, color: C.accent2, breakLine: true } },
    { text: "il server invia il proprio certificato più l'Intermedia, non la Root", options: { color: C.background1 } }],
  { x: 9.1, y: 5.0, w: 3.4, h: 1.4, fontSize: 14 });
}

// =====================================================================
// 4. KEYSTORE
// =====================================================================
pres.addSection({ title: "Keystore" });
section("Keystore", 4, "Conservare la chiave privata", "PKCS#12, keytool, JKS e truststore",
  "La chiave privata del server era un file PEM in chiaro sul disco: chi lo copia può impersonare il server. Un keystore la conserva insieme alla catena, protetta da password.");
{
  const s = content("Keystore", "PKCS#12 e keytool",
    "Il file .p12 è stato creato con openssl pkcs12 -export, con la chiave, il certificato del server e l'Intermedia. Dentro, la chiave privata (Shrouded Keybag) e i certificati sono cifrati con AES-256-CBC, con una chiave derivata dalla password tramite PBKDF2-HMAC-SHA256: la stessa combinazione dell'esercizio con openssl enc -pbkdf2, ma qui i parametri sono salvati nel file e c'è un MAC per l'integrità. Punto debole: 2048 iterazioni, molto meno delle 600.000 raccomandate da OWASP. Le vecchie versioni di OpenSSL usavano 3DES e RC2-40 (oggi solo con -legacy). keytool legge il .p12 direttamente: è uno standard (RFC 7292), e dal JDK 9 è il formato predefinito dei keystore Java. JKS è proprietario e keytool stesso lo sconsiglia. Keystore e truststore: il primo contiene la mia chiave privata con la sua catena (PrivateKeyEntry, 'chi sono io'), il secondo solo i certificati delle CA di cui mi fido (trustedCertEntry, 'di chi mi fido').");
  card(s, 0.6, 1.5, 5.6, 5.0, { fill: C.text2 });
  txt(s, "server.p12", { x: 0.9, y: 1.65, w: 5.0, h: 0.5, fontSize: 20, bold: true, color: C.background1, fontFace: MONO });
  const parts = [["Shrouded Keybag", "chiave privata · AES-256-CBC + PBKDF2", C.accent4], ["Certificate bag × 2", "server + Intermedia (cifrati)", C.accent1], ["MAC", "HMAC-SHA256: integrità del file", C.accent5]];
  parts.forEach(([h, t, col], i) => {
    const y = 2.35 + i * 1.05;
    card(s, 0.9, y, 5.0, 0.88, { fill: col });
    txt(s, h, { x: 1.15, y: y + 0.06, w: 4.6, h: 0.4, fontSize: 16, bold: true, color: C.background1 });
    txt(s, t, { x: 1.15, y: y + 0.45, w: 4.6, h: 0.38, fontSize: 13, color: C.background1 });
  });
  txt(s, "PBES2 · 2048 iterazioni (OWASP: 600.000)", { x: 0.9, y: 5.6, w: 5.0, h: 0.7, fontSize: 14, color: C.accent2, bold: true });
  const cols = [
    ["Keystore", "PrivateKeyEntry", "chiave privata + catena", "\"chi sono io\"", C.accent4],
    ["Truststore", "trustedCertEntry", "solo certificati delle CA", "\"di chi mi fido\"", C.accent3],
  ];
  cols.forEach(([h, e, c1, q, col], i) => {
    const x = 6.6 + i * 3.1;
    card(s, x, 1.5, 2.95, 3.0, { fill: C.background1, line: HEX.accent6, shadow: true });
    txt(s, h, { x: x + 0.25, y: 1.65, w: 2.5, h: 0.5, fontSize: 20, bold: true, color: col, fontFace: THEME.headFontFace });
    txt(s, e, { x: x + 0.25, y: 2.2, w: 2.5, h: 0.4, fontSize: 13, fontFace: MONO, color: C.text2, bold: true });
    txt(s, c1, { x: x + 0.25, y: 2.7, w: 2.5, h: 0.8, fontSize: 15 });
    txt(s, q, { x: x + 0.25, y: 3.6, w: 2.5, h: 0.5, fontSize: 16, italic: true, color: C.accent5 });
  });
  term(s, 6.6, 4.8, 6.1, 1.7, [
    [{ text: "$ ", color: C.accent2 }, { text: "keytool -list -v -keystore server.p12" }],
    "Entry type: PrivateKeyEntry · chain length: 2",
    [{ text: "JKS: formato proprietario, sconsigliato", color: "F2A19C" }],
  ], { size: 15, valign: "middle" });
}

// =====================================================================
// CONCLUSIONI
// =====================================================================
pres.addSection({ title: "Conclusioni" });
{
  const s = content("Conclusioni", "Cosa resta dell'HW1",
    "Riepilogo: tutti i requisiti OpenSSL del PDF sono coperti; la conservazione in Vault sarà svolta nell'HW5. Le lezioni principali: la modalità conta quanto l'algoritmo (ECB); la cifratura da sola non garantisce l'integrità (bit-flipping, padding); le chiavi vanno generate con un CSPRNG della lunghezza giusta; una password diventa chiave solo con una KDF lenta e un salt; RSA si usa per le chiavi e per le firme, AES per i dati; i certificati risolvono il problema della fiducia nelle chiavi pubbliche, a patto di inviare l'intera catena. Miglioramenti possibili: AES-GCM o HMAC, padding OAEP e firme PSS, curve ellittiche, chiavi delle CA cifrate, CRL, più iterazioni nel PKCS#12. Il materiale prodotto (certificato del server e catena) verrà riusato nell'HW3 per HTTPS.");
  const done = [
    ["Chiavi simmetriche con diversi algoritmi", "3DES, AES · ECB, CBC, CTR · PBKDF2"],
    ["Chiavi asimmetriche: cifrare e firmare", "RSA · firma SHA-256 · cifratura ibrida"],
    ["Certificati X.509 v3 e catena", "Root → Intermedia → Server, verificata"],
    ["Chiave privata in p12 e keytool", "PKCS#12 · JKS · truststore"],
  ];
  txt(s, "Requisiti svolti", { x: 0.6, y: 1.5, w: 6.5, h: 0.45, fontSize: 20, bold: true, color: C.text2, fontFace: THEME.headFontFace });
  done.forEach(([h, t], i) => {
    const y = 2.1 + i * 1.05;
    circle(s, 0.6, y + 0.05, 0.55, "✓", C.accent3, C.background1, 18);
    txt(s, h, { x: 1.35, y, w: 5.8, h: 0.4, fontSize: 16, bold: true });
    txt(s, t, { x: 1.35, y: y + 0.42, w: 5.8, h: 0.4, fontSize: 14, color: C.accent5 });
  });
  txt(s, "Vault: nell'HW5 (come indicato nel PDF)", { x: 1.35, y: 6.3, w: 5.8, h: 0.4, fontSize: 14, italic: true, color: C.accent5 });
  card(s, 7.6, 1.5, 5.1, 5.0, { fill: C.background2 });
  txt(s, "Possibili miglioramenti", { x: 7.9, y: 1.7, w: 4.5, h: 0.45, fontSize: 20, bold: true, color: C.text2, fontFace: THEME.headFontFace });
  const imp = ["AES-GCM o HMAC per l'integrità", "Padding OAEP e firme RSA-PSS", "Curve ellittiche (P-256, Ed25519)", "Chiavi delle CA cifrate su disco", "Revoca dei certificati (CRL)", "PKCS#12 con 600.000 iterazioni"];
  imp.forEach((t, i) => {
    const y = 2.35 + i * 0.66;
    s.addShape(pres.shapes.OVAL, { x: 7.95, y: y + 0.14, w: 0.18, h: 0.18, fill: { color: C.accent2 }, line: { color: C.accent2 }, objectName: id("punto") });
    txt(s, t, { x: 8.35, y, w: 4.2, h: 0.46, fontSize: 15, valign: "middle" });
  });
}
{
  const s = pres.addSlide({ masterName: "TITOLO", sectionTitle: "Conclusioni" });
  s.addText("Grazie", { placeholder: "title" });
  s.addText("Domande?", { placeholder: "body" });
  txt(s, "Comandi, output completi e analisi: Relazione Homework 2026, capitolo HW1", { x: 0.8, y: 6.3, w: 11.7, h: 0.4, fontSize: 16, color: C.accent6 });
  s.addNotes("Chiusura. Per domande tecniche, tutti gli output originali sono nella relazione, divisi per sezione.");
}

(async () => {
  await pres.writeFile({ fileName: OUT });
  await applyTheme(OUT, THEME);
  console.log("Scritto:", OUT);
})();
