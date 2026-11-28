# HW3 – Apache httpd con HTTPS e hardening del server: appunti di laboratorio

> Base per la relazione finale. Parti 1-2: comandi eseguiti, output reali e spiegazioni. Parte 3 (hardening): per ogni capitolo del CIS Benchmark, cosa è stato riscontrato e le modifiche fatte.
> Ambiente: Windows 11, Git Bash (MINGW64), Docker Desktop 28.5.1, immagine ufficiale **`httpd:2.4.49`** (Apache 2.4.49, settembre 2021), scelta volutamente vecchia e vulnerabile.

## Indice

0. [Scelte di progetto](#0-scelte-di-progetto)
1. [Installazione di Apache e situazione di partenza](#1-installazione-di-apache-e-situazione-di-partenza)
2. [HTTPS di base con i certificati dell'HW1](#2-https-di-base-con-i-certificati-dellhw1)
3. Configurazione sicura secondo le linee guida (CIS Benchmark, con richiami ad Apache e OWASP) – *completata*
   - 3.A SSL/TLS
   - 3.B Web server
4. Analisi e mitigazione delle vulnerabilità della versione installata – *da svolgere*
5. Extra: Tomcat – *opzionale*

---

## 0. Scelte di progetto

**Requisiti dell'homework:** generare i certificati per HTTPS; configurare Apache in sicurezza (prima SSL/TLS, poi le linee guida di configurazione sicura: documentazione Apache, CIS Apache HTTP Server 2.4 Benchmark, OWASP); analizzare e mitigare le vulnerabilità note della versione installata (MITRE CVE, CWE, OWASP).

Traccia (HW3, "Configurazione Apache/Tomcat con https e Hardening del server") e dove viene svolta:

| Richiesta della traccia | Dove |
|---|---|
| Generare certificati per https | catena Root → Intermedia → server dell'HW1 (sezione 3.3), riusata nella parte 2 |
| Configurare in sicurezza Apache: configurare SSL | parte 2 |
| … e successivamente seguire le linee guida di configurazione sicura (Apache, CIS Benchmark, OWASP) | parte 3: ogni misura è collegata a una raccomandazione, con verifica prima/dopo e tabella di conformità |
| Analizzare e mitigare le vulnerabilità della versione installata (MITRE, CWE, OWASP, …) | parte 4 |
| Tomcat ("Apache/Tomcat": in alternativa) | parte 5, opzionale |

### Fonti

| Fonte | Contenuto | Indirizzo |
|---|---|---|
| Apache – Security Tips | consigli ufficiali di configurazione sicura | https://httpd.apache.org/docs/2.4/misc/security_tips.html |
| Apache – SSL/TLS Strong Encryption: How-To | configurazione TLS con mod_ssl | https://httpd.apache.org/docs/2.4/ssl/ssl_howto.html |
| Apache – documentazione di mod_ssl | significato e valori predefiniti di ogni direttiva `SSL…` | https://httpd.apache.org/docs/2.4/mod/mod_ssl.html |
| Apache – vulnerabilità della 2.4 | elenco ufficiale delle CVE corrette in ogni versione | https://httpd.apache.org/security/vulnerabilities_24.html |
| CIS Apache HTTP Server 2.4 Benchmark **v2.4.0** (31/08/2026) | raccomandazioni numerate con procedura di verifica (*Audit*) e correzione (*Remediation*); gratuito previa registrazione, non ridistribuibile | https://www.cisecurity.org/benchmark/apache_http_server |
| OWASP – Transport Layer Security Cheat Sheet | protocolli, cifrari, certificati | https://cheatsheetseries.owasp.org/cheatsheets/Transport_Layer_Security_Cheat_Sheet.html |
| OWASP – HTTP Strict Transport Security Cheat Sheet | HSTS | https://cheatsheetseries.owasp.org/cheatsheets/HTTP_Strict_Transport_Security_Cheat_Sheet.html |
| OWASP – Secure Headers Project | header HTTP di sicurezza consigliati | https://owasp.org/www-project-secure-headers/ |
| OWASP – Web Security Testing Guide | test di configurazione (WSTG-CONF) e di TLS (WSTG-CRYP-01) | https://owasp.org/www-project-web-security-testing-guide/ |
| OWASP Top 10 | categorie di rischio (es. *Security Misconfiguration*, *Vulnerable and Outdated Components*) | https://owasp.org/Top10/ |
| Mozilla SSL Configuration Generator | configurazioni TLS di riferimento, citate dal cheat sheet OWASP | https://ssl-config.mozilla.org/ |
| MITRE CVE / NIST NVD | catalogo delle vulnerabilità e punteggi CVSS | https://www.cve.org/ – https://nvd.nist.gov/ |
| MITRE CWE | classificazione delle debolezze | https://cwe.mitre.org/ |
| CISA KEV | vulnerabilità sfruttate attivamente | https://www.cisa.gov/known-exploited-vulnerabilities-catalog |

**Metodo:** si parte da Apache **così com'è** (configurazione di fabbrica) e si applica una misura alla volta; per ognuna si mostra il *prima* (problema dimostrato) e il *dopo* (problema corretto e verificato). Server, client e "attaccante" girano tutti sullo stesso PC.

### Perché Apache in un container Docker

| Motivo | Spiegazione |
|---|---|
| Ambiente Linux reale | Apache nasce per Unix; il CIS Benchmark e la documentazione presuppongono Linux (utente non privilegiato, permessi, moduli `.so`). Su Windows esistono solo build di terze parti (Apache Lounge) |
| Versione esatta | il *tag* `httpd:2.4.49` fissa la versione: si sa esattamente quale software si analizza con i cataloghi CVE |
| Versione vulnerabile di proposito | la 2.4.49 ha vulnerabilità note e dimostrabili, prima fra tutte **CVE-2021-41773** (path traversal, CWE-22, fino all'esecuzione di comandi), presente nel catalogo CISA KEV delle vulnerabilità sfruttate attivamente |
| Isolamento | il server non tocca il sistema host; si cancella e si ricrea identico con un comando |
| Aggiornamento = cambio di tag | la mitigazione si dimostra passando a `httpd:2.4.50` (patch incompleta) e poi alla versione corrente |

**Nome del container.** Il server dell'homework si chiama **`apache-hw3`**. I nomi dei container Docker ammettono solo lettere, cifre, `_`, `.` e `-` (niente spazi), e i nomi dei progetti Docker Compose solo minuscole: `apache-hw3` va bene per entrambi. Il container `prova-apache` della parte 1 è solo di prova e viene cancellato al passo 1.3.

**Immagine e container.** Un'*immagine* Docker è un pacchetto di sola lettura con il programma già installato e ciò che gli serve (qui Apache più un Debian minimo). Un *container* è un'istanza in esecuzione di un'immagine: un piccolo Linux isolato che si avvia, si ferma, si cancella e si ricrea identico. "Installare Apache" significa quindi scaricare l'immagine ufficiale `httpd` e avviarne un container.

---

## 1. Installazione di Apache e situazione di partenza

Prima di modificare qualsiasi cosa si avvia Apache **così com'è**, solo in HTTP: è la fotografia del "prima", da confrontare con il server messo in sicurezza.

### 1.1 Primo avvio in HTTP

```bash
docker images httpd
docker run -d --name prova-apache -p 127.0.0.1:8080:80 httpd:2.4.49
docker ps
curl -i http://localhost:8080/
docker logs prova-apache
```

| Comando / opzione | Significato |
|---|---|
| `docker images httpd` | elenca le immagini `httpd` scaricate |
| `docker run -d` | crea e avvia un container in background (*detached*) |
| `--name prova-apache` | nome del container, da usare nei comandi successivi |
| `-p 127.0.0.1:8080:80` | inoltra la porta 8080 dell'host alla porta 80 del container. Il prefisso `127.0.0.1` rende il server raggiungibile **solo dal PC locale**: senza, Docker pubblicherebbe la porta su tutte le interfacce di rete. Con una versione vulnerabile è indispensabile |
| `docker ps` | elenca i container in esecuzione |
| `curl -i` | richiesta HTTP da riga di comando; `-i` mostra anche gli header della risposta |
| `docker logs` | mostra ciò che il container scrive su stdout/stderr (nell'immagine ufficiale i log di Apache vanno lì) |

Output:

```
$ docker images httpd
REPOSITORY   TAG       IMAGE ID       CREATED        SIZE
httpd        2.4       01c4f58e91f4   15 hours ago   175MB
httpd        2.4.71    01c4f58e91f4   15 hours ago   175MB
httpd        2.4.50    b73a8591d3f1   5 years ago    205MB
httpd        2.4.49    dcba0d12e236   5 years ago    205MB
httpd        2.4.43    cd88fee4eab3   6 years ago    244MB

$ docker ps
CONTAINER ID   IMAGE          COMMAND              CREATED        STATUS                  PORTS                    NAMES
007bff9804b0   httpd:2.4.49   "httpd-foreground"   1 second ago   Up Less than a second   127.0.0.1:8080->80/tcp   prova-apache
```

```
$ curl -i http://localhost:8080/
HTTP/1.1 200 OK
Date: Tue, 24 Nov 2026 18:59:45 GMT
Server: Apache/2.4.49 (Unix)
Last-Modified: Mon, 11 Jun 2007 18:53:14 GMT
ETag: "2d-432a5e4a73a80"
Accept-Ranges: bytes
Content-Length: 45
Content-Type: text/html

<html><body><h1>It works!</h1></body></html>
```

```
$ docker logs prova-apache
AH00558: httpd: Could not reliably determine the server's fully qualified domain name, using 172.17.0.2. Set the 'ServerName' directive globally to suppress this message
AH00558: httpd: Could not reliably determine the server's fully qualified domain name, using 172.17.0.2. Set the 'ServerName' directive globally to suppress this message
[Tue Nov 24 18:59:45.431171 2026] [mpm_event:notice] [pid 1:tid 124641024607360] AH00489: Apache/2.4.49 (Unix) configured -- resuming normal operations
[Tue Nov 24 18:59:45.432184 2026] [core:notice] [pid 1:tid 124641024607360] AH00094: Command line: 'httpd -D FOREGROUND'
172.17.0.1 - - [24/Nov/2026:18:59:45 +0000] "GET / HTTP/1.1" 200 45
```

- `docker run` stampa l'ID completo del container (`007bff98…`); `docker ps` ne mostra i primi 12 caratteri.
- `PORTS 127.0.0.1:8080->80/tcp` conferma che la porta è pubblicata solo sull'interfaccia locale.
- L'ultima riga del log è l'*access log* in formato *Common Log Format*: IP del client, data, richiesta, codice di stato (`200`), byte inviati (`45`).

**Osservazioni (situazione di partenza):**

| Osservazione | Perché è rilevante | Dove si risolve |
|---|---|---|
| `Server: Apache/2.4.49 (Unix)` | *information disclosure* (CWE-200): chi attacca sa subito quale versione cercare nei cataloghi CVE, e proprio la 2.4.49 è vulnerabile a CVE-2021-41773 | `ServerTokens Prod`, `ServerSignature Off` (CIS) |
| Traffico in chiaro su HTTP | nessuna riservatezza, integrità o autenticazione del server | parte 2 (HTTPS) e 3 (redirect, HSTS) |
| Pagina di default "It works!" (del 2007) | rivela un'installazione non curata; il CIS raccomanda di rimuovere i contenuti di default | parte 4 |
| `ETag: "2d-432a5e4a73a80"` | in Apache 2.4 l'ETag è calcolato da dimensione (`2d` esadecimale = 45 byte) e data di modifica del file; in versioni vecchie conteneva anche l'**inode** (CVE-2003-1418) | `FileETag` (CIS) |
| Nessun header di sicurezza (CSP, X-Content-Type-Options, …) | il browser non riceve istruzioni di protezione | parte 4 (OWASP Secure Headers) |
| `AH00558 … ServerName` | manca `ServerName`: Apache usa l'IP interno del container (172.17.0.2) per costruire URL e redirect | `ServerName localhost` |
| Client nel log = `172.17.0.1` | è il gateway della rete Docker (NAT), non il vero IP del client: da tenere presente per il logging | – |
| AH00558 compare due volte | Apache legge la configurazione due volte all'avvio (verifica, poi avvio vero) | – |

### 1.2 Struttura di un'installazione di Apache

```bash
export MSYS_NO_PATHCONV=1
docker exec prova-apache ls /usr/local/apache2
docker exec prova-apache ls /usr/local/apache2/conf /usr/local/apache2/conf/extra
docker exec prova-apache httpd -V
docker exec prova-apache httpd -M
docker top prova-apache
docker exec prova-apache grep -nE '^(ServerRoot|Listen|User|Group|DocumentRoot|ErrorLog|LogLevel)' /usr/local/apache2/conf/httpd.conf
```

| Comando / opzione | Significato |
|---|---|
| `MSYS_NO_PATHCONV=1` | senza, Git Bash convertirebbe `/usr/local/apache2` in `C:/Program Files/Git/usr/local/apache2` |
| `docker exec CONTAINER CMD` | esegue un comando dentro un container già in esecuzione |
| `httpd -V` | versione e opzioni di compilazione (MPM, percorsi predefiniti, APR) |
| `httpd -M` | moduli caricati (statici e dinamici) |
| `docker top` | processi del container, con l'utente che li esegue (l'immagine non contiene `ps`) |
| `grep -nE '^(…)'` | righe che iniziano (`^`) con una delle direttive elencate; `-n` numero di riga, `-E` regex estese |

**Cartella di installazione (`ServerRoot`):**

```
$ docker exec prova-apache ls /usr/local/apache2
bin  build  cgi-bin  conf  error  htdocs  icons  include  logs  modules
```

| Cartella | Contenuto |
|---|---|
| `bin/` | eseguibili: `httpd`, `apachectl`, `htpasswd`, `ab`, … |
| `conf/` | configurazione: `httpd.conf` (principale), `extra/` (configurazioni opzionali, attive solo se incluse con `Include`), `original/` (copia di fabbrica), `mime.types`, `magic` |
| `modules/` | moduli dinamici `mod_*.so`, caricati con `LoadModule` |
| `htdocs/` | `DocumentRoot`: i file del sito |
| `cgi-bin/` | script CGI (proprio il percorso sfruttato da CVE-2021-41773 per eseguire comandi) |
| `error/`, `icons/` | pagine di errore multilingua e icone dell'elenco automatico delle cartelle |
| `logs/` | log, PID e scoreboard (nell'immagine Docker i log vanno però su stdout/stderr) |
| `build/`, `include/` | file per compilare moduli aggiuntivi |

```
$ docker exec prova-apache ls /usr/local/apache2/conf /usr/local/apache2/conf/extra
/usr/local/apache2/conf:
extra  httpd.conf  magic  mime.types  original

/usr/local/apache2/conf/extra:
httpd-autoindex.conf  httpd-dav.conf  httpd-default.conf  httpd-info.conf
httpd-languages.conf  httpd-manual.conf  httpd-mpm.conf  httpd-multilang-errordoc.conf
httpd-ssl.conf  httpd-userdir.conf  httpd-vhosts.conf  proxy-html.conf
```

`httpd-ssl.conf` è il modello di virtual host HTTPS che servirà nella parte 2; `httpd-default.conf` contiene le impostazioni (`ServerTokens`, `ServerSignature`, `Timeout`, …) su cui lavorerà l'hardening.

**Compilazione (`httpd -V`, estratto):**

```
Server version: Apache/2.4.49 (Unix)
Server built:   Sep 28 2021 07:46:54
Server's Module Magic Number: 20120211:116
Server loaded:  APR 1.6.5, APR-UTIL 1.6.1
Architecture:   64-bit
Server MPM:     event
  threaded:     yes (fixed thread count)
    forked:     yes (variable process count)
 -D HTTPD_ROOT="/usr/local/apache2"
 -D SUEXEC_BIN="/usr/local/apache2/bin/suexec"
 -D DEFAULT_ERRORLOG="logs/error_log"
 -D SERVER_CONFIG_FILE="conf/httpd.conf"
```

- **MPM `event`** (*Multi-Processing Module*): Apache usa più processi, ciascuno con più thread; le connessioni *keep-alive* inattive sono gestite da un thread dedicato, così i thread di lavoro restano liberi. È l'MPM consigliato (l'alternativa `prefork`, un processo per connessione, serve solo con moduli non thread-safe).
- **APR** (*Apache Portable Runtime*) è la libreria di base di Apache; anche la sua versione conta nell'analisi delle vulnerabilità.
- Il messaggio `AH00558` ricompare anche qui: `httpd -M` legge la configurazione per sapere quali moduli caricare.

**Moduli caricati (`httpd -M`): 25.**

```
Loaded Modules:
 core_module (static)
 so_module (static)
 http_module (static)
 mpm_event_module (shared)
 authn_file_module (shared)
 authn_core_module (shared)
 authz_host_module (shared)
 authz_groupfile_module (shared)
 authz_user_module (shared)
 authz_core_module (shared)
 access_compat_module (shared)
 auth_basic_module (shared)
 reqtimeout_module (shared)
 filter_module (shared)
 mime_module (shared)
 log_config_module (shared)
 env_module (shared)
 headers_module (shared)
 setenvif_module (shared)
 version_module (shared)
 unixd_module (shared)
 status_module (shared)
 autoindex_module (shared)
 dir_module (shared)
 alias_module (shared)
```

*Static* = compilati dentro `httpd`, non disattivabili; *shared* = caricati da `modules/*.so` con `LoadModule`, quindi disattivabili. Prima valutazione in vista dell'hardening (CIS, sezione 2 "Minimize Apache Modules"):

| Modulo | Valutazione |
|---|---|
| `status_module` | pagina `/server-status` con richieste e client in corso: *information disclosure* se esposta. Da disattivare se non serve |
| `autoindex_module` | elenco automatico dei file di una cartella senza `index.html` (*directory listing*). Da disattivare |
| `authn_file`, `auth_basic`, `authz_groupfile`, `authz_user` | autenticazione HTTP Basic con file di password: non usata, da disattivare |
| `access_compat_module` | vecchia sintassi `Order/Allow/Deny` di Apache 2.2: da disattivare, si usa `Require` |
| `version_module`, `env_module`, `filter_module` | non necessari per un sito statico |
| `reqtimeout_module` | **da tenere**: limita i tempi di invio di header e corpo, mitiga attacchi *Slowloris* (DoS) |
| `headers_module` | **da tenere**: servirà per gli header di sicurezza OWASP |
| `log_config_module` | **da tenere**: il CIS richiede il logging degli accessi |
| `unixd_module` | **da tenere**: gestisce `User`/`Group`, cioè il passaggio a utente non privilegiato |
| `authz_core`, `authz_host`, `mime`, `dir`, `alias`, `mpm_event` | necessari al funzionamento di base |
| non caricati: `ssl`, `cgid`, `proxy`, `rewrite` | `mod_ssl` andrà attivato (parte 2). Che `mod_cgid` **non** sia caricato è importante: senza CGI la CVE-2021-41773 permette di leggere file ma non di eseguire comandi |

**Processi (`docker top`):**

```
UID      PID     PPID    C  STIME  TTY  TIME      CMD
root     50986   50964   0  18:59  ?    00:00:00  httpd -DFOREGROUND
daemon   51011   50986   0  18:59  ?    00:00:00  httpd -DFOREGROUND
daemon   51012   50986   0  18:59  ?    00:00:00  httpd -DFOREGROUND
daemon   51014   50986   0  18:59  ?    00:00:00  httpd -DFOREGROUND
```

**Separazione dei privilegi.** Il processo **padre** gira come `root` perché solo root può aprire le porte sotto la 1024 (80, 443), leggere la chiave privata e aprire i file di log. Poi crea i processi **figli** (PPID 50986 = PID del padre) con l'utente indicato da `User`/`Group`, cioè `daemon`, e **sono i figli a gestire le richieste**. Se un attaccante sfrutta una vulnerabilità durante l'elaborazione di una richiesta, ottiene i privilegi di `daemon`, non di root: è il *principio del privilegio minimo*. Il CIS Benchmark (sezione 3) chiede che Apache giri con un utente dedicato e non privilegiato, senza shell valida e con account bloccato.

**Direttive principali di `httpd.conf`:**

```
31:ServerRoot "/usr/local/apache2"
52:Listen 80
210:User daemon
211:Group daemon
265:DocumentRoot "/usr/local/apache2/htdocs"
317:ErrorLog /proc/self/fd/2
324:LogLevel warn
```

| Direttiva | Significato |
|---|---|
| `ServerRoot` | cartella base; i percorsi relativi nella configurazione partono da qui |
| `Listen 80` | porta (ed eventualmente indirizzo) su cui Apache accetta connessioni |
| `User` / `Group` | utente e gruppo dei processi figli |
| `DocumentRoot` | cartella pubblicata sul web |
| `ErrorLog /proc/self/fd/2` | il log degli errori va sullo **stderr** del processo (il predefinito sarebbe `logs/error_log`, vedi `httpd -V`): è una modifica dell'immagine Docker, così i log si leggono con `docker logs` |
| `LogLevel warn` | registra solo avvisi ed errori. Il CIS raccomanda `notice core:info`, per avere più dettagli sulle richieste anomale |

### 1.3 Configurazione e sito fuori dal container

La configurazione **non** si modifica dentro il container: un container è usa e getta, e quando lo si ricrea le modifiche vanno perse. Si copia invece la configurazione di fabbrica sull'host, nella cartella del progetto, e la si **monta** nel container. Così la configurazione resta nel progetto, è documentata, e il confronto prima/dopo è sempre possibile grazie a `conf/original/`.

```bash
docker cp prova-apache:/usr/local/apache2/conf/. ./conf
docker cp prova-apache:/usr/local/apache2/htdocs/. ./htdocs
docker rm -f prova-apache
mkdir -p conf/certs client scansioni
ls -R conf htdocs
docker ps -a
```

| Comando / opzione | Significato |
|---|---|
| `docker cp CONTAINER:SRC DEST` | copia file tra container e host (funziona anche a container fermo) |
| `…/conf/.` | il `/.` finale copia il **contenuto** della cartella dentro `./conf`, creandola se non esiste; senza, se `./conf` esistesse già, si otterrebbe `./conf/conf` |
| `docker rm -f` | ferma (`-f`, *force*) e cancella il container di prova: da qui in poi il server si gestisce con Docker Compose |
| `mkdir -p conf/certs client scansioni` | cartelle per i certificati del server, la Root CA lato client e gli output delle scansioni; `-p` non dà errore se esistono già |
| `ls -R` | elenco ricorsivo |
| `docker ps -a` | tutti i container, anche fermi |

Output:

```
Successfully copied 220kB to C:\...\System-Security\HW3\conf
Successfully copied 2.56kB to C:\...\System-Security\HW3\htdocs
prova-apache
conf:
certs/  extra/  httpd.conf  magic  mime.types  original/

conf/certs:

conf/extra:
httpd-autoindex.conf  httpd-default.conf  httpd-languages.conf  httpd-mpm.conf                 httpd-ssl.conf      httpd-vhosts.conf
httpd-dav.conf        httpd-info.conf     httpd-manual.conf     httpd-multilang-errordoc.conf  httpd-userdir.conf  proxy-html.conf

conf/original:
extra/  httpd.conf

conf/original/extra:
httpd-autoindex.conf  httpd-default.conf  httpd-languages.conf  httpd-mpm.conf                 httpd-ssl.conf      httpd-vhosts.conf
httpd-dav.conf        httpd-info.conf     httpd-manual.conf     httpd-multilang-errordoc.conf  httpd-userdir.conf  proxy-html.conf

htdocs:
index.html

$ docker ps -a
CONTAINER ID   IMAGE     COMMAND                  CREATED        STATUS                    PORTS     NAMES
53d2c1a6b722   mongo:7   "docker-entrypoint.s…"   8 months ago   Exited (0) 8 months ago             mongo-gestionale
```

- `docker rm -f` stampa il nome del container cancellato; in `docker ps -a` `prova-apache` non c'è più (`mongo-gestionale` è un container di un altro progetto, fermo).
- Il sito di default è un solo file, `htdocs/index.html` (la pagina "It works!").
- `conf/original/` contiene la configurazione **di fabbrica** di Apache: è il riferimento per tutti i confronti prima/dopo.

**Perché `conf/original/` e perché `diff`.** `conf/original/` non l'abbiamo creata noi: fa parte della distribuzione di Apache, che installa una copia intatta della configurazione accanto a quella attiva. Apache **non la legge** (legge solo `conf/httpd.conf`, `SERVER_CONFIG_FILE` in `httpd -V`, e i file che questo include da `conf/extra/`). Serve come riferimento, e nel progetto la usiamo con `diff`:

| Uso | Spiegazione |
|---|---|
| Documentare il prima/dopo | ogni misura di hardening si riduce a poche righe cambiate: `diff conf/original/… conf/…` mostra esattamente quali, ed è la prova da mettere nella relazione |
| Controllare le proprie modifiche | prima di testare e riavviare si verifica di aver cambiato solo le righe volute (un `#` tolto per sbaglio può attivare un modulo) |
| Diagnosi | se Apache smette di funzionare, il `diff` elenca tutto ciò che è cambiato rispetto a una configurazione che funzionava |
| Ripristino | una riga o un file si può riportare allo stato di fabbrica copiandolo da `original/` |
| Gestione delle modifiche | tenere traccia delle modifiche alla configurazione è una buona pratica di sicurezza (il CIS chiede configurazioni documentate e verificabili) |

I file in `conf/original/` non vanno **mai** modificati.

**Cartella del progetto e container.** Gli stessi file hanno due percorsi: uno sul PC (Windows) e uno dentro il container (Linux), collegati dai volumi di `compose.yaml` (passo 1.4). Gli errori di Apache usano sempre il percorso **del container**.

| Sul PC (`HW3/…`) | Nel container | Chi lo usa |
|---|---|---|
| `conf/` | `/usr/local/apache2/conf/` (sola lettura) | Apache |
| `conf/httpd.conf` | `/usr/local/apache2/conf/httpd.conf` | Apache (configurazione principale) |
| `conf/extra/httpd-ssl.conf` | `/usr/local/apache2/conf/extra/httpd-ssl.conf` | Apache (incluso da `httpd.conf`) |
| `conf/certs/` | `/usr/local/apache2/conf/certs/` | Apache (certificato e chiave) |
| `conf/original/` | `/usr/local/apache2/conf/original/` | nessuno: solo riferimento per `diff` |
| `htdocs/` | `/usr/local/apache2/htdocs/` (sola lettura) | Apache (il sito) |
| `compose.yaml` | – | Docker Compose (come creare il container) |
| `client/root_ca.crt` | – | i client sul PC (curl, browser) |
| `scansioni/`, `appunti.md` | – | documentazione |

Struttura della cartella del progetto:

```
HW3/
├── appunti.md
├── compose.yaml          # definizione del container apache-hw3 (passo 1.4)
├── conf/                 # configurazione di Apache, montata nel container
│   ├── httpd.conf        #   configurazione principale
│   ├── extra/            #   configurazioni opzionali (httpd-ssl.conf, …)
│   ├── original/         #   copia intatta della configurazione di fabbrica
│   ├── magic, mime.types #   tipi MIME
│   └── certs/            #   certificato e chiave del server (parte 2)
├── htdocs/               # contenuto del sito (DocumentRoot)
├── client/               # Root CA per i client (parte 2)
└── scansioni/            # output degli strumenti di analisi
```

### 1.4 Il server `apache-hw3` con Docker Compose

**Obiettivo:** creare il server definitivo dell'homework, che legge configurazione e sito dalla cartella del progetto. Resta ancora in HTTP e con la configurazione di fabbrica: è sempre il "prima".

**Perché Docker Compose.** Invece di un lungo `docker run` da riscrivere ogni volta, il container è descritto in un file, `compose.yaml`: la configurazione del container è documentata, versionabile e si ricrea identica con un comando. I percorsi dei volumi sono **relativi** alla cartella `HW3`, quindi gli spazi e la "à" del percorso del progetto non creano problemi.

`compose.yaml` (creato con `notepad compose.yaml`):

```yaml
name: apache-hw3

services:
  apache:
    image: httpd:2.4.49
    container_name: apache-hw3
    ports:
      - "127.0.0.1:8080:80"
    volumes:
      - ./conf:/usr/local/apache2/conf:ro
      - ./htdocs:/usr/local/apache2/htdocs:ro
```

| Riga | Significato |
|---|---|
| `name: apache-hw3` | nome del **progetto** Compose (solo minuscole) |
| `services:` → `apache:` | servizi del progetto; qui uno solo, chiamato `apache` |
| `image: httpd:2.4.49` | la stessa immagine vulnerabile della prova |
| `container_name: apache-hw3` | nome del container mostrato da `docker ps` |
| `ports: "127.0.0.1:8080:80"` | porta 8080 dell'host → 80 del container, solo sull'interfaccia locale |
| `volumes:` | *bind mount*: la cartella dell'host (`./conf`) appare dentro il container al percorso indicato. Apache legge i file direttamente dal progetto: una modifica a `conf/httpd.conf` diventa effettiva al riavvio |
| `:ro` | *read-only*: il container può leggere ma non modificare configurazione e sito. È una misura di difesa in profondità: anche chi prendesse il controllo di Apache non potrebbe alterare la configurazione né "defacciare" il sito |

YAML usa l'indentazione con **spazi** (2 per livello) per indicare la struttura; le tabulazioni non sono ammesse.

```bash
docker compose config
docker compose up -d
docker compose ps
curl -i http://localhost:8080/
docker compose logs
diff conf/original/httpd.conf conf/httpd.conf
```

| Comando | Significato |
|---|---|
| `docker compose config` | valida `compose.yaml` e lo ristampa in forma completa (percorsi assoluti, valori predefiniti): primo controllo contro gli errori di sintassi |
| `docker compose up -d` | crea rete e container descritti nel file e li avvia in background |
| `docker compose ps` | container del progetto e loro stato |
| `docker compose logs` | log del servizio, con il nome del container come prefisso |
| `diff A B` | righe diverse tra il `httpd.conf` di fabbrica e quello effettivamente in uso |

Output:

```
$ docker compose config
name: apache-hw3
services:
  apache:
    container_name: apache-hw3
    image: httpd:2.4.49
    networks:
      default: null
    ports:
      - mode: ingress
        host_ip: 127.0.0.1
        target: 80
        published: "8080"
        protocol: tcp
    volumes:
      - type: bind
        source: C:\...\System-Security\HW3\conf
        target: /usr/local/apache2/conf
        read_only: true
        bind:
          create_host_path: true
      - type: bind
        source: C:\...\System-Security\HW3\htdocs
        target: /usr/local/apache2/htdocs
        read_only: true
        bind:
          create_host_path: true
networks:
  default:
    name: apache-hw3_default
```

```
$ docker compose up -d
[+] Running 2/2
 ✔ Network apache-hw3_default  Created
 ✔ Container apache-hw3        Started

$ docker compose ps
NAME         IMAGE          COMMAND              SERVICE   CREATED          STATUS          PORTS
apache-hw3   httpd:2.4.49   "httpd-foreground"   apache    12 seconds ago   Up 11 seconds   127.0.0.1:8080->80/tcp
```

```
$ curl -i http://localhost:8080/
HTTP/1.1 200 OK
Date: Wed, 25 Nov 2026 15:49:45 GMT
Server: Apache/2.4.49 (Unix)
Last-Modified: Mon, 11 Jun 2007 18:53:14 GMT
ETag: "2d-432a5e4a73a80"
Accept-Ranges: bytes
Content-Length: 45
Content-Type: text/html

<html><body><h1>It works!</h1></body></html>
```

```
$ docker compose logs
apache-hw3  | AH00558: httpd: Could not reliably determine the server's fully qualified domain name, using 172.18.0.2. Set the 'ServerName' directive globally to suppress this message
apache-hw3  | AH00558: httpd: Could not reliably determine the server's fully qualified domain name, using 172.18.0.2. Set the 'ServerName' directive globally to suppress this message
apache-hw3  | [Wed Nov 25 15:49:20.635659 2026] [mpm_event:notice] [pid 1:tid 123595449005184] AH00489: Apache/2.4.49 (Unix) configured -- resuming normal operations
apache-hw3  | [Wed Nov 25 15:49:20.636751 2026] [core:notice] [pid 1:tid 123595449005184] AH00094: Command line: 'httpd -D FOREGROUND'
apache-hw3  | 172.18.0.1 - - [25/Nov/2026:15:49:45 +0000] "GET / HTTP/1.1" 200 45
```

```
$ diff conf/original/httpd.conf conf/httpd.conf
317c317
< ErrorLog "logs/error_log"
---
> ErrorLog /proc/self/fd/2
346c346
<     CustomLog "logs/access_log" common
---
>     CustomLog /proc/self/fd/1 common
```

**Osservazioni:**

| Osservazione | Spiegazione |
|---|---|
| `type: bind`, `read_only: true` | Compose ha interpretato correttamente i volumi: *bind mount* delle cartelle del progetto, in sola lettura |
| `Network apache-hw3_default Created` | Compose crea una **rete dedicata** al progetto: il container è isolato dagli altri container non del progetto |
| IP `172.18.0.2` (prima `172.17.0.2`) | la rete del progetto usa una sottorete diversa da quella predefinita di Docker (`172.17.0.0/16`); il client nei log è ora il gateway `172.18.0.1` |
| Risposta identica al passo 1.1 | la configurazione montata è ancora quella di fabbrica: il "prima" è invariato |
| `diff`: solo `ErrorLog` e `CustomLog` | l'immagine Docker ufficiale modifica **solo** la destinazione dei log rispetto alla configurazione di fabbrica di Apache. `/proc/self/fd/1` è lo **stdout** e `/proc/self/fd/2` lo **stderr** del processo: i log non finiscono in file dentro il container (che andrebbero persi alla sua cancellazione) ma vengono raccolti da Docker e letti con `docker compose logs`. È la convenzione per le applicazioni in container |
| `diff` formato `317c317` | la riga 317 del primo file è *cambiata* (`c`, *change*) nella riga 317 del secondo; `<` = file di fabbrica, `>` = file in uso |

---

## 2. HTTPS di base con i certificati dell'HW1

**Obiettivo:** attivare HTTPS su Apache usando la PKI costruita nell'HW1 (Root CA → CA Intermedia → certificato del server). In questa parte si usano le impostazioni TLS **di default** di Apache: il loro irrobustimento è la parte 3.

### 2.1 Certificati dell'HW1 nel progetto

**Perché:** per HTTPS Apache ha bisogno del proprio certificato (con la catena) e della chiave privata corrispondente. La Root CA invece serve solo ai client, per fidarsi del server.

| File | Contenuto | Destinazione |
|---|---|---|
| `server_chain.crt` | certificato del server **+** CA Intermedia, in quest'ordine (HW1, sezione 3.3) | `conf/certs/` (server) |
| `server.key` | chiave privata del server (RSA 2048) | `conf/certs/` (server) |
| `root_ca.crt` | certificato della Root CA | `client/` (solo client: curl, browser) |

**Perché la catena e non il solo certificato:** il client si fida della Root, ma il certificato del server è firmato dalla **Intermedia**. Se il server non invia anche l'Intermedia, il client non riesce a costruire il percorso fino alla Root e la verifica fallisce. Da Apache 2.4.8 gli intermedi si mettono nello stesso file di `SSLCertificateFile`, dopo il certificato del server (`SSLCertificateChainFile` è deprecata).

```bash
cp ../HW1/3_certificati/server/server_chain.crt conf/certs/
cp ../HW1/3_certificati/server/server.key conf/certs/
cp ../HW1/3_certificati/root/root_ca.crt client/
ls -l conf/certs client
grep -c "BEGIN CERTIFICATE" conf/certs/server_chain.crt
openssl x509 -in conf/certs/server_chain.crt -noout -subject -issuer -dates -ext subjectAltName
openssl verify -CAfile client/root_ca.crt -untrusted conf/certs/server_chain.crt conf/certs/server_chain.crt
openssl x509 -in conf/certs/server_chain.crt -noout -pubkey | openssl sha256
openssl pkey -in conf/certs/server.key -pubout | openssl sha256
```

| Comando / opzione | Significato |
|---|---|
| `cp SRC DEST/` | copia i file dall'HW1 (`..` = cartella superiore) |
| `grep -c "BEGIN CERTIFICATE"` | conta (`-c`) i certificati nel file PEM: devono essere 2 (server + Intermedia) |
| `openssl x509 … -subject -issuer -dates -ext subjectAltName` | legge il **primo** certificato del file (il server) e ne mostra soggetto, emittente, validità e SAN |
| `openssl verify -CAfile ROOT -untrusted CATENA CERT` | verifica la catena come farà il client: `-CAfile` è l'àncora di fiducia, `-untrusted` fornisce gli intermedi (servono a costruire la catena ma non sono fidati di per sé) |
| `x509 -pubkey … \| openssl sha256` | hash della chiave **pubblica** contenuta nel certificato |
| `pkey -in server.key -pubout \| openssl sha256` | hash della chiave pubblica ricavata dalla chiave privata. Se coincide con il precedente, chiave e certificato sono una coppia (altrimenti Apache non parte). Il controllo non mostra mai la chiave privata |

Output:

```
$ ls -l conf/certs client
client:
total 4
-rw-r--r-- 1 utente 197609 1658 nov 25 16:57 root_ca.crt

conf/certs:
total 8
-rw-r--r-- 1 utente 197609 1732 nov 25 16:56 server.key
-rw-r--r-- 1 utente 197609 3224 nov 25 16:56 server_chain.crt

$ grep -c "BEGIN CERTIFICATE" conf/certs/server_chain.crt
2

$ openssl x509 -in conf/certs/server_chain.crt -noout -subject -issuer -dates -ext subjectAltName
subject=C=IT, O=Homework System Security, CN=localhost
issuer=C=IT, O=Homework System Security, CN=Intermediate CA Homework
notBefore=Nov  6 12:35:07 2026 GMT
notAfter=Nov  6 12:35:07 2027 GMT
X509v3 Subject Alternative Name:
    DNS:localhost, IP Address:127.0.0.1

$ openssl verify -CAfile client/root_ca.crt -untrusted conf/certs/server_chain.crt conf/certs/server_chain.crt
conf/certs/server_chain.crt: OK

$ openssl x509 -in conf/certs/server_chain.crt -noout -pubkey | openssl sha256
SHA2-256(stdin)= 9a724044aaa14e890e04598b80666eccf05d710d9c9f238cb447e7ee082cc488

$ openssl pkey -in conf/certs/server.key -pubout | openssl sha256
SHA2-256(stdin)= 9a724044aaa14e890e04598b80666eccf05d710d9c9f238cb447e7ee082cc488
```

**Osservazioni:**

| Verifica | Esito | Significato |
|---|---|---|
| Certificati nella catena | 2 | server + Intermedia, come richiesto da `SSLCertificateFile` |
| Soggetto / SAN | `CN=localhost`, `DNS:localhost, IP:127.0.0.1` | il certificato è valido per `https://localhost` e `https://127.0.0.1`; i browser controllano **solo** il SAN, non il CN |
| Emittente | `CN=Intermediate CA Homework` | firmato dalla CA Intermedia, non direttamente dalla Root |
| Validità | 6/11/2026 – 6/11/2027 | un anno |
| `openssl verify` | `OK` | la catena server → Intermedia → Root è integra e le firme sono corrette |
| Hash delle chiavi pubbliche | identici | chiave privata e certificato sono una coppia |

**Nota sulla chiave privata.** `server.key` è salvata **non cifrata** (PKCS#8 in chiaro, già osservato nell'HW1). In un container è una scelta quasi obbligata: all'avvio Apache non può chiedere la passphrase a nessuno (`SSLPassPhraseDialog builtin` la chiederebbe sul terminale). La protezione della chiave si sposta quindi sul controllo degli accessi: mount in sola lettura (già attivo) e permessi ristretti sul file (parte 4). La chiave non va mai mostrata né inserita nei documenti.

### 2.2 Abilitazione di mod_ssl in `httpd.conf`

**Perché:** al passo 1.2 `httpd -M` mostrava che `ssl_module` non è caricato: Apache di fabbrica parla solo HTTP. Le righe necessarie sono già presenti in `httpd.conf`, ma commentate con `#`.

| Riga | Modifica | Perché |
|---|---|---|
| 94 `LoadModule socache_shmcb_module …` | tolto il `#` | cache delle sessioni TLS in memoria condivisa (*shmcb* = *shared memory cyclic buffer*): un client che si ricollega riprende la sessione senza rifare l'handshake completo, che è l'operazione costosa |
| 161 `LoadModule ssl_module …` | tolto il `#` | carica **mod_ssl**, che implementa TLS (con la libreria OpenSSL) |
| 541 `Include conf/extra/httpd-ssl.conf` | tolto il `#` | include il *virtual host* HTTPS sulla porta 443 |

Modifica fatta con `notepad conf/httpd.conf` (Ctrl+F per trovare le righe). Prima di riavviare si **testa** sempre la configurazione: se è sbagliata e si riavvia, il server non riparte.

```bash
diff conf/original/httpd.conf conf/httpd.conf
docker compose exec apache httpd -t
```

| Comando | Significato |
|---|---|
| `diff …` | verifica che siano cambiate solo le righe volute |
| `docker compose exec apache CMD` | esegue un comando nel servizio `apache` del progetto (come `docker exec`, ma con il nome del servizio) |
| `httpd -t` | *config test*: Apache legge e controlla tutta la configurazione senza avviarsi; risponde `Syntax OK` oppure indica file e riga dell'errore |

Output:

```
$ diff conf/original/httpd.conf conf/httpd.conf
94c94
< #LoadModule socache_shmcb_module modules/mod_socache_shmcb.so
---
> LoadModule socache_shmcb_module modules/mod_socache_shmcb.so
161c161
< #LoadModule ssl_module modules/mod_ssl.so
---
> LoadModule ssl_module modules/mod_ssl.so
317c317
< ErrorLog "logs/error_log"
---
> ErrorLog /proc/self/fd/2
346c346
<     CustomLog "logs/access_log" common
---
>     CustomLog /proc/self/fd/1 common
541c541
< #Include conf/extra/httpd-ssl.conf
---
> Include conf/extra/httpd-ssl.conf
```

```
$ docker compose exec apache httpd -t
AH00526: Syntax error on line 144 of /usr/local/apache2/conf/extra/httpd-ssl.conf:
SSLCertificateFile: file '/usr/local/apache2/conf/server.crt' does not exist or is empty
```

- Il `diff` mostra le 3 righe attivate più le 2 dei log già modificate dall'immagine Docker: nessuna modifica accidentale.
- L'errore è **atteso**: il virtual host HTTPS di fabbrica (`httpd-ssl.conf`, riga 144) cerca il certificato in `/usr/local/apache2/conf/server.crt`, che non esiste; i nostri file sono in `conf/certs/` con altri nomi. Il test dimostra anche che `httpd-ssl.conf` ora viene letto (l'`Include` funziona) e che `mod_ssl` è caricato (altrimenti `SSLCertificateFile` sarebbe una direttiva sconosciuta).
- Il server in esecuzione non è stato toccato: `httpd -t` controlla soltanto. Per questo non si è riavviato nulla.

### 2.3 Virtual host HTTPS in `httpd-ssl.conf`

**Perché:** un *virtual host* è un sito servito da Apache con le sue impostazioni (porta, nome, cartella, certificato). `conf/extra/httpd-ssl.conf` contiene già un virtual host HTTPS pronto, `<VirtualHost _default_:443>` (riga 121), con `SSLEngine on` (riga 132) che attiva TLS. Di fabbrica però punta a file e nomi d'esempio: vanno sostituiti con quelli reali.

| Riga | Di fabbrica | Modificata | Perché |
|---|---|---|---|
| 125 | `ServerName www.example.com:443` | `ServerName localhost:443` | il nome del sito deve coincidere con quello del certificato (SAN `DNS:localhost`); altrimenti Apache segnala nei log che il certificato non corrisponde al nome del server |
| 144 | `SSLCertificateFile "/usr/local/apache2/conf/server.crt"` | `SSLCertificateFile "/usr/local/apache2/conf/certs/server_chain.crt"` | certificato del server **con la catena** (server + Intermedia); percorso **del container** |
| 154 | `SSLCertificateKeyFile "/usr/local/apache2/conf/server.key"` | `SSLCertificateKeyFile "/usr/local/apache2/conf/certs/server.key"` | chiave privata del server |

Le righe simili con `server-dsa`/`server-ecc` restano commentate; anche `#SSLCertificateChainFile` (riga 165) resta commentata, perché è deprecata da Apache 2.4.8 e la catena è già nel file di `SSLCertificateFile`.

```bash
notepad conf/extra/httpd-ssl.conf
diff conf/original/extra/httpd-ssl.conf conf/extra/httpd-ssl.conf
docker compose exec apache httpd -t
```

Output:

```
$ diff conf/original/extra/httpd-ssl.conf conf/extra/httpd-ssl.conf
125c125
< ServerName www.example.com:443
---
> ServerName localhost:443
127,128c127,128
< ErrorLog "/usr/local/apache2/logs/error_log"
< TransferLog "/usr/local/apache2/logs/access_log"
---
> ErrorLog /proc/self/fd/2
> TransferLog /proc/self/fd/1
144c144
< SSLCertificateFile "/usr/local/apache2/conf/server.crt"
---
> SSLCertificateFile "/usr/local/apache2/conf/certs/server_chain.crt"
154c154
< SSLCertificateKeyFile "/usr/local/apache2/conf/server.key"
---
> SSLCertificateKeyFile "/usr/local/apache2/conf/certs/server.key"
287c287
< CustomLog "/usr/local/apache2/logs/ssl_request_log" \
---
> CustomLog /proc/self/fd/1 \
```

```
$ docker compose exec apache httpd -t
AH00558: httpd: Could not reliably determine the server's fully qualified domain name, using 172.18.0.2. Set the 'ServerName' directive globally to suppress this message
Syntax OK
```

- Il `diff` mostra le 3 righe modificate (125, 144, 154) e le 3 righe dei log (127-128, 287) già cambiate dall'immagine Docker, come in `httpd.conf`.
- `127,128c127,128` indica un blocco di due righe consecutive cambiate.
- **`Syntax OK`**: Apache trova certificato e chiave e la configurazione è valida. Il controllo verifica anche che i file esistano e siano leggibili.
- `AH00558` resta: il `ServerName` è stato dato al solo virtual host HTTPS, non al server nel suo complesso (contesto globale di `httpd.conf`). È un avviso, non un errore; si corregge nella parte 4.

### 2.4 Porta 443 in `compose.yaml` e nuovo avvio

**Perché:** con `Listen 443` (riga 36 di `httpd-ssl.conf`) Apache ascolta sulla 443 **dentro** il container, ma dal PC si raggiungono solo le porte pubblicate in `compose.yaml`, dove finora c'era solo la 80.

Modifica a `compose.yaml` (con `notepad compose.yaml`):

```yaml
    ports:
      - "127.0.0.1:8080:80"
      - "127.0.0.1:8443:443"
```

| Riga | Significato |
|---|---|
| `"127.0.0.1:8443:443"` | porta 8443 del PC → porta 443 (HTTPS) del container, solo sull'interfaccia locale; 8443 è la porta "alternativa" convenzionale per HTTPS, come 8080 per HTTP |

```bash
docker compose up -d
docker compose ps
docker compose logs
```

| Comando | Significato |
|---|---|
| `docker compose up -d` | confronta `compose.yaml` con il container in esecuzione e, poiché le porte sono cambiate, lo **ricrea**: le porte pubblicate si fissano alla creazione del container, quindi un semplice `restart` non basterebbe. Il nuovo container carica la nuova configurazione di Apache (con SSL) |
| `docker compose ps` | stato e porte pubblicate |
| `docker compose logs` | log del nuovo avvio |

Output:

```
$ docker compose up -d
[+] Running 1/1
 ✔ Container apache-hw3  Started

$ docker compose ps
NAME         IMAGE          COMMAND              SERVICE   CREATED         STATUS         PORTS
apache-hw3   httpd:2.4.49   "httpd-foreground"   apache    9 seconds ago   Up 7 seconds   127.0.0.1:8080->80/tcp, 127.0.0.1:8443->443/tcp

$ docker compose logs
apache-hw3  | AH00558: httpd: Could not reliably determine the server's fully qualified domain name, using 172.18.0.2. Set the 'ServerName' directive globally to suppress this message
apache-hw3  | AH00558: httpd: Could not reliably determine the server's fully qualified domain name, using 172.18.0.2. Set the 'ServerName' directive globally to suppress this message
apache-hw3  | [Wed Nov 25 16:27:05.305674 2026] [mpm_event:notice] [pid 1:tid 132610921993344] AH00489: Apache/2.4.49 (Unix) OpenSSL/1.1.1d configured -- resuming normal operations
apache-hw3  | [Wed Nov 25 16:27:05.306579 2026] [core:notice] [pid 1:tid 132610921993344] AH00094: Command line: 'httpd -D FOREGROUND'
```

**Osservazioni:**

| Osservazione | Spiegazione |
|---|---|
| `CREATED 9 seconds ago` | il container è stato effettivamente ricreato (il precedente era del passo 1.4); i log ripartono da zero, per questo mancano le richieste di prima |
| PORTS con 8080 **e** 8443 | HTTP e HTTPS sono entrambi pubblicati, solo su `127.0.0.1`. L'HTTP in chiaro resta attivo: il redirect verso HTTPS è nella parte 3 |
| `Apache/2.4.49 (Unix) OpenSSL/1.1.1d` | con mod_ssl caricato Apache dichiara anche la versione della **libreria TLS**. La stessa stringa finisce nell'header `Server` delle risposte: altra *information disclosure* (CWE-200). OpenSSL 1.1.1d è del settembre 2019 e il ramo 1.1.1 è **fuori supporto** da settembre 2023: è un componente vulnerabile da considerare nella parte 5 (OWASP Top 10, *Vulnerable and Outdated Components*) |
| Nessun errore di mod_ssl | certificato e chiave caricati correttamente; nessun avviso di nome non corrispondente, perché `ServerName localhost` coincide con il SAN del certificato |

### 2.5 Verifica con `openssl s_client` e `curl`

**Perché:** si controlla l'HTTPS dal lato client con due strumenti: `openssl s_client`, un client TLS "nudo" che mostra i dettagli della connessione (protocollo, cifrario, catena), e `curl`, che fa una vera richiesta HTTPS come un browser. La Root CA si usa qui, **dal lato client**.

```bash
openssl s_client -connect localhost:8443 -servername localhost -CAfile client/root_ca.crt -brief </dev/null
openssl s_client -connect localhost:8443 -servername localhost -CAfile client/root_ca.crt </dev/null 2>/dev/null | grep -E '^ *[0-9] s:|^ *i:|Verify return code'
curl -i https://localhost:8443/
curl -i --cacert client/root_ca.crt --ssl-revoke-best-effort https://localhost:8443/
```

| Comando / opzione | Significato |
|---|---|
| `s_client -connect localhost:8443` | apre una connessione TLS verso il server |
| `-servername localhost` | invia il nome del sito nell'handshake (**SNI**, *Server Name Indication*): permette a un server con più siti HTTPS sullo stesso IP di scegliere il certificato giusto |
| `-CAfile client/root_ca.crt` | Root CA di cui il client si fida (àncora di fiducia) |
| `-brief` | riassunto della connessione |
| `</dev/null` | non invia nulla: `s_client` termina dopo l'handshake invece di restare in attesa di input |
| `2>/dev/null \| grep -E '…'` | scarta i messaggi diagnostici e tiene solo la catena (`s:` soggetto, `i:` emittente) e l'esito della verifica |
| `curl -i https://…` | prova **negativa**: senza indicazioni curl usa solo le CA fidate da Windows |
| `--cacert client/root_ca.crt` | curl si fida della Root CA dell'HW1 |
| `--ssl-revoke-best-effort` | il curl di Git Bash usa *Schannel* (il TLS di Windows), che verifica la **revoca** del certificato (CRL/OCSP); i certificati dell'HW1 non indicano alcun servizio di revoca, quindi senza questa opzione la connessione verrebbe rifiutata. *Best effort*: il controllo si fa se possibile, altrimenti si prosegue |

Output (riassunto):

```
$ openssl s_client -connect localhost:8443 -servername localhost -CAfile client/root_ca.crt -brief </dev/null
Connecting to 127.0.0.1
CONNECTION ESTABLISHED
Protocol version: TLSv1.3
Ciphersuite: TLS_AES_256_GCM_SHA384
Peer certificate: C=IT, O=Homework System Security, CN=localhost
Hash used: SHA256
Signature type: rsa_pss_rsae_sha256
Verification: OK
Peer Temp Key: X25519, 253 bits
DONE
```

Catena inviata dal server:

```
$ openssl s_client -connect localhost:8443 -servername localhost -CAfile client/root_ca.crt </dev/null 2>/dev/null | grep -E '^ *[0-9] s:|^ *i:|Verify return code'
 0 s:C=IT, O=Homework System Security, CN=localhost
   i:C=IT, O=Homework System Security, CN=Intermediate CA Homework
 1 s:C=IT, O=Homework System Security, CN=Intermediate CA Homework
   i:C=IT, O=Homework System Security, CN=Root CA Homework
Verify return code: 0 (ok)
    Verify return code: 0 (ok)
    Verify return code: 0 (ok)
```

Dall'output completo di `s_client` (lanciato una volta senza `</dev/null`; estratto, senza il certificato PEM e senza i segreti di sessione):

```
depth=2 C=IT, O=Homework System Security, CN=Root CA Homework
verify return:1
depth=1 C=IT, O=Homework System Security, CN=Intermediate CA Homework
verify return:1
depth=0 C=IT, O=Homework System Security, CN=localhost
verify return:1
---
Certificate chain
 0 s:C=IT, O=Homework System Security, CN=localhost
   i:C=IT, O=Homework System Security, CN=Intermediate CA Homework
   a:PKEY: RSA, 2048 (bit); sigalg: sha256WithRSAEncryption
   v:NotBefore: Nov  6 12:35:07 2026 GMT; NotAfter: Nov  6 12:35:07 2027 GMT
 1 s:C=IT, O=Homework System Security, CN=Intermediate CA Homework
   i:C=IT, O=Homework System Security, CN=Root CA Homework
   a:PKEY: RSA, 3072 (bit); sigalg: sha256WithRSAEncryption
   v:NotBefore: Nov  6 11:22:32 2026 GMT; NotAfter: Nov  5 11:22:32 2031 GMT
---
Peer signing digest: SHA256
Peer signature type: rsa_pss_rsae_sha256
Peer Temp Key: X25519, 253 bits
SSL handshake has read 2823 bytes and written 1629 bytes
Verification: OK
New, TLSv1.3, Cipher is TLS_AES_256_GCM_SHA384
Server public key is 2048 bit
This TLS version forbids renegotiation.
Compression: NONE
No ALPN negotiated
Verify return code: 0 (ok)
---
Post-Handshake New Session Ticket arrived:
    Protocol  : TLSv1.3
    TLS session ticket lifetime hint: 300 (seconds)
(… un secondo ticket identico …)
read R BLOCK
closed
```

```
$ curl -i https://localhost:8443/
curl: (60) schannel: SEC_E_UNTRUSTED_ROOT (0x80090325) - Catena di certificati emessa da una Autorità di certificazione non disponibile nell'elenco locale.

$ curl -i --cacert client/root_ca.crt --ssl-revoke-best-effort https://localhost:8443/
HTTP/1.1 200 OK
Date: Wed, 25 Nov 2026 16:33:19 GMT
Server: Apache/2.4.49 (Unix) OpenSSL/1.1.1d
Last-Modified: Mon, 11 Jun 2007 18:53:14 GMT
ETag: "2d-432a5e4a73a80"
Accept-Ranges: bytes
Content-Length: 45
Content-Type: text/html

<html><body><h1>It works!</h1></body></html>
```

**Osservazioni:**

| Elemento | Valore | Significato |
|---|---|---|
| Protocollo | TLS 1.3 | client e server hanno negoziato la versione più alta che entrambi supportano. **Non** dice quali versioni vecchie il server accetterebbe ancora (`SSLProtocol all -SSLv3` di fabbrica ammette anche TLS 1.0 e 1.1): verifica nella parte 3 |
| Ciphersuite | `TLS_AES_256_GCM_SHA384` | cifratura AES-256 in modalità GCM (cifratura **autenticata**, AEAD) e SHA-384 per la derivazione delle chiavi |
| Scambio di chiavi | `X25519` | Diffie-Hellman effimero su curva ellittica: ogni connessione ha chiavi nuove, quindi c'è *forward secrecy* (rubare in futuro la chiave privata del server non permette di decifrare il traffico registrato oggi) |
| Firma del server | `rsa_pss_rsae_sha256` | il server dimostra di possedere la chiave privata firmando l'handshake con RSA-PSS (lo schema di firma RSA richiesto da TLS 1.3) |
| Catena | `0` server → `1` Intermedia | il server invia certificato + Intermedia, **non** la Root (la Root deve già averla il client). `depth=2/1/0`: la verifica risale dalla Root (2) al server (0), tutte con esito positivo |
| Chiavi | server RSA 2048, Intermedia RSA 3072 | dimensioni coerenti con l'HW1; la CA, che vive più a lungo (fino al 2031), ha una chiave più robusta |
| `Verification: OK` / `Verify return code: 0 (ok)` | | catena valida rispetto alla Root CA indicata con `-CAfile`. Nel `grep` compare tre volte: riepilogo della connessione più una volta per ciascun *session ticket* |
| `Compression: NONE` | | nessuna compressione TLS (protezione da CRIME) |
| `No ALPN negotiated` | | nessun HTTP/2: `mod_http2` non è caricato |
| 2 *New Session Ticket*, `lifetime hint: 300` | | in TLS 1.3 il server invia dopo l'handshake dei *ticket* per riprendere la sessione senza rifare l'handshake completo; 300 s = `SSLSessionCacheTimeout 300` di `httpd-ssl.conf`. I ticket vanno considerati nell'hardening (parte 3) |
| `read R BLOCK` … `closed` | | senza `</dev/null` `s_client` resta in attesa di input; è il server a chiudere la connessione inattiva |
| `curl` senza `--cacert` | `SEC_E_UNTRUSTED_ROOT` | Windows non conosce la Root CA dell'HW1: la catena è corretta ma non porta a una CA fidata. È il comportamento giusto: un certificato firmato da una CA sconosciuta va rifiutato |
| `curl` con `--cacert` | `200 OK` | HTTPS funzionante. L'header `Server: Apache/2.4.49 (Unix) OpenSSL/1.1.1d` ora rivela anche la versione di OpenSSL (vedi 2.4) |

Nota: l'output completo di `s_client` contiene anche la *Resumption PSK* e il contenuto dei *session ticket*, cioè segreti della sessione; per questo non sono riportati negli appunti.

### 2.6 Root CA nel trust store di Windows: scelta di non installarla

Perché il browser si fidi del server senza avvisi, la Root CA dell'HW1 andrebbe aggiunta alle *Autorità di certificazione radice attendibili* di Windows (archivio usato da Chrome, Edge e dal curl di Git Bash), per esempio con `certutil -user -addstore Root client/root_ca.crt`.

**Scelta: non installarla.** Una Root CA nel trust store rende valido sul PC **qualsiasi** certificato che essa firmi, per qualunque sito. La chiave privata della Root dell'HW1 (`root_ca.key`) è salvata non cifrata e sincronizzata su OneDrive: chi la ottenesse potrebbe emettere certificati falsi accettati dal PC e intercettare il traffico HTTPS (*man-in-the-middle*). Per un laboratorio il rischio non è giustificato. La fiducia nella Root resta quindi limitata ai singoli comandi (`-CAfile` per openssl, `--cacert` per curl), come al passo 2.5. In un browser il sito mostrerebbe l'avviso "La connessione non è privata": è il comportamento corretto per un certificato emesso da una CA che il sistema non conosce.

In un ambiente reale si userebbe un certificato di una CA pubblica (es. Let's Encrypt) oppure, in azienda, una CA interna distribuita ai dispositivi gestiti con le policy di sistema, con la chiave della CA protetta (cifrata, offline o in un HSM).

**Nota (26/11/2026):** il lavoro del gruppo è stato spostato su un repository GitHub pubblico che contiene, per scelta, anche le chiavi private della PKI dell'HW1 (`root_ca.key`, `inter_ca.key`, `server.key`). Da questo momento le chiavi vanno considerate **compromesse**: chiunque può emettere certificati firmati da questa Root. È la conferma pratica della scelta di non installarla nel trust store. Per un laboratorio dimostrativo che gira solo su `127.0.0.1` va bene; per un server reale chiave e certificato andrebbero rigenerati e la chiave non dovrebbe mai uscire dal server.

---

## 3. Configurazione sicura secondo le linee guida

**Obiettivo:** applicare al server le raccomandazioni di configurazione sicura del **CIS Benchmark**, il riferimento principale, con richiami alla documentazione Apache e a OWASP. Per ogni capitolo CIS si riportano: la verifica (*Audit*) del benchmark, cosa è stato **riscontrato** e le **modifiche** fatte (*Remediation*). Le raccomandazioni già soddisfatte sono indicate come conformi.

**CIS Apache HTTP Server 2.4 Benchmark v2.4.0.** Le raccomandazioni sono raggruppate in 12 capitoli; ognuna ha un *profilo* (Level 1 = misure di base, con impatto minimo sul servizio; Level 2 = difesa più profonda, con possibile impatto), un tipo (*Automated* = verificabile in modo automatico, *Manual* = richiede una valutazione), una procedura di verifica (*Audit*) e una di correzione (*Remediation*).

| Capitolo CIS | Argomento | Dove |
|---|---|---|
| 1 | Pianificazione e installazione | 3.B |
| 2 | Minimizzare i moduli | 3.B |
| 3 | Principi, permessi e proprietà dei file | 3.B |
| 4 | Controllo degli accessi | 3.B |
| 5 | Ridurre funzionalità, contenuti e opzioni | 3.B |
| 6 | Log, monitoraggio, manutenzione (patch) | 3.B e parte 4 |
| **7** | **Configurazione SSL/TLS** | **3.A** |
| 8 | Fuga di informazioni (*Information Leakage*) | 3.B |
| 9 | Mitigazione dei DoS (timeout, keep-alive) | 3.B |
| 10 | Limiti sulle richieste | 3.B |
| 11, 12 | SELinux / AppArmor | da valutare: riguardano il sistema operativo host, non la configurazione di Apache |

### 3.A SSL/TLS (CIS capitolo 7)

**Strumento di verifica: sslscan.** È lo scanner indicato dal CIS nell'*Audit* delle raccomandazioni sui cifrari (7.5, 7.8, 7.12). Elenca protocolli, cifrari accettati, rinegoziazione, compressione e certificato. Per redirect e HSTS si usa `curl -I`, perché sslscan non legge gli header HTTP.

```bash
docker build -t sslscan:2.2.4 https://github.com/rbsec/sslscan.git#2.2.4
docker run --rm --network container:apache-hw3 sslscan:2.2.4 --no-colour --ipv4 --show-certificate localhost:443 > scansioni/sslscan_dopo.txt
```

- L'immagine viene costruita dal repository ufficiale, alla release 2.2.4. sslscan include una propria copia di OpenSSL che supporta anche protocolli e cifrari vecchi: solo così può verificare se il server li accetta.
- `--network container:apache-hw3` fa condividere a sslscan la rete del container di Apache: `localhost:443` è direttamente il server.
- Risultati completi: `scansioni/sslscan_prima.txt` (prima delle modifiche) e `scansioni/sslscan_dopo.txt` (alla fine).

Nota: dal 26/11/2026 il lavoro è nel repository GitHub del gruppo. Il container è stato ricreato dalla nuova cartella (`docker compose down` nella vecchia, `docker compose up -d` nella nuova), così i bind mount puntano al repository.

| CIS | Perché | Riscontrato | Modifica | Esito |
|---|---|---|---|---|
| 7.1 mod_ssl installato | senza mod_ssl Apache non parla HTTPS: tutto il traffico, comprese password e cookie, viaggia in chiaro | caricato (passo 2.2) | nessuna | conforme |
| 7.2 certificato valido e fidato | il certificato firmato da una CA fidata permette al client di verificare che sta parlando con il server vero e non con un impostore (*man-in-the-middle*) | catena valida, emessa dalla CA privata dell'HW1 (2.5, 2.6) | nessuna: accettato per il laboratorio; in produzione servirebbe una CA pubblica | conforme per il laboratorio |
| 7.3 chiave privata protetta (`root:root`, `0400`) | chi ottiene la chiave privata può fingersi il server e, con i cifrari senza *forward secrecy*, decifrare il traffico registrato. Solo root (il processo padre, all'avvio) deve poterla leggere | `server.key` con permessi `0777`: il bind mount da Windows non conserva i permessi Unix, e l'utente `daemon` dei processi di Apache poteva leggere la chiave | chiave spostata in `secrets/` e copiata in un volume Docker con `0400 root:root`, montato in `/usr/local/apache2/private`; `SSLCertificateKeyFile` aggiornato | conforme: `-r-------- root root`, `daemon` non legge la chiave |
| 7.4 TLS 1.0 e 1.1 disabilitati | TLS 1.0 è vulnerabile a BEAST (cifrari CBC); TLS 1.0 e 1.1 non hanno cifrari AEAD e firmano l'handshake con MD5/SHA-1. Sono deprecati dalla RFC 8996 | accettati (`SSLProtocol all -SSLv3`) | `SSLProtocol -all +TLSv1.2 +TLSv1.3` | conforme: sslscan `TLSv1.0 disabled`, `TLSv1.1 disabled` |
| 7.5 cifrari deboli disabilitati | i cifrari NULL non cifrano, gli aNULL non autenticano il server (*man-in-the-middle*), RC4 è rotto. Con `SSLHonorCipherOrder on` è il server a scegliere il cifrario, quindi un client (o un attaccante) non può imporne uno debole | nessun cifrario debole accettato (Apache esclude NULL e aNULL di default), ma `SSLCipherSuite` non conteneva `!NULL:!SSLv2:!aNULL` | esclusioni aggiunte (poi incluse nella stringa della 7.12); `SSLHonorCipherOrder on` già presente | conforme |
| 7.6 rinegoziazione insicura disabilitata | con la rinegoziazione insicura (CVE-2009-3555) un attaccante in mezzo può inserire dati suoi all'inizio della sessione di un altro utente | `SSLInsecureRenegotiation` assente (predefinito `off`); sslscan: `Session renegotiation not supported` | nessuna | conforme |
| 7.7 compressione disabilitata | se i dati vengono compressi prima di essere cifrati, la lunghezza del messaggio cifrato rivela informazioni sul contenuto: l'attacco CRIME la usa per ricostruire i cookie di sessione | `SSLCompression` assente (predefinito `off`); sslscan: `Compression disabled` | nessuna | conforme |
| 7.8 cifrari di media robustezza (3DES, IDEA) disabilitati | cifrano blocchi di 64 bit: dopo qualche decina di GB con la stessa chiave compaiono blocchi cifrati uguali che rivelano parti del testo in chiaro (SWEET32, CVE-2016-2183) | nessuno accettato, ma in `SSLCipherSuite` mancava `!IDEA` | `!IDEA` aggiunto (poi incluso nella stringa della 7.12) | conforme: `sslscan … \| grep -cE 'IDEA\|DES'` → `0` |
| 7.9 tutto il contenuto via HTTPS | in HTTP il browser non può autenticare il server né verificare che la pagina non sia stata modificata: chi sta in mezzo può leggere o alterare i contenuti | `http://localhost:8080/` restituiva la pagina del sito | `Redirect permanent / https://localhost:8443/` in un `<VirtualHost *:80>` in `httpd.conf` | conforme: HTTP risponde `301` verso HTTPS |
| 7.10 OCSP stapling (Level 2) | permette al client di sapere se il certificato è stato revocato senza contattare la CA (più veloce, e la CA non vede quali siti visita l'utente) | il certificato non contiene un indirizzo OCSP: la PKI dell'HW1 non ha un servizio OCSP. Attivandolo, Apache registra gli errori AH02218 e AH02604 | nessuna | **non applicabile** |
| 7.11 HSTS | con il solo redirect la **prima** richiesta HTTP parte in chiaro e può essere intercettata (*SSL stripping*). Con HSTS il browser, per `max-age` secondi, usa solo HTTPS con il sito | header `Strict-Transport-Security` assente | `Header always set Strict-Transport-Security "max-age=600"` in `httpd-ssl.conf`, a livello di server | conforme: header presente nelle risposte HTTPS |
| 7.12 solo cifrari con *forward secrecy* (Level 2) | con lo scambio di chiavi RSA chi registra il traffico e in seguito ottiene `server.key` decifra **tutte** le sessioni passate. Con ECDHE/DHE ogni sessione usa chiavi temporanee poi cancellate | 17 cifrari TLS 1.2 con scambio di chiavi RSA (es. `AES256-GCM-SHA384`) | `SSLCipherSuite ECDHE:DHE:!NULL:!SSLv2:!RC4:!aNULL:!3DES:!IDEA` (valore del CIS) | conforme: cifrari TLS 1.2 da 46 a 29, nessuno con scambio RSA |

**Configurazione risultante** (solo le righe modificate o aggiunte):

```apache
# conf/extra/httpd-ssl.conf
SSLCipherSuite ECDHE:DHE:!NULL:!SSLv2:!RC4:!aNULL:!3DES:!IDEA           # 7.5, 7.8, 7.12
SSLHonorCipherOrder on                                                  # 7.5 (già presente)
SSLProtocol -all +TLSv1.2 +TLSv1.3                                      # 7.4
Header always set Strict-Transport-Security "max-age=600"               # 7.11
SSLCertificateKeyFile "/usr/local/apache2/private/server.key"           # 7.3

# conf/httpd.conf (in fondo)
<VirtualHost *:80>                                                      # 7.9
    ServerName localhost
    Redirect permanent / https://localhost:8443/
</VirtualHost>
```

```yaml
# compose.yaml (7.3)
    volumes:
      - apache-hw3-key:/usr/local/apache2/private:ro
volumes:
  apache-hw3-key:
    external: true
```

**Note:**

- **7.3, preparazione del volume.** Va fatta una volta su ogni PC, prima di `docker compose up -d`:
  ```bash
  docker volume create apache-hw3-key
  MSYS_NO_PATHCONV=1 docker run --rm -v apache-hw3-key:/key -v "$(pwd -W)/secrets:/src:ro" httpd:2.4.49 install -o root -g root -m 0400 /src/server.key /key/server.key
  ```
  La chiave la legge il processo padre di Apache, che gira come root, all'avvio. I processi figli girano come `daemon` e rispondono alle richieste: se un attaccante ne prende il controllo, non può leggere la chiave.
- **7.9.** Il redirect sta dentro `<VirtualHost *:80>` perché le direttive della configurazione generale vengono ereditate dai virtual host: un `Redirect` globale finirebbe anche nel sito HTTPS, che reindirizzerebbe verso se stesso all'infinito.
- **7.11.** `max-age=600` è il valore del CIS, che ne richiede almeno 480. È volutamente breve: HSTS vale per tutto l'host `localhost`, su qualsiasi porta.
- **7.12, verifica CIS.** `grep -E '^(Accepted|Preferred) +TLSv1\.2' scansioni/sslscan_dopo.txt | grep -vE ' (ECDHE|DHE)-'` deve restituire solo cifrari effimeri. Resta `TLS_DHE_RSA_WITH_SEED_CBC_SHA`, che è un cifrario DHE scritto con il nome IANA: un falso positivo del filtro.
- **Oltre il CIS.** La stringa del CIS lascia attivi cifrari con *forward secrecy* ma non AEAD (CBC, CCM8, SEED). Il profilo *Intermediate* di Mozilla e l'OWASP *TLS Cheat Sheet* ammetterebbero solo AES-GCM e ChaCha20-Poly1305: è un possibile miglioramento.

Riferimenti: CIS Apache 2.4 Benchmark v2.4.0, capitolo 7; documentazione di mod_ssl; OWASP *Transport Layer Security Cheat Sheet* e *HTTP Strict Transport Security Cheat Sheet*; WSTG-CRYP-01.

### 3.B Configurazione del web server (CIS capitoli 1-6 e 8-10)

Per ogni capitolo CIS: cosa è stato **riscontrato** con il comando di verifica (*Audit*) del benchmark e quali **modifiche** sono state fatte (*Remediation*). Le raccomandazioni già soddisfatte sono indicate come conformi, senza modifiche.

#### Capitolo 1: pianificazione e installazione

Nessuna modifica: raccomandazioni organizzative, già soddisfatte.

| CIS | Raccomandazione | Esito |
|---|---|---|
| 1.1 | pianificazione prima dell'installazione | conforme: scelte documentate nella parte 0 |
| 1.2 | server dedicato, senza altri servizi | conforme: il container esegue solo Apache |
| 1.3 | installazione da binari ufficiali | conforme: immagine Docker ufficiale `httpd` |

#### Capitolo 2: ridurre i moduli

Ogni modulo caricato è codice in più che un attaccante può sfruttare: il CIS chiede di tenere solo quelli necessari.

**Verifica CIS:** `docker exec apache-hw3 httpd -M 2>/dev/null | grep -E 'auth|ldap|log_config|dav|status|autoindex|proxy|userdir|info'`

| CIS | Perché | Riscontrato | Modifica (`conf/httpd.conf`) |
|---|---|---|---|
| 2.1 solo i moduli di autenticazione necessari | meno moduli vuol dire meno "porte d'ingresso" e meno codice che può contenere vulnerabilità | caricati 7 moduli `authn_*`/`authz_*`/`auth_*`, ma il sito non usa autenticazione: serve solo `authz_core` (`Require all granted/denied`) | commentati i `LoadModule` di `authn_file`, `authn_core`, `authz_host`, `authz_groupfile`, `authz_user` (righe 69, 74-77) |
| 2.2 modulo dei log abilitato | senza log non si possono rilevare né ricostruire gli attacchi | `log_config` caricato | nessuna (conforme) |
| 2.3 WebDAV disabilitato | WebDAV permette di creare, modificare e cancellare file sul server tramite HTTP | non caricato | nessuna (conforme) |
| 2.4 `mod_status` disabilitato | la pagina `/server-status` rivela richieste in corso, URL e indirizzi IP dei client | caricato | commentato `LoadModule status_module` (riga 178) |
| 2.5 `mod_autoindex` disabilitato | nelle cartelle senza `index.html` mostra l'elenco dei file: un attaccante può trovare file non pensati per essere pubblici (backup, configurazioni) | caricato | commentato `LoadModule autoindex_module` (riga 179) |
| 2.6 proxy disabilitati | un proxy configurato male può essere usato da terzi per attaccare altri sistemi nascondendosi dietro il server (*open proxy*) | non caricati | nessuna (conforme) |
| 2.7 `mod_userdir` disabilitato | pubblica le cartelle personali degli utenti (`/~utente`) e rivela i nomi degli account | non caricato | nessuna (conforme) |
| 2.8 `mod_info` disabilitato | la pagina `/server-info` mostra l'intera configurazione del server | non caricato | nessuna (conforme) |
| 2.9 autenticazione Basic e Digest disabilitata | Basic invia le credenziali solo codificate in Base64 (leggibili da chiunque le intercetti); Digest usa MD5, ormai debole | `auth_basic` caricato, non usato | commentato `LoadModule auth_basic_module` (riga 85) |

**Esito:** tra i moduli controllati restano solo `authz_core_module` e `log_config_module`; `httpd -t` → `Syntax OK`, il sito HTTPS risponde `200 OK`. Capitolo 2 → **conforme**.

#### Capitolo 3: utenti, permessi e proprietà dei file

Apache viene avviato come root, che serve per aprire le porte 80 e 443 e leggere la chiave, poi fa girare i processi che rispondono alle richieste con un utente non privilegiato. Il capitolo 3 controlla che quell'utente sia dedicato e innocuo, e che i file del server siano modificabili solo da root.

**Verifica CIS** (comandi dell'*Audit*, eseguiti nel container con `MSYS_NO_PATHCONV=1 docker exec apache-hw3 …`):

```bash
grep -iE '^(User|Group)' /usr/local/apache2/conf/httpd.conf; id apache    # 3.1
grep '^apache:' /etc/passwd                                                # 3.2
passwd -S apache                                                           # 3.3
find /usr/local/apache2 \! -user root -ls                                  # 3.4
find /usr/local/apache2 -path /usr/local/apache2/htdocs -prune -o \! -group root -ls   # 3.5
find -L /usr/local/apache2 \! -type l -perm /o=w -ls                       # 3.6
find -L /usr/local/apache2 \! -type l -perm /g=w -ls                       # 3.11
```

| CIS | Perché | Riscontrato | Modifica |
|---|---|---|---|
| 3.1 Apache gira con un utente non root dedicato | i processi che rispondono alle richieste sono quelli esposti agli attacchi: devono avere meno privilegi possibile. Il CIS vieta `daemon`/`nobody`, perché sono condivisi con altri servizi: un attaccante otterrebbe anche l'accesso ai loro file | `User daemon`, `Group daemon` (righe 210-211); l'utente `apache` non esiste | creato l'utente di sistema `apache` (UID < 1000) nell'immagine; `User apache`, `Group apache` |
| 3.2 l'utente di Apache non ha una shell valida | se qualcuno ottenesse le credenziali dell'account, non potrebbe aprire una sessione interattiva | `daemon` ha `/usr/sbin/nologin` | `apache` creato con shell `/usr/sbin/nologin` |
| 3.3 l'utente di Apache è bloccato | un account senza password utilizzabile non può essere usato per accedere | `daemon` bloccato (`L`) | `apache` creato senza password, quindi bloccato (`L`) |
| 3.4 i file di Apache appartengono a root | solo root deve poter cambiare programmi e configurazione: se i file appartenessero a un altro utente, chi lo controlla potrebbe modificarli | `/usr/local/apache2` di proprietà `www-data`, le icone di `504` (l'utente di chi ha creato l'archivio originale) | `chown -R root:root /usr/local/apache2` nell'immagine |
| 3.5 il gruppo dei file è root | come 3.4, per i permessi di gruppo | gruppo `www-data` e `staff` sugli stessi file | come sopra |
| 3.6 nessuno, oltre al proprietario, può scrivere | un file scrivibile da tutti può essere modificato da qualsiasi processo, compreso un processo di Apache compromesso | 36 file e cartelle con permessi `0777`, tutti dentro `conf` e `htdocs`: è l'effetto del bind mount da Windows (come per la 7.3) | nessuna: le due cartelle sono montate in **sola lettura** (`:ro`), quindi nessun processo del container può scriverci, nemmeno root (`touch` → `Read-only file system`). I permessi `0777` sono solo apparenti |
| 3.7 cartella dei core dump protetta | un core dump contiene la memoria del processo, chiavi comprese | `CoreDumpDirectory` non impostata | nessuna (conforme) |
| 3.8 file di lock protetto | un file di lock manipolabile può bloccare il server | `Mutex` non impostata: il meccanismo predefinito non usa file | nessuna (conforme) |
| 3.9 file del PID protetto | chi può modificare il file con il PID può far inviare segnali (es. arresto) a un altro processo | `logs/httpd.pid` in `logs/`, cartella `root:root` `0755`, fuori dalla document root | nessuna (conforme) |
| 3.10 file dello scoreboard protetto | lo scoreboard contiene lo stato dei processi figli | `ScoreBoardFile` non impostata (in memoria) | nessuna (conforme) |
| 3.11 niente scrittura di gruppo sui file di Apache | come 3.6, per il gruppo | stessi 36 elementi del bind mount | nessuna: sola lettura, come 3.6 |
| 3.12 niente scrittura del gruppo di Apache sulla document root | se il gruppo di Apache potesse scrivere in `htdocs`, un processo compromesso potrebbe modificare il sito (*defacement*) o caricare file malevoli | `htdocs` di gruppo root, montato in sola lettura | nessuna (conforme) |
| 3.13 cartelle scrivibili per le applicazioni controllate | — | nessuna applicazione con cartelle scrivibili | nessuna (non applicabile) |

**Modifiche.** L'immagine ufficiale va estesa con un `Dockerfile` (`HW3/docker/Dockerfile`):

```dockerfile
FROM httpd:2.4.49
# CIS 3.1-3.3: utente di sistema dedicato, senza shell, con account bloccato
RUN groupadd -r apache \
 && useradd -r -g apache -d /var/www -s /usr/sbin/nologin apache
# CIS 3.4-3.5: file di Apache di proprietà root:root
RUN chown -R root:root /usr/local/apache2
```

| Istruzione | Significato |
|---|---|
| `FROM httpd:2.4.49` | parte dall'immagine ufficiale usata finora |
| `groupadd -r apache` | crea il gruppo `apache`; `-r` = gruppo di sistema |
| `useradd -r -g apache -d /var/www -s /usr/sbin/nologin apache` | crea l'utente di sistema `apache` (`-r`: UID sotto 1000), nel gruppo `apache`, con cartella `/var/www` e senza shell. Senza password l'account è bloccato |
| `chown -R root:root /usr/local/apache2` | rende root proprietario di tutti i file di Apache |

In `compose.yaml`, `image: httpd:2.4.49` diventa `build: ./docker` (con `image: apache-hw3:2.4.49-cis` come nome dell'immagine costruita). In `conf/httpd.conf`, `User daemon` e `Group daemon` diventano `User apache` e `Group apache`. Applicazione: `docker compose up -d --build`.

**Esito:** `User apache`/`Group apache`; `uid=999(apache)` (account di sistema, UID < 1000), shell `/usr/sbin/nologin`, account bloccato (`passwd -S` → `L`); `docker top`: processo padre `root`, figli con UID `999`; i `find` dei punti 3.4 e 3.5 non trovano file; `touch` in `conf` → `Read-only file system`; HTTPS `200 OK`. Capitolo 3 → **conforme**. Per il gruppo: dopo un `git pull` che modifica il `Dockerfile` serve `docker compose up -d --build`.

#### Capitolo 4: controllo degli accessi

Nessuna modifica: la configurazione predefinita di Apache 2.4 è già conforme.

**Verifica CIS:** blocchi `<Directory>` e direttive di accesso nei file di configurazione attivi (`httpd.conf` e file inclusi):

```bash
grep -nE '^\s*(<Directory|AllowOverride|Require)' conf/httpd.conf
grep -rniE '^\s*(AllowOverrideList|Order|Allow\s+from|Deny\s+from)' conf --exclude-dir=original    # nessun risultato
```

| CIS | Perché | Riscontrato | Esito |
|---|---|---|---|
| 4.1 accesso alla radice del file system negato per default | se un errore di configurazione (un `Alias`, un link simbolico) puntasse fuori dal sito, Apache non deve servire file di sistema come `/etc/passwd`: si nega tutto e si apre solo ciò che serve | `<Directory />` con `Require all denied` (righe 248-251) | conforme |
| 4.2 accesso appropriato ai contenuti web | i permessi di accesso devono essere quelli voluti, espressi con la sintassi moderna `Require`, e non con `Order/Allow/Deny` (deprecata dalla 2.4) | `htdocs`: `Require all granted` (sito pubblico); nessuna direttiva `Order`/`Allow`/`Deny` | conforme |
| 4.3 `AllowOverride None` sulla radice | con `AllowOverride` attivo un file `.htaccess` messo in una cartella potrebbe cambiare la configurazione del server (per esempio riabilitare opzioni disattivate) | `<Directory />` con un solo `AllowOverride none`; nessun `AllowOverrideList` | conforme |
| 4.4 `AllowOverride None` su tutte le cartelle | come 4.3, per tutte le cartelle; inoltre Apache non deve cercare `.htaccess` a ogni richiesta | `AllowOverride None` anche su `htdocs` (riga 286) e `cgi-bin` (riga 399) | conforme |

`conf/extra/httpd-userdir.conf` contiene `AllowOverride FileInfo AuthConfig Limit Indexes`, ma il file non è incluso in `httpd.conf` (riga `Include` commentata) e `mod_userdir` non è caricato (2.7): non fa parte della configurazione attiva.

**Esito:** capitolo 4 → **conforme**, nessuna modifica.

#### Capitolo 5: ridurre funzionalità, contenuti e opzioni

Il capitolo ha 18 raccomandazioni. Le modifiche sono state applicate in cinque gruppi: **A** opzioni e contenuti predefiniti (5.1-5.6), **B** metodi e versioni di HTTP (5.7-5.9), **C** file sensibili (5.10-5.13), **D** indirizzi IP (5.14-5.15), **E** header di sicurezza (5.16-5.18).

**Verifica CIS:** lettura dei blocchi `<Directory>` in `httpd.conf`, più richieste di prova al server:

```bash
grep -nE '^\s*(<Directory|Options|TraceEnable|<Files|<LimitExcept|Listen)' conf/httpd.conf conf/extra/httpd-ssl.conf
for u in /cgi-bin/printenv /cgi-bin/test-cgi /icons/ /manual/ /server-status; do curl -sk -o /dev/null -w "$u %{http_code}\n" https://localhost:8443$u; done
curl -sk -X OPTIONS -D - -o /dev/null https://localhost:8443/ | grep -i allow     # metodi ammessi
curl -sk -X TRACE -o /dev/null -w '%{http_code}\n' https://localhost:8443/       # TRACE
curl -sk --http1.0 -o /dev/null -w '%{http_code}\n' https://localhost:8443/      # HTTP/1.0
curl -sk -o /dev/null -w '%{http_code}\n' https://127.0.0.1:8443/                # richiesta per indirizzo IP
```

(`-k` salta la verifica del certificato: qui serve solo il codice di risposta.)

**File di configurazione effettivamente caricati.** In `conf/extra/` ci sono molti file di esempio (`httpd-info.conf`, `httpd-manual.conf`, `httpd-userdir.conf`…), ma Apache legge solo `httpd.conf` e i file che questo include con una riga `Include` non commentata. Lo mostra `httpd -t -D DUMP_INCLUDES`:

```bash
docker exec apache-hw3 httpd -t -D DUMP_INCLUDES 2>/dev/null
```

```
Included configuration files:
  (*) /usr/local/apache2/conf/httpd.conf
    (542) /usr/local/apache2/conf/extra/httpd-ssl.conf
```

Sono attivi solo `httpd.conf` e `httpd-ssl.conf` (incluso alla riga 542). `httpd-info.conf`, che definisce le pagine `/server-status` e `/server-info`, esiste ma non è incluso (`#Include conf/extra/httpd-info.conf`, riga 522): il CIS 5.4 accetta proprio questa soluzione (*remove or comment out*).

| CIS (Level) | Perché | Riscontrato | Modifica | Gruppo |
|---|---|---|---|---|
| 5.1 `Options None` sulla radice (1) | le opzioni della radice valgono per ogni cartella senza una configurazione propria: devono essere tutte spente | `<Directory />` senza `Options`: vale il predefinito (`FollowSymLinks`) | `Options None` in `<Directory />` | A |
| 5.2 opzioni minime sulla document root (2) | `Indexes` mostra l'elenco dei file; `FollowSymLinks` fa seguire i link simbolici, che possono portare a file fuori dal sito (es. `/etc`) | `htdocs`: `Options Indexes FollowSymLinks` | `Options None` | A |
| 5.3 opzioni minime sulle altre cartelle (2) | `Includes` (SSI) permette alle pagine di eseguire comandi sul server | `cgi-bin`: `Options None`; nessun `Includes` | nessuna (conforme) | — |
| 5.4 contenuti predefiniti rimossi (1) | la pagina di benvenuto rivela che il server è un'installazione standard e aiuta a riconoscere software e versione; manuale e pagine di stato rivelano informazioni | (1) `index.html` è la pagina predefinita `It works!`; (2) manuale: non installato, perché l'immagine ufficiale non contiene `/usr/local/apache2/manual`, e `httpd-manual.conf` non è incluso (riga 528 commentata); (3-4) handler `server-status`/`server-info`: `httpd-info.conf` non incluso (riga 522) e moduli disattivati (2.4, 2.8); (5) nessun altro `SetHandler`. `/icons/`, `/manual/`, `/server-status` → `404` | solo il punto 1: `index.html` sostituito con una pagina del laboratorio. Gli altri punti sono già soddisfatti. Il comando di esempio del CIS `yum erase httpd-manual` vale per Red Hat, dove il manuale è un pacchetto separato: qui il sistema è Debian, non c'è `yum` e Apache è compilato in `/usr/local/apache2` | A |
| 5.5 script `printenv` rimosso (2) | se eseguito, stampa le variabili d'ambiente del server (percorsi, versioni, configurazione) ed è vulnerabile a XSS | `/cgi-bin/printenv` → `200`: i CGI non sono attivi, quindi il server **restituisce il codice sorgente** dello script | file rimosso dall'immagine (`Dockerfile`) | A |
| 5.6 script `test-cgi` rimosso (2) | come 5.5 | `/cgi-bin/test-cgi` → `200` (codice sorgente) | file rimosso dall'immagine | A |
| 5.7 metodi HTTP limitati (2) | ammettere solo i metodi necessari riduce la superficie d'attacco: `PUT` e `DELETE` permetterebbero di caricare o cancellare file se un modulo (es. WebDAV) li abilitasse | `Allow: GET,POST,OPTIONS,HEAD,TRACE`; nessuna limitazione in configurazione | in `htdocs` e `cgi-bin`, `Require all granted` spostato dentro `<Limit GET POST OPTIONS>` e aggiunto `<LimitExcept GET POST OPTIONS>` con `Require all denied` (metodo principale del CIS, vedi nota) | B |
| 5.8 `TRACE` disabilitato (1) | `TRACE` rimanda al client la richiesta ricevuta, header compresi: con il *Cross-Site Tracing* (XST) uno script può leggere i cookie, anche quelli `HttpOnly` | `TRACE` → `200` (segnalato anche da Nikto) | `TraceEnable off` | B |
| 5.9 versioni vecchie di HTTP rifiutate (1) | HTTP/1.0 e 0.9 non hanno l'header `Host` e sono usati soprattutto da strumenti automatici e attacchi | richiesta HTTP/1.0 → `200` | `mod_rewrite` con regola che accetta solo HTTP/1.1 | B |
| 5.10 accesso ai file `.ht*` negato (1) | `.htaccess` e `.htpasswd` contengono configurazione e hash di password | `<Files ".ht*">` con `Require all denied` (configurazione predefinita, equivalente a quella del CIS) | nessuna (conforme) | — |
| 5.11 accesso ai file `.git` negato (1) | se un repository Git finisce nella document root, chiunque può scaricare codice sorgente e cronologia, compresi eventuali segreti | nessuna regola | `<FilesMatch "/\.git">` e `<DirectoryMatch "/\.git">` con `Require all denied` (valori del CIS), più una regola `mod_rewrite` di rinforzo (vedi nota) | C |
| 5.12 accesso ai file `.svn` negato (1) | come 5.11, per Subversion | nessuna regola | `<FilesMatch "/\.svn">` con `Require all denied` (valore del CIS), più la stessa regola di rinforzo | C |
| 5.13 solo le estensioni previste (2) | file dimenticati nella document root (`.bak`, `.old`, `.sql`, `.conf`) potrebbero essere scaricati: si ammettono solo i tipi previsti (lista bianca) | nessuna regola: ogni tipo di file è servito | `<FilesMatch "^.*$">` che nega tutto, poi `<FilesMatch>` che ammette solo le estensioni previste, con due adattamenti (vedi nota) | C |
| 5.14 richieste per indirizzo IP rifiutate (2) | worm e scanner automatici cercano i server per indirizzo IP, mentre gli utenti veri usano il nome del sito (header `Host`) | `https://127.0.0.1:8443/` → `200` | regola `mod_rewrite` del CIS con `localhost` come nome atteso: `RewriteCond %{HTTP_HOST} !^localhost [NC]`, `RewriteCond %{REQUEST_URI} !^/error [NC]`, `RewriteRule ^.(.*) - [L,F]` | D |
| 5.15 `Listen` con indirizzo IP esplicito (2) | ascoltare su tutte le interfacce espone il servizio anche su reti dove non dovrebbe esserlo | `Listen 80`, `Listen 443` senza indirizzo | nessuna: **controllo equivalente**. Nel container l'indirizzo della rete Docker può cambiare a ogni avvio, e `Listen 127.0.0.1` romperebbe l'inoltro delle porte di Docker. L'esposizione è limitata da `compose.yaml`, che pubblica le porte solo su `127.0.0.1` del PC (`docker port`: `80/tcp -> 127.0.0.1:8080`, `443/tcp -> 127.0.0.1:8443`): il server non è raggiungibile dalla rete locale | D |
| 5.16 *framing* limitato (2) | contro il *clickjacking*: un sito malevolo potrebbe includere il nostro in un `iframe` invisibile e far cliccare l'utente | header assente (segnalato anche da Nikto) | `Header always append Content-Security-Policy "frame-ancestors 'self'"` | E |
| 5.17 `Referrer-Policy` impostato (2) | l'header `Referer` può rivelare ad altri siti gli URL visitati, compresi parametri e token | header assente | `Header set Referrer-Policy "no-referrer"`: il CIS non fissa il valore ("appropriato") e rimanda a OWASP; `no-referrer` è il valore raccomandato dall'OWASP *Secure Headers Project* | E |
| 5.18 `Permissions-Policy` impostato (2) | nega le funzioni del browser che il sito non usa: uno script o un `iframe` iniettato non potrebbe usarle | header assente | `Header set Permissions-Policy "geolocation=(), camera=(), microphone=()"`: `()` = funzione negata a tutti; il sito non usa nessuna delle tre | E |

**Esito.**

- **Gruppo A (5.1-5.6):** `Options None` su radice (riga 250), `htdocs` (280) e `cgi-bin` (401); nuova `index.html`; nel `Dockerfile` `RUN rm -f …/cgi-bin/printenv* …/cgi-bin/test-cgi`. Dopo `docker compose up -d --build`: `Syntax OK`, `/` → `200` con la nuova pagina, `/cgi-bin/printenv` e `/cgi-bin/test-cgi` → `404` → **conforme**.
- **Gruppo B (5.7-5.9):** `<Limit>`/`<LimitExcept>` in `htdocs` e `cgi-bin`; `LoadModule rewrite_module`; `TraceEnable off`; regola `RewriteCond %{THE_REQUEST} !HTTP/1\.1$` → `RewriteRule .* - [F]` a livello di server, con `RewriteEngine On` e `RewriteOptions Inherit` nei due virtual host (le regole di `mod_rewrite` non vengono ereditate da sole). Verifica: `GET`/`POST`/`OPTIONS` → `200`, `PUT`/`DELETE` → `403`, `TRACE` → `405`, HTTP/1.0 → `403`, HTTP/1.1 → `200` → **conforme**. Nota: i commenti nei file di Apache sono validi solo su righe intere che iniziano con `#`; un `#` in fondo a una direttiva viene letto come argomento e dà errore di sintassi (AH00526).
- **Gruppo C (5.10-5.13):** blocchi CIS per `.git` (5.11), `.svn` (5.12) ed estensioni ammesse (5.13), con le correzioni descritte nella nota sotto e la regola di rinforzo `RewriteRule "/\.(git|svn)(/|$)" - [F]`. Verifica: `index.html` → `200`, home `/` → `200`, `style.css` (estensione ammessa, file inesistente) → `404`, `backup.bak`, `.git/config`, `.git/nota.txt`, `.svn/entries`, `.htaccess` → `403`, `PUT` → `403` → **conforme**. Un `403` su un file inesistente conferma che la regola blocca la richiesta prima ancora di cercare il file.
- **Gruppo D (5.14-5.15):** regola 5.14 a livello di server, ereditata dai virtual host grazie a `RewriteOptions Inherit`. Verifica: `https://localhost:8443/` → `200`, `https://127.0.0.1:8443/` → `403`, header `Host: sito-falso.example` → `403`. 5.15: porte pubblicate solo su `127.0.0.1` → **conforme** (5.15 tramite controllo equivalente).
- **Gruppo E (5.16-5.18):** tre direttive `Header` a livello di server in `httpd.conf` (righe 603-607). Verifica con `curl -sI`: la risposta contiene `Content-Security-Policy: frame-ancestors 'self'`, `Referrer-Policy: no-referrer`, `Permissions-Policy: geolocation=(), camera=(), microphone=()`, oltre a `Strict-Transport-Security: max-age=600` (7.11) → **conforme**.

**Capitolo 5 → conforme** (5.15 tramite controllo equivalente di Docker). Restano visibili negli header `Server: Apache/2.4.49 (Unix) OpenSSL/1.1.1d` ed `ETag`: sono trattati dal capitolo 8.

*Nota sul gruppo C (5.11-5.13).* Gli esempi del CIS, applicati alla lettera, sono stati provati in un container di test con file finti (`.git/config`, `.git/nota.txt`, `.svn/entries`, `backup.bak`). Sono emersi tre problemi:

| Problema | Causa | Soluzione |
|---|---|---|
| la home page `/` riceveva `403` | la richiesta di una cartella ha un nome file vuoto, che non corrisponde a nessuna estensione ammessa | nell'espressione delle estensioni ammesse tutto il gruppo è reso facoltativo, `^( … )?$`, così è ammesso anche il nome vuoto: Apache può poi servire `index.html` |
| `PUT /index.html` tornava a `405` invece di `403` | il secondo blocco del CIS usa `Require all granted`, che per quei file sostituisce le regole sui metodi della 5.7 | al posto di `Require all granted` si usa `Require method GET POST OPTIONS`: accesso ammesso solo con i metodi della 5.7 |
| `/.git/nota.txt` e `/.svn/nota.txt` ricevevano `200` | Apache applica le sezioni nell'ordine `<Directory>` → `<Files>` → `<Location>`: il blocco delle estensioni ammesse (`<FilesMatch>`) viene dopo il blocco di `.git` (`<DirectoryMatch>`) e lo annulla. Inoltre `<FilesMatch "/\.svn">` da solo non blocca nulla, perché `FilesMatch` confronta solo il nome del file, che non contiene mai `/` | regola di rinforzo `RewriteRule "/\.(git|svn)(/|$)" - [F]`: `mod_rewrite` agisce prima dei controlli di accesso, quindi non può essere annullata dalle sezioni `<Files>` |

Con queste correzioni: `/`, `/index.html` e `/style.css` → `200`; `/backup.bak` e tutto ciò che sta sotto `.git` e `.svn` → `403`; `PUT`/`DELETE` → `403`. I blocchi richiesti dall'*Audit* del CIS sono tutti presenti.

*Nota sulla 5.7.* L'esempio del CIS (`<LimitExcept GET POST OPTIONS>` con `Require all denied`, aggiunto sotto `Require all granted`) è stato provato in un container di test e **non ha effetto** in questa configurazione. Apache 2.4 combina le direttive `Require` della stessa cartella con un "OR" implicito (`RequireAny`): `Require all granted` vale per tutti i metodi e prevale, quindi un metodo escluso riceveva ancora `200`. La soluzione è far valere `Require all granted` **solo** per i metodi ammessi, mettendolo dentro `<Limit GET POST OPTIONS>`: le due regole riguardano così metodi diversi e non si sovrappongono. Nella prova, un metodo escluso riceve `403`. In alternativa il CIS propone `AllowMethods` (`mod_allowmethods`), che funziona ma richiede un modulo in più, segnato come sperimentale nella documentazione di Apache: è stato quindi preferito il metodo principale, che usa solo `mod_authz_core`, già caricato. `GET` comprende anche `HEAD`.


#### Capitolo 6: log, monitoraggio e manutenzione

Nel container Apache scrive i log su **stdout** (accessi) e **stderr** (errori), le destinazioni impostate dall'immagine ufficiale: `/proc/self/fd/1` e `/proc/self/fd/2`. Docker li raccoglie e si leggono con `docker logs apache-hw3`. È il modo standard di gestire i log nei container: conservarli, ruotarli e inoltrarli tocca alla piattaforma, cioè a Docker.

**Verifica CIS:**

```bash
grep -nE '^\s*(LogLevel|ErrorLog|CustomLog|TransferLog|LogFormat)' conf/httpd.conf conf/extra/httpd-ssl.conf
docker inspect apache-hw3 --format '{{.HostConfig.LogConfig.Type}} {{.HostConfig.LogConfig.Config}}'
docker exec apache-hw3 httpd -M 2>/dev/null | grep security2_module      # 6.6
```

| CIS (Level) | Perché | Riscontrato | Modifica |
|---|---|---|---|
| 6.1 livello e destinazione del log degli errori (1) | senza un livello di dettaglio adeguato non si vedono i segnali di un attacco (es. molte richieste di file inesistenti da parte di uno scanner) | `LogLevel warn`; `ErrorLog /proc/self/fd/2` nel server e nel virtual host HTTPS | `LogLevel notice core:info` (valore raccomandato dal CIS) |
| 6.2 errori inviati a syslog (2) | un server di log centrale conserva i log anche se il server web viene compromesso o cancellato | errori su stderr, raccolti da Docker; nel laboratorio non c'è un server syslog | nessuna (non applicato). In produzione si userebbe il driver `syslog` di Docker (`logging: driver: syslog`) verso il server di log aziendale |
| 6.3 log degli accessi completo (1) | per ricostruire un incidente servono chi, quando, cosa, esito, da dove arrivava (`Referer`) e con quale programma (`User-Agent`) | `CustomLog … common`: mancano `Referer` e `User-Agent`; nel virtual host HTTPS `TransferLog`, con il formato predefinito | formato `combined` (quello indicato dal CIS) nel server e nel virtual host HTTPS (`TransferLog` → `CustomLog /proc/self/fd/1 combined`) |
| 6.4 conservazione e rotazione dei log (1) | senza rotazione i log crescono fino a riempire il disco (possibile DoS); senza conservazione non si possono indagare incidenti scoperti in ritardo | Docker usa il driver `json-file` **senza limiti**: il file cresce all'infinito | rotazione in `compose.yaml`: `max-size: "10m"`, `max-file: "5"`. Il CIS chiede di conservare almeno 13 settimane: la rotazione di Docker è per dimensione, non per tempo, quindi in produzione la conservazione si garantirebbe sul server di log centrale (6.2) |
| 6.5 patch applicate (1) | le versioni vecchie hanno vulnerabilità note e pubbliche | Apache **2.4.49** (settembre 2021) e OpenSSL **1.1.1d**: molto obsoleti, con vulnerabilità note | nessuna in questa fase: la versione è stata scelta volutamente vecchia. Analisi delle vulnerabilità e aggiornamento nella **parte 4** |
| 6.6 ModSecurity installato (2) | un *web application firewall* blocca attacchi noti (SQL injection, *path traversal*…) prima che arrivino all'applicazione | `security2_module` non caricato | nessuna in questa fase: ModSecurity non è incluso nell'immagine ufficiale `httpd` e andrebbe compilato per questa versione. Possibile mitigazione da valutare nella parte 4 |

**Modifiche:**

```apache
# conf/httpd.conf
LogLevel notice core:info                    # 6.1 (era: warn)
CustomLog /proc/self/fd/1 combined           # 6.3 (era: common)

# conf/extra/httpd-ssl.conf, virtual host HTTPS
CustomLog /proc/self/fd/1 combined           # 6.3 (era: TransferLog /proc/self/fd/1)
```

```yaml
# compose.yaml, servizio apache (6.4)
    logging:
      driver: json-file
      options:
        max-size: "10m"
        max-file: "5"
```

| Parte | Significato |
|---|---|
| `LogLevel notice core:info` | livello `notice` per tutti i moduli, `info` per il nucleo di Apache, che così registra anche le richieste di file inesistenti (`AH00128: File does not exist`) |
| `combined` | il formato `common` più `"%{Referer}i" "%{User-Agent}i"`, già definito in `httpd.conf` con `LogFormat` |
| `max-size: "10m"` | quando il log del container raggiunge 10 MB, Docker ne apre uno nuovo |
| `max-file: "5"` | Docker tiene al massimo 5 file (50 MB in tutto) e cancella il più vecchio |

**Nota sugli indirizzi dei client.** Con Docker Desktop tutte le richieste risultano provenire dal gateway della rete Docker (`172.18.0.1`), non dall'indirizzo reale del client: l'inoltro delle porte fa da intermediario. In produzione su Linux, con l'inoltro diretto, o dietro un *reverse proxy* con `X-Forwarded-For` (nota del CIS 6.3), si registrerebbe l'indirizzo reale.

**Esito:** `httpd -t` → `Syntax OK`. Nei log compaiono le righe `[core:info] … AH00128: File does not exist: …/nonesiste.html` (6.1) e le righe di accesso in formato `combined`, per esempio `172.18.0.1 - - [27/Nov/2026:21:16:46 +0000] "GET / HTTP/1.1" 200 183 "https://referer.example/" "Browser di prova"` (6.3). `docker inspect` → `json-file map[max-file:5 max-size:10m]` (6.4). Capitolo 6 → **conforme** per 6.1, 6.3 e 6.4; 6.2 e 6.6 (Level 2) non applicati, con motivazione; 6.5 rimandata alla parte 4.

Promemoria: le modifiche ai file in `conf/` richiedono `docker compose restart` (Apache legge la configurazione solo all'avvio); quelle a `compose.yaml` richiedono `docker compose up -d` (il container viene ricreato); quelle al `Dockerfile` richiedono `docker compose up -d --build`.

#### Capitolo 8: prevenzione della fuga di informazioni (*Information Leakage*)

Il capitolo 8 del CIS Apache HTTP Server 2.4 Benchmark riguarda le informazioni che Apache può rivelare attraverso le risposte HTTP e le pagine generate dal server. Esporre dettagli sulla versione, sulla configurazione o sulla struttura dei file può aiutare un attaccante a identificare il software utilizzato e a individuare vulnerabilità specifiche.

I controlli riguardano le direttive `ServerTokens` e `ServerSignature`, la rimozione dei contenuti predefiniti di Apache e la configurazione dell'header `ETag`.

##### 8.1 – Riduzione delle informazioni sulla versione del server (ServerTokens)

Il CIS, nella raccomandazione 8.1, richiede di impostare `ServerTokens` su `Prod` o `ProductOnly`.

Questa direttiva controlla le informazioni che Apache inserisce nell'header HTTP `Server`. Con la configurazione predefinita, il server può comunicare la propria versione e informazioni aggiuntive, come il sistema operativo e i moduli utilizzati. Questi dettagli possono aiutare un attaccante a individuare vulnerabilità note.

Verifica iniziale:

```bash
curl -I --cacert client/root_ca.crt https://localhost:8443
```

Prima della modifica, l'header riportava:

```http
Server: Apache/2.4.49 (Unix) OpenSSL/1.1.1d
```

Poiché `conf/extra/httpd-default.conf` non è incluso nella configurazione attiva, per ridurre le informazioni esposte in `conf/httpd.conf` è stata aggiunta la direttiva:

```apache
ServerTokens Prod
```

Con il valore `Prod`, Apache comunica soltanto il nome del prodotto, senza indicare versione, sistema operativo o moduli.

##### 8.2 – Disattivazione della firma del server (ServerSignature)

Il CIS, nella raccomandazione 8.2, richiede che `ServerSignature` non sia abilitata.

Questa direttiva controlla la visualizzazione delle informazioni sul server nelle pagine generate da Apache, ad esempio nelle pagine di errore o negli elenchi delle directory. Lasciare visibili queste informazioni può fornire ulteriori dettagli a chi analizza il server.

Il controllo richiede che la direttiva sia impostata su `Off` oppure che non sia presente, dato che il valore predefinito è già disattivato.

Per rendere esplicita la configurazione, anche in questo caso in `conf/httpd.conf` è stata aggiunta:

```apache
ServerSignature Off
```

In questo modo Apache non aggiunge la propria firma alle pagine generate dal server.

##### 8.3 – Rimozione dei contenuti predefiniti di Apache

Il CIS, nella raccomandazione 8.3 (Level 2), richiede di rimuovere tutti i contenuti predefiniti di Apache, perché possono rivelare informazioni sull'installazione e facilitare il riconoscimento del server.

Tra gli elementi da controllare ci sono le icone predefinite di Apache, normalmente raggiungibili tramite l'alias `/icons/`.

Verifica della configurazione:

```bash
grep -n "httpd-autoindex.conf" conf/httpd.conf
```

Nel file `httpd.conf` la direttiva che include `httpd-autoindex.conf` risulta già commentata:

```apache
#Include conf/extra/httpd-autoindex.conf
```

L'alias `/icons/` è definito all'interno di quel file. Poiché il file non viene incluso nella configurazione attiva, l'alias non è attivo e le icone predefinite non sono raggiungibili tramite Apache.

Non è stata quindi necessaria alcuna modifica: il controllo risulta già soddisfatto.

##### 8.4 – Esclusione degli inode dall'header ETag

Il CIS, nella raccomandazione 8.4 (Level 2), richiede che l'header HTTP `ETag` non contenga il numero di inode dei file.

L'ETag è un identificatore che Apache restituisce al client per riconoscere una determinata versione di una risorsa. Può essere utilizzato dal browser per verificare se un contenuto è cambiato e gestire la cache.

Se l'ETag contiene anche il numero di inode del file, può rivelare informazioni sul file system del server. Per questo il CIS richiede di escludere il componente `inode`.

Verifica della configurazione:

```bash
grep -n "FileETag" conf/httpd.conf conf/extra/httpd-ssl.conf
```

Nella configurazione di partenza non era presente una direttiva `FileETag`. Apache utilizza in questo caso il comportamento predefinito, basato su:

```apache
FileETag MTime Size
```

I componenti sono:

- `MTime`: data e ora dell'ultima modifica del file.
- `Size`: dimensione del file.
- `Inode`: identificatore interno del file system, che non deve essere incluso.

Il comportamento predefinito risultava quindi già conforme, perché non include `Inode`. Per rendere la configurazione esplicita e verificabile, invece di affidarsi al valore predefinito, in `conf/httpd.conf` è stata aggiunta comunque la direttiva:

```apache
FileETag MTime Size
```

In questo modo il controllo 8.4 resta soddisfatto, ma la scelta è dichiarata nel file di configurazione, invece di dipendere da un comportamento implicito di Apache non scritto da nessuna parte.

##### Verifica finale del capitolo 8

Dopo aver controllato la configurazione e riavviato il container, è stata verificata nuovamente la risposta HTTP:

```bash
curl -I --cacert client/root_ca.crt https://localhost:8443
```

Output ottenuto:

```http
HTTP/1.1 200 OK
Server: Apache
Strict-Transport-Security: max-age=31536000
Last-Modified: Tue, 24 Nov 2026 16:08:29 GMT
ETag: "32-66107ebdb9857"
Accept-Ranges: bytes
Content-Length: 50
Content-Type: text/html
```

L'header `Server` ora riporta soltanto `Apache`, senza esporre la versione del server o quella di OpenSSL. L'header `ETag` continua a essere presente, ma viene generato senza includere l'inode.

**Esito del capitolo 8:** le raccomandazioni 8.1, 8.2, 8.3 e 8.4 risultano soddisfatte. Per il controllo 8.3 non è stata necessaria alcuna modifica, perché la configurazione iniziale era già conforme. Per il controllo 8.4 il comportamento predefinito era già conforme, ma la direttiva è stata comunque aggiunta esplicitamente in `httpd.conf` per chiarezza.

#### Capitolo 9: mitigazione dei Denial of Service

Ogni connessione aperta occupa un processo (o un thread) del server. Un attacco DoS molto diffuso apre molte connessioni e le tiene occupate il più a lungo possibile, inviando i dati lentissimamente (*Slowloris* per gli header, *Slow POST* per il corpo della richiesta), finché il server non ha più posti liberi per gli utenti veri. Il capitolo 9 chiede tempi di attesa brevi, così le connessioni inattive vengono chiuse presto.

**Verifica CIS:**

```bash
grep -rniE '^\s*(Timeout|KeepAlive|MaxKeepAliveRequests|KeepAliveTimeout|RequestReadTimeout)\b' conf --exclude-dir=original
grep -nE 'reqtimeout|httpd-default\.conf' conf/httpd.conf
```

Le direttive compaiono solo in `conf/extra/httpd-default.conf`, che non è incluso (`#Include conf/extra/httpd-default.conf`, riga 545): nella configurazione attiva valgono quindi i **valori predefiniti** di Apache. `mod_reqtimeout` è caricato (riga 111).

| CIS (Level) | Perché | Riscontrato | Modifica |
|---|---|---|---|
| 9.1 `Timeout` ≤ 10 (1) | è il tempo massimo di attesa del server per molte operazioni (ricezione dei dati, invio della risposta): con 60 secondi una connessione bloccata resta occupata a lungo | nessuna `Timeout` attiva: vale il predefinito **60** secondi | `Timeout 10` (valore del CIS) |
| 9.2 `KeepAlive` attivo (1) | riusare la stessa connessione TCP per più richieste consuma meno risorse del server | non presente: predefinito `On` | nessuna (conforme) |
| 9.3 `MaxKeepAliveRequests` ≥ 100 (1) | un numero di richieste per connessione troppo basso fa riaprire continuamente connessioni, con più carico | non presente: predefinito `100` | nessuna (conforme) |
| 9.4 `KeepAliveTimeout` ≤ 15 (1) | quanto il server tiene aperta una connessione inattiva in attesa della richiesta successiva: più è lungo, più connessioni restano occupate senza fare nulla | non presente: predefinito `5` secondi | nessuna (conforme) |
| 9.5 tempo massimo per gli header ≤ 40 (1) | contro *Slowloris*: un client che invia gli header un carattere alla volta occuperebbe la connessione all'infinito | `mod_reqtimeout` caricato, nessuna `RequestReadTimeout`: vale il predefinito `header=20-40,MinRate=500` (20 secondi, estendibili fino a 40 se il client invia almeno 500 byte/s) | nessuna (conforme, il CIS accetta il predefinito con il modulo caricato) |
| 9.6 tempo massimo per il corpo ≤ 20 (1) | contro *Slow POST*: come 9.5, ma inviando lentamente il corpo della richiesta | predefinito `body=20,MinRate=500` | nessuna (conforme) |

L'effetto di `mod_reqtimeout` si vedeva già nei log del capitolo 6: una riga `"-" 408 -` è una connessione aperta senza inviare alcuna richiesta, chiusa dal server con il codice **408 Request Timeout**.

**Modifica** (`conf/httpd.conf`, a livello di server):

```apache
# CIS 9.1: tempo massimo di attesa ridotto da 60 (predefinito) a 10 secondi
Timeout 10
```

**Esito:** `httpd -t` → `Syntax OK`; `grep` → `conf/httpd.conf:613:Timeout 10` (la riga `Timeout 60` di `httpd-default.conf` è inattiva, perché il file non è incluso); HTTPS `200 OK`. Capitolo 9 → **conforme**.

#### Capitolo 10: limiti sulle richieste

Una richiesta anomala (una riga lunghissima, centinaia di header, un corpo enorme) può servire a esaurire la memoria del server o a sfruttare un errore di un modulo o di un'applicazione che non si aspetta dati così grandi (per esempio un *buffer overflow*). I limiti del capitolo 10 fanno scartare queste richieste ad Apache prima che arrivino a chi le elaborerebbe.

**Verifica CIS:**

```bash
grep -rniE '^\s*LimitRequest' conf --exclude-dir=original       # nessun risultato
head -c 200000 /dev/zero | curl -s --cacert client/root_ca.crt --ssl-revoke-best-effort -X POST --data-binary @- -o /dev/null -w '%{http_code}\n' https://localhost:8443/index.html
```

Il secondo comando invia una richiesta `POST` con un corpo di 200 KB (200 000 byte a zero, generati da `head -c 200000 /dev/zero` e passati a `curl` con `--data-binary @-`, cioè "leggi i dati dallo standard input").

| CIS (Level) | Perché | Riscontrato | Modifica |
|---|---|---|---|
| 10.1 `LimitRequestLine` ≤ 8190 (2) | la prima riga della richiesta (metodo, URL, versione) non deve poter essere lunghissima | direttiva assente; il predefinito è 8190, ma l'*Audit* CIS richiede che sia scritta nella configurazione | `LimitRequestLine 8190` |
| 10.2 `LimitRequestFields` ≤ 100 (2) | limita il numero di header di una richiesta | assente (predefinito 100) | `LimitRequestFields 100` |
| 10.3 `LimitRequestFieldSize` ≤ 8190 (2) | limita la lunghezza di ogni singolo header | assente (predefinito 8190) | `LimitRequestFieldSize 8190` |
| 10.4 `LimitRequestBody` ≤ 102400 (2) | limita la dimensione del corpo della richiesta: senza limite un client può inviare gigabyte di dati | assente: il predefinito di Apache 2.4.49 è **0 = nessun limite**; un `POST` da 200 KB → `200` (accettato) | `LimitRequestBody 102400` (100 KB) |

Per 10.1-10.3 il valore resta quello predefinito, ma diventa esplicito: il CIS lo richiede, così il limite non dipende da come è stato compilato Apache. La 10.4 invece cambia davvero il comportamento.

**Modifica** (`conf/httpd.conf`, a livello di server):

```apache
# CIS 10.1-10.4: limiti sulla dimensione delle richieste
LimitRequestLine 8190
LimitRequestFields 100
LimitRequestFieldSize 8190
LimitRequestBody 102400
```

| Direttiva | Limite | Risposta se superato |
|---|---|---|
| `LimitRequestLine 8190` | prima riga della richiesta lunga al massimo 8190 byte | `414 Request-URI Too Long` |
| `LimitRequestFields 100` | al massimo 100 header | `400 Bad Request` |
| `LimitRequestFieldSize 8190` | ogni header lungo al massimo 8190 byte | `400 Bad Request` |
| `LimitRequestBody 102400` | corpo della richiesta di al massimo 100 KB | `413 Request Entity Too Large` |

Il limite di 100 KB riguarda anche il caricamento di file: per un sito con *upload* andrebbe alzato dove serve, per esempio solo nella cartella che li riceve.

**Esito:** `httpd -t` → `Syntax OK`; `grep` → le quattro direttive alle righe 616-619 di `httpd.conf`; `POST` da 200 KB → **`413`** (prima `200`), `POST` da 50 KB → `200`. Capitolo 10 → **conforme**.

#### Capitoli 11-12: SELinux e AppArmor

SELinux (capitolo 11, sistemi Red Hat) e AppArmor (capitolo 12, sistemi Debian/Ubuntu/SUSE) sono meccanismi del **sistema operativo** che confinano un processo: anche se Apache venisse compromesso, potrebbe accedere solo ai file e alle risorse previsti dal suo profilo (*Mandatory Access Control*). Le 7 raccomandazioni (11.1-11.4, 12.1-12.3) sono tutte di **Level 2**.

**Verifica:**

```bash
docker info --format '{{.SecurityOptions}} {{.KernelVersion}}'
docker inspect apache-hw3 --format 'AppArmor="{{.AppArmorProfile}}" Privileged={{.HostConfig.Privileged}}'
MSYS_NO_PATHCONV=1 docker exec apache-hw3 sh -c 'cat /sys/module/apparmor/parameters/enabled; grep -E "^Seccomp|^CapEff" /proc/1/status'
```

```
[name=seccomp,profile=builtin name=cgroupns] 6.6.87.2-microsoft-standard-WSL2
AppArmor="" Privileged=false
N
CapEff:	00000000a80425fb
Seccomp:	2
```

| Riscontrato | Significato |
|---|---|
| kernel `microsoft-standard-WSL2` | il container gira nella macchina virtuale Linux di Docker Desktop su Windows, non su un server Red Hat o Ubuntu configurabile |
| AppArmor `N`, nessun profilo | AppArmor non è attivo nel kernel di Docker Desktop; anche SELinux non è attivo |
| `Seccomp: 2` | è attivo il filtro **seccomp** predefinito di Docker (modalità *filter*): blocca le chiamate di sistema pericolose (per esempio caricare moduli del kernel o montare file system) |
| `CapEff: 00000000a80425fb`, `Privileged=false` | il container ha solo l'insieme ridotto di *capabilities* predefinito di Docker, non i privilegi completi di root |

**Valutazione:** capitoli 11 e 12 → **non applicabili** in questo ambiente, perché il sistema operativo che esegue il container è quello di Docker Desktop, senza SELinux né AppArmor. Un confinamento analogo è dato dall'isolamento del container:

- *namespace*: il container vede solo i suoi processi, la sua rete e i suoi file;
- profilo **seccomp** e *capabilities* ridotte;
- i processi che rispondono alle richieste girano come utente non privilegiato `apache` (capitolo 3);
- configurazione e sito montati in **sola lettura** (3.6), chiave privata leggibile solo da root (7.3).

Su un server Linux di produzione si applicherebbero i profili del CIS: SELinux in modalità *enforcing* con il tipo `httpd_t`, oppure un profilo AppArmor per Apache in modalità *enforce*. Docker applicherebbe inoltre il suo profilo AppArmor `docker-default` sugli host in cui AppArmor è attivo.

#### Riepilogo della parte 3.B

| Capitolo CIS | Esito | Modifiche principali |
|---|---|---|
| 1 pianificazione e installazione | conforme | nessuna |
| 2 moduli | conforme | disattivati `authn_*`, `authz_*` non usati, `auth_basic`, `status`, `autoindex` |
| 3 utenti e permessi | conforme | `Dockerfile`: utente di sistema `apache`, file `root:root`; `User/Group apache` |
| 4 controllo degli accessi | conforme | nessuna |
| 5 funzionalità e contenuti | conforme (5.15 con controllo equivalente) | `Options None`; pagina e script di esempio rimossi; metodi limitati; `TraceEnable off`; solo HTTP/1.1; blocco `.git`/`.svn` ed estensioni; richieste per IP rifiutate; header CSP, `Referrer-Policy`, `Permissions-Policy` |
| 6 log | conforme per 6.1, 6.3, 6.4; 6.2 e 6.6 non applicati; 6.5 → parte 4 | `LogLevel notice core:info`; formato `combined`; rotazione dei log di Docker |
| 8 fuga di informazioni | conforme | `ServerTokens Prod` |
| 9 DoS | conforme | `Timeout 10` |
| 10 limiti sulle richieste | conforme | `LimitRequestLine/Fields/FieldSize/Body` |
| 11-12 SELinux/AppArmor | non applicabili (controlli equivalenti di Docker) | nessuna |
