// Sezioni 3 e 4 della presentazione completa: analisi delle vulnerabilità e mitigazione.
// Ricostruite nello stile della presentazione a partire dalla parte di analisi (HW3_vulnerabilita_mitigazione.pptx);
// le note del relatore sono quelle originali, slide per slide.
// Uso: require("./sezione_vulnerabilita_hw3.js")({ pres, C, ... }) dentro build_presentazione_hw3.js con --completa
module.exports = function (h) {
  const { pres, C, THEME, MONO, id, card, txt, term, chip, circle, arrow, content, section, sottotitolo, perche,
    cell, head, tableOpts, statCard, diffTerm } = h;

  // note del relatore della presentazione originale, per numero di slide
  const NOTE = {
    1: "Apro la parte sulle vulnerabilità.",
    2: "Pagina Apache usata per vedere le vulnerabilità della versione 2.4.49\nMITRE dice quale è il problema, CWE di che tipo è, OWASP in quale categoria di rischio ricade.",
    3: "CVE-2021-41773 – Lettura di file fuori dal sito (path traversal)\nRiguarda Apache 2.4.49, la versione che stiamo usando, ed è stata corretta nella 2.4.50 (con una patch incompleta, poi chiusa dalla CVE-2021-42013). Nella 2.4.49 una richiesta costruita ad arte, in cui i punti di ../ sono codificati (ad esempio .%2e/), non viene riconosciuta come tentativo di uscire dalla cartella del sito. Apache la risolve così in un percorso fuori da htdocs e restituisce il file richiesto. Con CVSS 7.5, l'impatto riguarda la riservatezza: si possono leggere file del sistema come /etc/passwd. Se è attivo anche mod_cgi, la stessa falla può arrivare all'esecuzione di codice (9.8).\nCWE collegata: CWE-22 (Path Traversal). Il programma costruisce un percorso a partire da un input esterno, ma non verifica che il risultato resti dentro la cartella consentita. L'attaccante inserisce sequenze come ../ per risalire nelle cartelle superiori e raggiungere file che non dovrebbero essere accessibili. La causa di fondo è l'assenza di un controllo sul percorso finale, e l'impatto riguarda soprattutto la riservatezza.\nPer il nostro server. La vulnerabilità si applica, perché la versione è la 2.4.49, ma lo sfruttamento dipende dalla configurazione (slide successive)\n\nNIST (9.8): riservatezza alta, integrità alta, disponibilità alta (C:H/I:H/A:H). Si assume che l'attaccante, con l'esecuzione di codice, possa leggere i dati, modificarli e anche mettere fuori uso il servizio.\nCISA-ADP (7.5): riservatezza alta, integrità nulla, disponibilità nulla (C:H/I:N/A:N). Si considera solo la lettura di file fuori dalla cartella prevista: l'attaccante può vedere dati che non dovrebbe, ma non li modifica e non blocca il servizio.\n\nIn pratica: il NIST valuta lo scenario peggiore (path traversal che porta a esecuzione di codice), CISA valuta lo scenario base (solo divulgazione di file).\n\nEcco la lettura completa del vettore CVSS 3.1:\nAV:N (Attack Vector: Network) — l'attacco si esegue da remoto, via rete, senza bisogno di accesso fisico o locale al sistema.\nAC:L (Attack Complexity: Low) — non servono condizioni particolari o fattori fuori dal controllo dell'attaccante; l'exploit è ripetibile in modo affidabile.\nPR:N (Privileges Required: None) — l'attaccante non ha bisogno di nessun account o permesso sul sistema target.\nUI:N (User Interaction: None) — non serve che un utente legittimo compia alcuna azione (es. cliccare un link); l'attacco è completamente automatizzabile.\nS:U (Scope: Unchanged) — l'impatto resta confinato al componente vulnerabile, senza propagarsi ad altri componenti con un livello di autorizzazione diverso.\nC:H (Confidentiality: High/None) — impatto alto sulla riservatezza: l'attaccante può accedere a tutti i dati del componente, senza restrizioni.\nI:H (Integrity: High/None) — impatto alto sull'integrità: l'attaccante può modificare qualsiasi dato a piacimento.\nA:H (Availability: High/None) — impatto alto sulla disponibilità: l'attaccante può negare completamente l'accesso alla risorsa (es. mandarla in crash o bloccarla).",
    4: "Spiego le opzioni: --path-as-is impedisce a curl di semplificare il percorso, --cacert indica la Root CA, -v mostra i dettagli. Poi presento le due difese.",
    5: "Le difese sono spente apposta, solo per il test (sarebbe la configurazione iniziale del server)",
    6: "Isolo la difesa B.",
    7: "Stesso comando, configurazione finale.",
    8: "L'idea è semplice: riusare la stessa falla vista prima per chiedere quel file invece di un file di sistema qualsiasi. Il punto però è che le difese \"a monte\" sono spente: né mod_cgi (A) né le altre protezioni (B) sono attive, quindi la configurazione di Apache in sé non blocca la richiesta — il traversal arriva comunque fino al file richiesto. A fermarlo è un livello diverso, quello dei permessi del filesystem: solo l'utente root può leggere quel file, mentre le richieste HTTP vengono gestite dal processo con utente apache, che non ha questo permesso.\n\nIl risultato è un 403 Forbidden: la richiesta arriva al file giusto, ma viene rifiutata a livello di sistema operativo, non di configurazione Apache. Quindi anche senza protezioni applicative, la chiave resta al sicuro grazie ai permessi.",
    9: "4 = lettura, 2 = scrittura, 1 = esecuzione. Lo zero iniziale indica nessun permesso speciale. Il processo padre (root) legge la chiave all’avvio; i processi che rispondono alle richieste (utente apache) non possono.\n\nCon 0400: il proprietario (root) ha solo lettura (4), il gruppo non ha alcun permesso (0), e tutti gli altri utenti — compreso apache — non hanno alcun permesso (0).\nQuesto spiega il comportamento visto nella slide precedente: Apache viene avviato come root, e in quella fase iniziale può leggere la chiave per caricarla in memoria. Ma una volta partito, il server gestisce le richieste HTTP con un processo che gira sotto l'utente apache, un utente senza privilegi. Quando una richiesta (anche malevola, tramite path traversal) prova ad accedere al file server.key, è l'utente apache a dover leggere il file dal disco, e i permessi 0400 glielo impediscono: da qui il 403 Forbidden.\n\nla vulnerabilità di path traversal resta presente e funzionante (la richiesta raggiunge il file), ma viene neutralizzata da un secondo livello di difesa, indipendente da Apache: i permessi del filesystem, che seguono il principio del privilegio minimo (least privilege) separando chi avvia il servizio da chi lo esegue effettivamente.",
    10: "La patch per CVE-2021-41773 bloccava solo sequenze già decodificate una volta, come %2e.\nPer aggirarla, si può codificare di nuovo il punto come %%32%65 (dove %32→2 e %65→e, mentre il % iniziale resta letterale). Al primo passaggio di decodifica, quello su cui agisce il controllo anti-traversal, la stringa diventa %2e: non essendo riconosciuta come pericolosa, passa il controllo. Solo dopo, quando Apache risolve il percorso reale del file, avviene una seconda decodifica che trasforma %2e in un punto vero — ma ormai il controllo è già stato superato, permettendo il path traversal.\nColpisce sia 2.4.49 che 2.4.50; corretta definitivamente nella 2.4.51.\nCWE è la stessa di quella di prima",
    11: "CVE-2021-41524 – DoS tramite HTTP/2\nQuesta vulnerabilità riguarda una richiesta HTTP/2 costruita appositamente, capace di mandare in crash il server, che a quel punto smette di rispondere (denial of service).\nCWE collegata: CWE-476 (NULL Pointer Dereference). In pratica, il codice si aspetta di avere un oggetto, ma per un caso non previsto (un input anomalo, un errore non controllato, una risorsa che non è stata allocata) il puntatore resta NULL. Quando il programma prova ad accedervi, l'accesso è illegale e il sistema operativo termina il processo con un errore di tipo segmentation fault. La conseguenza tipica è il crash del programma o del processo, quindi un attacco di tipo denial of service. È proprio il caso di questa CVE: una richiesta HTTP/2 costruita apposta porta il server a dereferenziare un puntatore NULL, il processo va in crash e smette di rispondere. La causa di fondo è l'assenza di un controllo: il codice non verifica che il puntatore sia valido prima di usarlo.\nPerché non è sfruttabile sul nostro server. Il modulo HTTP/2 non risulta caricato: nel file di configurazione la riga LoadModule http2_module modules/mod_http2.so è commentata, e una verifica con curl -v conferma che il server accetta solo HTTP/1.1 (ALPN negoziato su http/1.1). Dato che il problema sta interamente nel codice che gestisce il protocollo HTTP/2, e quel codice non viene mai eseguito, la dereferenziazione del puntatore NULL non può avvenire e la vulnerabilità non è sfruttabile nella nostra configurazione.\n\nCVE-2021-44790 – Buffer overflow nel modulo Lua\nRiguarda mod_lua: una richiesta costruita ad arte può far scrivere dati oltre la memoria prevista durante l'esecuzione di script Lua, un classico buffer overflow. Colpisce le versioni fino alla 2.4.51 comprese, ed è stata corretta nella 2.4.52.\nCWE collegata: CWE-787 (Out-of-bounds Write). Si verifica quando il programma scrive dati in una zona di memoria che si trova al di fuori dei limiti del buffer che gli era stato assegnato. In pratica, il codice prevede uno spazio di una certa dimensione, ma per un caso non previsto (un input più lungo del previsto, un calcolo sbagliato sulla lunghezza, un indice che supera la dimensione dell'array) scrive più dati di quanti ne possano entrare. I dati in eccesso finiscono nelle zone di memoria adiacenti e ne sovrascrivono il contenuto, che può appartenere ad altre variabili, ad altre strutture dati o perfino al codice in esecuzione. La conseguenza tipica è la corruzione della memoria: un crash del programma (denial of service), un comportamento alterato o, nei casi più gravi, l'esecuzione di codice arbitrario da parte dell'attaccante. È proprio il caso di questa CVE: una richiesta costruita apposta fa scrivere oltre la memoria prevista negli script Lua. La causa di fondo è l'assenza di un controllo sui limiti: il codice non verifica che la quantità di dati da scrivere rientri nello spazio disponibile. L'impatto è quindi molto più grave di un semplice crash, perché può compromettere riservatezza, integrità e disponibilità del sistema.\nPerché non è sfruttabile sul nostro server. mod_lua non è caricato: senza quel modulo attivo, il codice vulnerabile non viene mai eseguito, quindi la scrittura fuori dai limiti non può avvenire e non c'è modo di sfruttare la falla.",
    12: "CVE-2024-38472 – SSRF e leak di credenziali via mod_proxy con regole di rewrite\nRiguarda i server Apache che usano mod_proxy insieme a determinate regole di rewrite, e si manifesta soprattutto su installazioni Windows. Colpisce le versioni dalla 2.4.0 alla 2.4.59 ed è stata corretta nella 2.4.60.\n\nmod_rewrite è il modulo che riscrive gli URL in arrivo (per esempio trasforma /prodotto/123 in /index.php?id=123 dietro le quinte), mentre mod_proxy inoltra le richieste a un server a monte, come un backend applicativo. Quando i due moduli lavorano insieme, una richiesta costruita ad arte può far interpretare male a Apache l'URL riscritto, che viene così inviato a un server scelto dall'attaccante invece che dall'amministratore. Il bug sta quindi nel parsing dell'URL dopo il rewrite, non nel proxy in sé. Le conseguenze sono due:\nSSRF: il server raggiunge destinazioni scelte dall'attaccante, anche servizi interni non esposti pubblicamente.\nLeak di credenziali: le credenziali configurate in mod_proxy per autenticarsi presso il backend finiscono al server sbagliato, che le ruba.\n\nCWE collegata: CWE-918 (Server-Side Request Forgery). il server fa una richiesta verso un indirizzo fornito dall'esterno senza controllarlo, e fa da intermediario involontario, perché la richiesta sembra partire da lui, che è più affidabile di un utente qualsiasi. L'impatto riguarda soprattutto la riservatezza.\nPerché non è sfruttabile sul nostro server. L'ambiente gira su Linux (Docker) e mod_proxy non è caricato, quindi manca il vettore d'attacco necessario.",
    13: "La configurazione riduce il rischio, l’aggiornamento corregge il codice.",
    14: "Il controllo della versione dimostra che il test successivo gira davvero sulla 2.4.71.",
    15: "La 2.4.71 riconosce .%2e come .. , vede che il percorso sale oltre la radice del sito e rifiuta la richiesta prima di cercare il file.",
    16: "Poiché l’unica differenza è la versione, il merito è dell’aggiornamento.",
  };
  const i44790 = NOTE[11].indexOf("CVE-2021-44790");
  const NOTA_41524 = NOTE[11].slice(0, i44790).trim(), NOTA_44790 = NOTE[11].slice(i44790).trim();

  const SEC3 = "Analisi delle vulnerabilità", SEC4 = "Mitigazione";
  const VERDE = C.accent3, ROSSO = C.accent4, K = C.accent6;

  // etichetta in alto a destra, come "Capitolo N" nelle slide del CIS
  function etichetta(s, label) {
    const w = Math.max(1.7, label.length * 0.1 + 0.6);
    chip(s, 12.7 - w, 0.14, w, label, C.accent2, C.text2, 13);
  }
  function vslide(sec, label, title, nota, sub) {
    const s = content(sec, title, nota);
    etichetta(s, label);
    if (sub) sottotitolo(s, sub);
    return s;
  }
  // comando di attacco, scritto per intero
  const CURL = (url) => [
    [{ text: "$ ", color: C.accent2 }, { text: "curl --path-as-is -v --cacert client/root_ca.crt \\" }],
    `    "${url}"`,
  ];
  const ATTACCO = "https://localhost:8443/cgi-bin/.%2e/.%2e/.%2e/.%2e/etc/passwd";
  const OUT403 = [
    '<!DOCTYPE HTML PUBLIC "-//IETF//DTD HTML 2.0//EN">',
    "<html><head>",
    [{ text: "<title>" }, { text: "403 Forbidden", color: VERDE, bold: true }, { text: "</title>" }],
    "</head><body>",
    "<h1>Forbidden</h1>",
    "<p>You don't have permission to access this resource.</p>",
    "</body></html>",
  ];
  // stato delle due difese: "on" attiva, "off" spenta
  const STD = { on: ["ATTIVA", VERDE], off: ["SPENTA", ROSSO] };
  function difese(s, x, y, w, a, b, o = {}) {
    const gap = 0.2, cw = (w - gap) / 2, hh = 0.6;
    const lbl = o.lbl || ["Difesa A · Require all denied su “/”", "Difesa B · Regola CIS 5.13"];
    [[lbl[0], a], [lbl[1], b]].forEach(([l, st], i) => {
      const xx = x + i * (cw + gap);
      card(s, xx, y, cw, hh);
      txt(s, l, { x: xx + 0.2, y, w: cw - 1.65, h: hh, fontSize: o.fs || 14, bold: true, color: C.text2, valign: "middle" });
      const [t, col] = STD[st];
      chip(s, xx + cw - 1.38, y + (hh - 0.36) / 2, 1.2, t, col, C.background1, 12);
    });
  }
  // esito della prova: codice HTTP grande e spiegazione
  function esito(s, x, y, w, hh, big, col, text, label) {
    card(s, x, y, w, hh);
    s.addShape(pres.shapes.RECTANGLE, { x, y, w: 0.09, h: hh, fill: { color: col }, line: { color: col }, objectName: id("barra") });
    let yy = y + 0.15;
    if (label) {
      txt(s, label, { x: x + 0.3, y: yy, w: w - 0.45, h: 0.35, fontSize: 15, bold: true, color: C.text2 });
      yy += 0.42;
    }
    txt(s, big, { x: x + 0.3, y: yy, w: w - 0.45, h: 0.6, fontSize: 26, bold: true, color: col, fontFace: THEME.headFontFace, valign: "middle" });
    txt(s, text, { x: x + 0.3, y: yy + 0.75, w: w - 0.45, h: y + hh - yy - 0.9, fontSize: 15 });
  }
  // punteggio CVSS 3.1: fonte, valore, gravità e vettore
  function cvss(s, x, y, w, hh, fonte, score, sev, col, vettore) {
    card(s, x, y, w, hh, { fill: C.background1, line: col });
    txt(s, "CVSS 3.1 · " + fonte, { x: x + 0.2, y: y + 0.1, w: w - 0.4, h: 0.3, fontSize: 12, bold: true, color: C.accent5 });
    txt(s, score, { x: x + 0.2, y: y + 0.4, w: 1.3, h: 0.6, fontSize: 32, bold: true, color: col, fontFace: THEME.headFontFace, valign: "middle" });
    chip(s, x + 1.55, y + 0.52, w - 1.75, sev, col, sev === "HIGH" ? C.text2 : C.background1, 13);
    txt(s, vettore, { x: x + 0.2, y: y + hh - 0.42, w: w - 0.4, h: 0.3, fontSize: 9.5, fontFace: MONO, color: C.accent5 });
  }
  // una prova d'attacco: difese, comando con risposta, esito
  function prova(sec, label, title, nota, sub, a, b, url, out, big, col, text, o = {}) {
    const s = vslide(sec, label, title, nota, sub);
    difese(s, 0.6, 2.05, 12.1, a, b);
    const y = 2.85;
    term(s, 0.6, y, 7.8, 6.65 - y, [...CURL(url), "", ...out], { size: o.size || 12 });
    esito(s, 8.75, y, 3.95, 6.65 - y, big, col, text, o.label);
    return s;
  }
  // un'altra CVE: verifiche a sinistra, debolezza (CWE) e versioni a destra
  function altraCVE(title, nota, sub, righe, verdetto, cweT, cweD, versioni) {
    const s = vslide(SEC3, "Altre CVE", title, nota, sub);
    diffTerm(s, 0.6, 2.05, 7.8, 2.2, righe, 12.5);
    esito(s, 0.6, 4.45, 7.8, 2.2, "Non sfruttabile", VERDE, verdetto, "Per il nostro server");
    card(s, 8.75, 2.05, 3.95, 4.6, { fill: C.text2 });
    txt(s, cweT, { x: 9.0, y: 2.25, w: 3.5, h: 0.75, fontSize: 17, bold: true, color: C.accent2, fontFace: THEME.headFontFace });
    txt(s, cweD, { x: 9.0, y: 3.05, w: 3.5, h: versioni ? 1.9 : 3.4, fontSize: 14, color: C.background1 });
    if (versioni) {
      s.addShape(pres.shapes.LINE, { x: 9.0, y: 5.1, w: 3.45, h: 0, line: { color: C.accent5, width: 1 }, objectName: id("separatore") });
      txt(s, "Versioni", { x: 9.0, y: 5.25, w: 3.5, h: 0.35, fontSize: 15, bold: true, color: C.accent2 });
      txt(s, versioni, { x: 9.0, y: 5.65, w: 3.5, h: 0.85, fontSize: 14, color: C.background1 });
    }
    return s;
  }

  // =====================================================================
  // 3. ANALISI DELLE VULNERABILITÀ
  // =====================================================================
  pres.addSection({ title: SEC3 });
  section(SEC3, 3, "Analisi delle vulnerabilità", "Le vulnerabilità note di Apache 2.4.49 e le prove sul nostro server", NOTE[1]);
  {
    const s = vslide(SEC3, "Vulnerabilità", "Come è stata svolta l'analisi", NOTE[2]);
    const fonti = [
      ["Pagina Apache", "Elenco ufficiale", "Le vulnerabilità note di Apache 2.4, nella sezione dedicata alla 2.4.49.", C.accent2],
      ["MITRE CVE", "Quale problema?", "Descrizione del problema e numero che lo identifica.", C.accent1],
      ["CWE", "Che tipo di errore?", "Il tipo di debolezza: per la 41773 è CWE-22, percorso non controllato.", C.accent3],
      ["OWASP", "Che rischio?", "La categoria di rischio: A01:2021, controllo degli accessi non funzionante.", C.accent4],
    ];
    const gap = 0.4, cw = (12.1 - 3 * gap) / 4, y = 1.5, ch = 3.65, band = 0.9;
    fonti.forEach(([t, q, d, col], i) => {
      const x = 0.6 + i * (cw + gap);
      card(s, x, y, cw, ch, { shadow: true });
      // fascia colorata in alto (angoli inferiori squadrati)
      s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w: cw, h: band, rectRadius: 0.12, fill: { color: col }, line: { color: col }, objectName: id("fascia") });
      s.addShape(pres.shapes.RECTANGLE, { x, y: y + band - 0.2, w: cw, h: 0.2, fill: { color: col }, line: { color: col }, objectName: id("fascia") });
      txt(s, t, { x: x + 0.25, y, w: cw - 0.5, h: band, fontSize: 20, bold: true, color: C.background1, fontFace: THEME.headFontFace, valign: "middle" });
      txt(s, q, { x: x + 0.25, y: y + band + 0.25, w: cw - 0.5, h: 0.45, fontSize: 18, bold: true, color: C.text2 });
      txt(s, d, { x: x + 0.25, y: y + band + 0.85, w: cw - 0.5, h: 1.7, fontSize: 15 });
      if (i < fonti.length - 1) arrow(s, x + cw + 0.06, y + band / 2, x + cw + gap - 0.06, y + band / 2, C.accent2);
    });
    term(s, 0.6, 5.45, 12.1, 0.8, [[{ text: "Fonte   ", color: C.accent2, bold: true },
      { text: "httpd.apache.org/security/vulnerabilities_24.html#2.4.49" }]], { size: 16, valign: "middle" });
  }
  {
    const s = vslide(SEC3, "Vulnerabilità", "CVE-2021-41773: leggere file fuori dal sito", NOTE[3],
      "Un indirizzo scritto in modo particolare fa uscire Apache dalla cartella consentita.");
    const richiesta = (y, lbl, col, p, dove) => {
      txt(s, lbl, { x: 0.6, y, w: 7.8, h: 0.32, fontSize: 15, bold: true, color: col });
      term(s, 0.6, y + 0.37, 4.65, 0.52, [p], { size: 12.5, valign: "middle" });
      txt(s, "→ " + dove, { x: 5.4, y: y + 0.37, w: 3.0, h: 0.52, fontSize: 14, valign: "middle" });
    };
    richiesta(2.0, "Richiesta normale", VERDE, "/index.html", "un file dentro la cartella del sito");
    richiesta(3.02, "Richiesta di attacco", ROSSO, "/cgi-bin/.%2e/.%2e/.%2e/.%2e/etc/passwd", "un file di sistema, fuori dal sito");
    perche(s, 0.6, 4.03, 7.8, 1.07, "Il percorso arriva dalla richiesta e il programma non controlla che resti dentro la cartella consentita.", "CWE-22 · Path Traversal", 13.5);
    cvss(s, 0.6, 5.22, 3.8, 1.43, "NIST", "9.8", "CRITICAL", ROSSO, "CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:H/A:H");
    cvss(s, 4.6, 5.22, 3.8, 1.43, "CISA", "7.5", "HIGH", C.accent2, "CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:N/A:N");
    card(s, 8.75, 2.05, 3.95, 4.6);
    txt(s, "Il significato di %2e", { x: 9.0, y: 2.25, w: 3.5, h: 0.45, fontSize: 18, bold: true, color: C.text2, fontFace: THEME.headFontFace });
    [
      "%2e è un punto scritto in codice.",
      "Quindi .%2e equivale a “..”: sali di una cartella.",
      "Apache 2.4.49 non se ne accorge e lascia passare la richiesta.",
    ].forEach((t, i) => {
      const y = 2.95 + i * 1.2;
      circle(s, 9.0, y, 0.45, String(i + 1), C.accent1, C.background1, 15);
      txt(s, t, { x: 9.6, y: y - 0.05, w: 2.95, h: 1.0, fontSize: 15 });
    });
  }
  {
    const s = vslide(SEC3, "Prova", "Come è stata fatta la prova", NOTE[4],
      "Sempre la stessa richiesta: cambiano solo le difese attive sul server.");
    term(s, 0.6, 2.05, 12.1, 1.2, [...CURL(ATTACCO),
      [{ text: "# --path-as-is: curl invia l'indirizzo così com'è, senza “correggerlo”", color: K }]], { size: 14 });
    perche(s, 0.6, 3.45, 5.95, 1.25, "Require all denied sulla radice “/”: vietato tutto ciò che non è autorizzato.", "Difesa A · Cartelle di sistema", 15);
    perche(s, 6.75, 3.45, 5.95, 1.25, "Lista dei tipi di file ammessi: gli altri vengono bloccati.", "Difesa B · Regola CIS 5.13", 15);
    const st = (v) => cell(v, { bold: true, align: "center", color: v === "attiva" ? VERDE : ROSSO, fontSize: 15 });
    const data = [[head("Prova"), head("Difesa A"), head("Difesa B")]];
    [["1 · senza difese", "spenta", "spenta"], ["2 · solo la regola CIS", "spenta", "attiva"], ["3 · entrambe le difese", "attiva", "attiva"]]
      .forEach(([p, a, b]) => data.push([cell(p, { fontSize: 15 }), st(a), st(b)]));
    s.addTable(data, tableOpts(0.6, 4.95, 12.1, [6.1, 3.0, 3.0], 0.42));
  }
  prova(SEC3, "Prova", "Prova 1: senza difese l'attacco riesce", NOTE[5],
    "Disattivate entrambe: Require all denied diventa Require all granted e la regola CIS 5.13 è spenta.",
    "off", "off", ATTACCO, [
      [{ text: "HTTP/1.1 " }, { text: "200 OK", color: ROSSO, bold: true }],
      "Content-Length: 971",
      [{ text: "# alcune righe del file consegnato", color: K }],
      [{ text: "root:x:0:0:root:/root:/bin/bash", color: ROSSO }],
      "daemon:x:1:1:daemon:/usr/sbin:/usr/sbin/nologin",
      "www-data:x:33:33:www-data:/var/www:/usr/sbin/nologin",
      "apache:x:999:999::/var/www:/usr/sbin/nologin",
    ], "200 OK", ROSSO, "Il server consegna un file di sistema: la falla è nel programma Apache 2.4.49.");
  prova(SEC3, "Prova", "Prova 2: con la regola CIS l'attacco fallisce", NOTE[6],
    "Riattivata la difesa B. La difesa A resta spenta, per vedere se la regola CIS basta da sola.",
    "off", "on", ATTACCO, OUT403, "403 Forbidden", VERDE, "Il file passwd non è tra i tipi ammessi, quindi la regola lo blocca.");
  prova(SEC3, "Prova", "Prova 3: con entrambe le difese è bloccato", NOTE[7],
    "Ripristinata la configurazione protetta: Require all denied e regola CIS 5.13.",
    "on", "on", ATTACCO, OUT403, "403 Forbidden", VERDE, "Due barriere indipendenti. La falla nel codice però c'è ancora.");
  {
    const s = vslide(SEC3, "Chiave privata", "E se l'attacco puntasse alla chiave privata?", NOTE[8],
      "Con lo stesso path traversal si potrebbe pensare di arrivare alla chiave del server.");
    const passi = [
      ["1 · L'idea", "Uso la stessa falla per chiedere il file server.key.", C.accent2],
      ["2 · Senza difese", "A e B sono spente: la configurazione di Apache non ferma la richiesta.", ROSSO],
      ["3 · Il blocco", "Solo root può leggere il file. Chi risponde alle richieste è l'utente apache.", VERDE],
    ];
    const cw = (12.1 - 0.4) / 3;
    passi.forEach(([t, d, col], i) => {
      const x = 0.6 + i * (cw + 0.2);
      card(s, x, 2.05, cw, 1.25);
      txt(s, t, { x: x + 0.25, y: 2.15, w: cw - 0.5, h: 0.38, fontSize: 16, bold: true, color: col });
      txt(s, d, { x: x + 0.25, y: 2.55, w: cw - 0.5, h: 0.7, fontSize: 14 });
    });
    term(s, 0.6, 3.5, 7.8, 3.15, [...CURL("https://localhost:8443/cgi-bin/.%2e/private/server.key"), "", ...OUT403], { size: 12 });
    esito(s, 8.75, 3.5, 3.95, 3.15, "403 Forbidden", VERDE, "La chiave non viene consegnata, anche senza difese.");
  }
  {
    const s = vslide(SEC3, "Chiave privata", "Perché la chiave non si legge: i permessi", NOTE[9],
      "Per maggiore sicurezza la chiave è di root:root, con permesso 0400: sola lettura, solo per il proprietario.");
    term(s, 0.6, 2.05, 12.1, 1.5, [
      [{ text: "# proprietario e gruppo root, permessi 0400", color: K }],
      [{ text: "$ ", color: C.accent2 }, { text: "chown root:root /usr/local/apache2/private/server.key" }],
      [{ text: "$ ", color: C.accent2 }, { text: "chmod 0400 /usr/local/apache2/private/server.key" }],
      [{ text: "$ ", color: C.accent2 }, { text: "docker exec apache-hw3 ls -l /usr/local/apache2/private/server.key" }],
      [{ text: "-r--------", color: VERDE, bold: true }, { text: " 1 root root 1732 Nov 27 22:54 /usr/local/apache2/private/server.key" }],
    ], { size: 12.5 });
    const cifre = [["4", "Proprietario: root", "può solo leggere", VERDE], ["0", "Gruppo: root", "nessun permesso", ROSSO],
      ["0", "Tutti gli altri (anche apache)", "nessun permesso", ROSSO]];
    const cw = (12.1 - 0.4) / 3;
    cifre.forEach(([c, t, d, col], i) => {
      const x = 0.6 + i * (cw + 0.2);
      card(s, x, 3.75, cw, 1.45);
      txt(s, c, { x, y: 3.8, w: cw, h: 0.6, fontSize: 34, bold: true, color: col, fontFace: THEME.headFontFace, align: "center", valign: "middle" });
      txt(s, t, { x, y: 4.42, w: cw, h: 0.35, fontSize: 15, bold: true, color: C.text2, align: "center" });
      txt(s, d, { x, y: 4.78, w: cw, h: 0.32, fontSize: 14, color: C.accent5, align: "center" });
    });
    txt(s, "0400: il primo 0 indica nessun permesso speciale.  4 = leggere, 2 = scrivere, 1 = eseguire.",
      { x: 0.6, y: 5.28, w: 12.1, h: 0.32, fontSize: 13, italic: true, color: C.accent5, align: "center" });
    perche(s, 0.6, 5.7, 12.1, 0.95, "Apache parte come root e legge la chiave all'avvio. Le richieste sono gestite dall'utente apache, che non può leggerla: per questo la risposta è 403.", "Perché 403", 14);
  }
  {
    const s = vslide(SEC3, "Altra variante", "CVE-2021-42013: la doppia codifica non basta", NOTE[10],
      "La patch della 2.4.50 contro la 41773 era incompleta: si aggirava scrivendo il punto con una doppia codifica.");
    difese(s, 0.6, 2.05, 7.8, "on", "on", { lbl: ["Difesa A · Require all denied", "Difesa B · Regola CIS 5.13"], fs: 13 });
    term(s, 0.6, 2.85, 7.8, 3.8, [...CURL("https://localhost:8443/cgi-bin/.%%32%65/.%%32%65/.%%32%65/.%%32%65/etc/passwd"), "", ...OUT403], { size: 11 });
    cvss(s, 8.75, 2.05, 3.95, 1.5, "NIST", "9.8", "CRITICAL", ROSSO, "CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:H/A:H");
    esito(s, 8.75, 3.75, 3.95, 2.9, "403 Forbidden", VERDE, "Le stesse due difese, pensate per la 41773, bloccano anche questa variante. La falla nel codice però resta: va corretta con la 2.4.51.");
  }
  altraCVE("CVE-2021-41524: DoS tramite HTTP/2", NOTA_41524,
    "Una richiesta HTTP/2 costruita apposta può mandare in crash il server, che smette di rispondere.", [
      ["c", "Prova 1 · il modulo HTTP/2 non è caricato"],
      ["$", 'grep -n "LoadModule http2_module" conf/httpd.conf'],
      ["o", "#LoadModule http2_module modules/mod_http2.so"],
      "",
      ["c", "Prova 2 · con curl -v il server accetta solo HTTP/1.1"],
      ["o", "* ALPN: curl offers http/1.1"],
      ["o", "* ALPN: server accepted http/1.1", { color: VERDE, bold: true }],
    ], "La vulnerabilità sta solo nel codice HTTP/2: il server usa HTTP/1.1, quindi non è sfruttabile.",
    "CWE-476 · NULL Pointer Dereference",
    "Il codice usa un puntatore che vale NULL senza controllarlo prima: l'accesso è illegale, il processo va in crash e il server smette di rispondere.");
  altraCVE("CVE-2021-44790: buffer overflow nel modulo Lua", NOTA_44790,
    "Una richiesta costruita apposta può scrivere oltre la memoria prevista negli script Lua.", [
      ["c", "mod_lua è caricato?"],
      ["$", 'grep -n "LoadModule lua_module" conf/httpd.conf'],
      ["o", "#LoadModule lua_module modules/mod_lua.so"],
      ["c", "la riga è commentata: il modulo non viene caricato"],
    ], "mod_lua non è caricato: il codice vulnerabile non viene mai eseguito.",
    "CWE-787 · Out-of-bounds Write",
    "Il codice scrive più dati di quanti ne entrino nel buffer, senza controllare la lunghezza: i dati in eccesso sovrascrivono la memoria adiacente.",
    "Fino alla 2.4.51. Corretta nella 2.4.52.");
  altraCVE("CVE-2024-38472: SSRF e leak di credenziali", NOTE[12],
    "Con mod_rewrite e mod_proxy attivi insieme, una richiesta costruita apposta fa inoltrare la richiesta, con le credenziali del proxy, a un server scelto dall'attaccante.", [
      ["c", "mod_proxy è caricato?"],
      ["$", 'grep -n "LoadModule proxy_module" conf/httpd.conf'],
      ["o", "#LoadModule proxy_module modules/mod_proxy.so"],
      ["c", "la riga è commentata: il modulo non viene caricato"],
    ], "L'ambiente gira su Linux (Docker) e mod_proxy non è caricato, quindi il vettore di attacco non esiste.",
    "CWE-918 · Server-Side Request Forgery",
    "Il server fa una richiesta verso un indirizzo fornito dall'esterno senza controllarlo.",
    "Dalla 2.4.0 alla 2.4.59. Corretta nella 2.4.60.");

  // =====================================================================
  // 4. MITIGAZIONE
  // =====================================================================
  pres.addSection({ title: SEC4 });
  section(SEC4, 4, "Mitigazione", "La prova decisiva: aggiornare Apache. Si passa alla 2.4.71 e si ripete lo stesso attacco, sempre senza difese.", NOTE[13]);
  {
    const s = vslide(SEC4, "Mitigazione · passo 1", "Aggiornare e controllare la versione", NOTE[14],
      "Si cambia la versione di partenza, si ricostruisce il container e si controlla il risultato.");
    diffTerm(s, 0.6, 2.05, 7.8, 4.6, [
      ["c", "docker/Dockerfile, riga 1: l'immagine di partenza"],
      ["c", "in rosso la riga vecchia, in verde quella nuova"],
      ["-", "FROM httpd:2.4.49"],
      ["+", "FROM httpd:2.4.71"],
      "",
      ["c", "ricostruzione dell'immagine e avvio del container"],
      ["$", "docker compose up -d --build"],
      "",
      ["c", "controllo della versione"],
      ["$", "docker exec apache-hw3 httpd -v"],
      ["o", "Server version: Apache/2.4.71 (Unix)", { color: VERDE, bold: true }],
    ], 12.5);
    statCard(s, 8.75, 2.05, 3.95, 1.9, "2.4.49 → 2.4.71", "versione di Apache", 28);
    perche(s, 8.75, 4.15, 3.95, 2.5,"Il controllo della versione dimostra che il test successivo gira davvero sulla 2.4.71.", "Perché controllare", 15);
  }
  prova(SEC4, "Mitigazione · passo 2", "Stesso attacco sulla 2.4.71", NOTE[15],
    "Difese A e B spente, esattamente come nella prova 1.",
    "off", "off", ATTACCO, [
      '<!DOCTYPE HTML PUBLIC "-//W3C//DTD HTML 4.01//EN"',
      '"http://www.w3.org/TR/html4/strict.dtd">',
      "<html><head>",
      [{ text: "<title>" }, { text: "400 Bad Request", color: VERDE, bold: true }, { text: "</title>" }],
      "</head><body>",
      "<h1>Bad Request</h1>",
      "<p>Your browser sent a request that this server could not understand.<br />",
      "</p>",
      "</body></html>",
    ], "400 Bad Request", VERDE,
    "La nuova versione capisce che .%2e vuol dire “..”. Il percorso prova a salire oltre l'inizio del sito: Apache considera la richiesta non valida e la rifiuta subito.",
    { label: "Perché 400?", size: 11.5 });
  {
    const s = vslide(SEC4, "Confronto", "Prima e dopo l'aggiornamento", NOTE[16],
      "Stesso comando e stesse difese spente: cambia solo la versione.");
    const lato = (x, fill, versione, codice, colCod, testo, colTesto) => {
      card(s, x, 2.15, 5.5, 2.8, { fill, shadow: true });
      txt(s, versione, { x, y: 2.35, w: 5.5, h: 0.45, fontSize: 20, bold: true, color: colTesto, align: "center", fontFace: THEME.headFontFace });
      txt(s, codice, { x, y: 2.95, w: 5.5, h: 0.9, fontSize: 40, bold: true, color: colCod, align: "center", valign: "middle", fontFace: THEME.headFontFace });
      txt(s, testo, { x, y: 4.05, w: 5.5, h: 0.5, fontSize: 17, color: colTesto, align: "center" });
    };
    lato(0.6, C.background2, "Apache 2.4.49", "200 OK", ROSSO, "Il file /etc/passwd viene consegnato.", C.text2);
    arrow(s, 6.25, 3.55, 7.05, 3.55, C.accent2);
    lato(7.2, VERDE, "Apache 2.4.71", "400 Bad Request", C.background1, "La richiesta viene rifiutata. Nessun file.", C.background1);
    card(s, 0.6, 5.35, 12.1, 1.1, { fill: C.text2 });
    txt(s, [{ text: "L'aggiornamento corregge il codice; ", options: { color: C.background1 } },
      { text: "l'hardening resta una protezione in più.", options: { color: C.accent2 } }],
      { x: 0.8, y: 5.35, w: 11.7, h: 1.1, fontSize: 21, bold: true, align: "center", valign: "middle", fontFace: THEME.headFontFace });
  }

  // =====================================================================
  // DA RIVEDERE: ultima slide, dopo "Grazie" (la chiama build_presentazione_hw3.js in fondo)
  // =====================================================================
  function daRivedere() {
    const SEC = "Da rivedere";
    pres.addSection({ title: SEC });
    const s = content(SEC, "Punti da rivedere",
      "Questi punti sono emersi confrontando la parte di analisi con il resto della presentazione e con l'elenco delle vulnerabilità di Apache. " +
      "Sono stati lasciati come nell'originale: vanno verificati e, se serve, corretti prima della consegna.");
    etichetta(s, "Da rivedere");
    sottotitolo(s, "Possibili errori nella parte di analisi, lasciati come nell'originale: da verificare e correggere prima della consegna.");
    const punti = [
      ["Slide 59 · CVE-2024-38472", "La slide descrive un attacco con mod_rewrite e mod_proxy. Secondo l'elenco di Apache, invece, questa CVE riguarda Apache su Windows: una SSRF che può far uscire gli hash NTLM. La descrizione sembra quella di un'altra CVE dello stesso rilascio, forse la CVE-2024-39573."],
      ["Slide 51 · nota della prova 1", "La nota dice che senza difese “sarebbe la configurazione iniziale del server”. Ma l'httpd.conf di fabbrica ha già Require all denied sulla radice “/” (slide 20): la difesa A è attiva già di fabbrica."],
      ["Slide 54 · nota della chiave privata", "La nota chiama la difesa A “mod_cgi”, mentre nelle slide la difesa A è Require all denied sulla radice “/”."],
      ["Slide 45 · riga 6.6", "Dice che ModSecurity è “valutato nella sezione 3”, ma la parte di analisi non ne parla: va aggiunta la valutazione oppure cambiato il riferimento."],
    ];
    const altezza = (t) => 0.5 + Math.ceil(t.length / 130) * 0.25 + 0.12;
    const hs = punti.map(([, t]) => altezza(t));
    const gap = (6.65 - 2.05 - hs.reduce((a, b) => a + b, 0)) / (punti.length - 1);
    let y = 2.05;
    punti.forEach(([titolo, testo], i) => {
      card(s, 0.6, y, 12.1, hs[i]);
      s.addShape(pres.shapes.RECTANGLE, { x: 0.6, y, w: 0.09, h: hs[i], fill: { color: C.accent2 }, line: { color: C.accent2 }, objectName: id("barra") });
      circle(s, 0.9, y + 0.13, 0.42, String(i + 1), C.accent2, C.text2, 15);
      txt(s, titolo, { x: 1.55, y: y + 0.12, w: 10.9, h: 0.38, fontSize: 16, bold: true, color: C.text2 });
      txt(s, testo, { x: 1.55, y: y + 0.5, w: 10.9, h: hs[i] - 0.55, fontSize: 14 });
      y += hs[i] + gap;
    });
  }
  return { daRivedere };
};
