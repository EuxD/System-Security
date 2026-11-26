# HW3 – Apache httpd con HTTPS e hardening del server: appunti di laboratorio

> Base per la relazione finale. Ogni sezione contiene: obiettivo, comandi eseguiti, output reali, spiegazione e riferimenti (Apache, CIS, OWASP, CVE/CWE).
> Ambiente: Windows 11, Git Bash (MINGW64), Docker Desktop 28.5.1, immagine ufficiale **`httpd:2.4.49`** (Apache 2.4.49, settembre 2021), scelta volutamente vecchia e vulnerabile.

## Indice

0. [Scelte di progetto](#0-scelte-di-progetto)
1. [Installazione di Apache e situazione di partenza](#1-installazione-di-apache-e-situazione-di-partenza)
2. [HTTPS di base con i certificati dell'HW1](#2-https-di-base-con-i-certificati-dellhw1)
3. Configurazione sicura secondo le linee guida (Apache, CIS, OWASP) – *in corso*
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

**Obiettivo:** applicare al server le raccomandazioni di configurazione sicura di Apache, del CIS Benchmark e di OWASP. Per ogni misura: raccomandazione di riferimento → verifica dello stato **prima** (problema dimostrato) → modifica → verifica **dopo**.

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

### 3.A SSL/TLS

Raccomandazioni del capitolo 7 del CIS Benchmark e stato di partenza (da completare man mano):

| CIS | Raccomandazione | Stato prima | Stato dopo | Dove |
|---|---|---|---|---|
| 7.1 | mod_ssl installato | conforme (attivato in 2.2) | conforme | 2.2 |
| 7.2 | certificato valido e fidato | catena valida (2.5); emessa da CA privata, non fidata dal sistema (2.6) |  | 2.5, 2.6 |
| 7.3 | chiave privata del server protetta | da verificare |  |  |
| 7.4 | TLS 1.0 e TLS 1.1 disabilitati | **non conforme**: il server accetta TLS 1.0 e 1.1 (`SSLProtocol all -SSLv3`) | **conforme**: `SSLProtocol -all +TLSv1.2 +TLSv1.3`, TLS 1.0/1.1 rifiutati dal server | 3.1, 3.2 |
| 7.5 | cifrari deboli disabilitati | da verificare |  |  |
| 7.6 | rinegoziazione insicura disabilitata | da verificare |  |  |
| 7.7 | compressione SSL disabilitata | `Compression: NONE` osservato in 2.5, da verificare in configurazione |  |  |
| 7.8 | cifrari di media robustezza disabilitati | da verificare |  |  |
| 7.9 | tutto il contenuto servito via HTTPS | non conforme: HTTP in chiaro attivo su 8080 (2.4) |  |  |
| 7.10 | OCSP stapling abilitato | da valutare: la PKI dell'HW1 non ha un responder OCSP |  |  |
| 7.11 | HSTS abilitato | da verificare |  |  |
| 7.12 | solo cifrari con *forward secrecy* | da verificare |  |  |

Riferimenti OWASP per questa sezione: *Transport Layer Security Cheat Sheet*, *HTTP Strict Transport Security Cheat Sheet*, WSTG-CRYP-01 (*Testing for Weak Transport Layer Security*). Riferimento Apache: *SSL/TLS Strong Encryption: How-To* e documentazione di mod_ssl.

#### 3.1 Protocolli TLS accettati: stato prima (CIS 7.4)

**Obiettivo:** verificare quali versioni di TLS accetta il server, prima di modificare la configurazione.

**Perché:** la raccomandazione CIS 7.4 (*Ensure the TLSv1.0 and TLSv1.1 Protocols are Disabled*, Level 1) chiede che restino solo TLS 1.2 e TLS 1.3. TLS 1.0 è esposto all'attacco BEAST (2011) con i cifrari CBC; TLS 1.0 e 1.1 non hanno cifrari AEAD e usano per l'handshake hash deboli (MD5 e SHA-1). Le due versioni sono state dichiarate deprecate dall'IETF con la RFC 8996 (2021). La verifica (*Audit*) del CIS controlla la direttiva `SSLProtocol`; il valore di fabbrica di Apache è `SSLProtocol all`. Oltre a leggere la configurazione, si dimostra in pratica che il server accetta le versioni vecchie, come suggerisce anche OWASP WSTG-CRYP-01.

Client usato: `openssl version` → `OpenSSL 3.5.3 16 Sep 2025`.

**Comandi** (dalla cartella `HW3`):

```bash
openssl s_client -connect localhost:8443 -servername localhost -CAfile client/root_ca.crt -tls1 -brief </dev/null
openssl s_client -connect localhost:8443 -servername localhost -CAfile client/root_ca.crt -tls1 -cipher 'DEFAULT:@SECLEVEL=0' -brief </dev/null
openssl s_client -connect localhost:8443 -servername localhost -CAfile client/root_ca.crt -tls1_1 -cipher 'DEFAULT:@SECLEVEL=0' -brief </dev/null
openssl s_client -connect localhost:8443 -servername localhost -CAfile client/root_ca.crt -tls1_2 -brief </dev/null
grep -nE '^SSL(Protocol|CipherSuite|HonorCipherOrder|Compression|SessionTickets)' conf/extra/httpd-ssl.conf
```

| Opzione | Significato |
|---|---|
| `-tls1`, `-tls1_1`, `-tls1_2` | il client propone **solo** quella versione di TLS |
| `-cipher 'DEFAULT:@SECLEVEL=0'` | abbassa il livello di sicurezza del client al minimo. Da OpenSSL 3.0 il livello predefinito (1) vieta TLS 1.0/1.1, perché la loro firma dell'handshake usa MD5+SHA-1: senza questa opzione il client si rifiuta prima ancora di contattare il server. Serve a simulare un client vecchio o un attaccante |
| `-brief` | stampa solo il riepilogo della connessione |
| `</dev/null` | input vuoto: il client chiude subito dopo l'handshake |
| `grep -nE '^SSL(...)'` | mostra, con il numero di riga, le direttive SSL attive (non commentate) del file |

**Output** (abbreviato alle righe significative):

```
# 1) -tls1 senza SECLEVEL=0
Connecting to 127.0.0.1
A8770000:error:0A0000BF:SSL routines:tls_setup_handshake:no protocols available:../openssl-3.5.3/ssl/statem/statem_lib.c:155:

# 2) -tls1 con SECLEVEL=0
CONNECTION ESTABLISHED
Protocol version: TLSv1
Ciphersuite: ECDHE-RSA-AES256-SHA
Peer certificate: C=IT, O=Homework System Security, CN=localhost
Hash used: MD5-SHA1
Signature type: rsa_pkcs1_md5_sha1
Verification: OK
Peer Temp Key: X25519, 253 bits

# 3) -tls1_1 con SECLEVEL=0
CONNECTION ESTABLISHED
Protocol version: TLSv1.1
Ciphersuite: ECDHE-RSA-AES256-SHA
Hash used: MD5-SHA1
Signature type: rsa_pkcs1_md5_sha1
Verification: OK

# 4) -tls1_2
CONNECTION ESTABLISHED
Protocol version: TLSv1.2
Ciphersuite: ECDHE-RSA-AES256-GCM-SHA384
Hash used: SHA256
Signature type: rsa_pss_rsae_sha256
Verification: OK

# grep
52:SSLCipherSuite HIGH:MEDIUM:!MD5:!RC4:!3DES
72:SSLHonorCipherOrder on
79:SSLProtocol all -SSLv3
```

**Osservazioni:**

| Osservazione | Significato |
|---|---|
| Comando 1: `no protocols available` | l'errore nasce nel **client** (`tls_setup_handshake`, nessun pacchetto inviato): è OpenSSL 3.5.3 che si rifiuta di usare TLS 1.0. Non dice nulla sul server |
| Comandi 2 e 3: `CONNECTION ESTABLISHED` con TLSv1 e TLSv1.1 | **il server accetta TLS 1.0 e 1.1**: non conforme a CIS 7.4 |
| `Ciphersuite: ECDHE-RSA-AES256-SHA` | cifrario AES in modalità **CBC** con MAC HMAC-SHA1 (non AEAD): è il tipo di cifrario su cui si basa BEAST in TLS 1.0 |
| `Hash used: MD5-SHA1`, `rsa_pkcs1_md5_sha1` | in TLS 1.0/1.1 la firma dell'handshake usa una combinazione fissa di MD5 e SHA-1, entrambi considerati rotti per le collisioni |
| Comando 4: TLS 1.2 con `ECDHE-RSA-AES256-GCM-SHA384`, `rsa_pss_rsae_sha256` | con TLS 1.2 si ottengono un cifrario AEAD (GCM) e una firma RSA-PSS con SHA-256: è il confronto con i comandi 2 e 3 |
| `Verification: OK` in tutti i casi | la catena di certificati è valida: il problema è solo il protocollo, non il certificato |
| riga 79 `SSLProtocol all -SSLv3` | `all` abilita tutte le versioni supportate (TLS 1.0, 1.1, 1.2, 1.3); `-SSLv3` toglie solo SSL 3.0. È la causa del problema |
| righe 52 e 72 | `MEDIUM` nella lista dei cifrari e l'ordine dei cifrari saranno analizzati con le raccomandazioni 7.5, 7.8 e 7.12 |

**Perché è un problema anche se i client moderni rifiutano TLS 1.0?** Il rifiuto del comando 1 protegge solo quel client. Il server deve imporre la regola per conto suo, perché:

- client vecchi o configurati male (librerie datate, dispositivi IoT, sistemi non aggiornati) si collegherebbero con un protocollo debole senza che nessuno se ne accorga;
- un attaccante usa il client che vuole: il comando 2 dimostra che basta un'opzione per ottenere una sessione TLS 1.0;
- ogni versione in più è superficie d'attacco in più (attacchi di *downgrade* e falle specifiche dei protocolli vecchi), e gli scanner e gli standard di conformità (CIS, PCI DSS, RFC 8996) la segnalano come difetto.

In sintesi: la sicurezza del canale va garantita dal lato server, senza contare sulle impostazioni del client.

#### 3.2 Disabilitazione di TLS 1.0 e 1.1: correzione e stato dopo (CIS 7.4)

**Obiettivo:** applicare la correzione (*Remediation*) della raccomandazione CIS 7.4 e verificare che il server rifiuti le versioni vecchie.

**Modifica** in `conf/extra/httpd-ssl.conf`, riga 79:

```diff
-SSLProtocol all -SSLv3
+SSLProtocol -all +TLSv1.2 +TLSv1.3
```

| Parte | Significato |
|---|---|
| `-all` | parte da zero: disattiva tutte le versioni di SSL/TLS |
| `+TLSv1.2 +TLSv1.3` | riattiva solo le due versioni ammesse dal CIS |

È il valore richiesto dall'*Audit* della 7.4 ed è lo stesso proposto dal Mozilla SSL Configuration Generator (profilo *Intermediate*). TLS 1.3 richiede OpenSSL ≥ 1.1.1: il server usa la 1.1.1d (header `Server` al passo 2.4), quindi è supportato. Il commento di fabbrica sopra la riga dice già che dalla fine del 2016 dovrebbero restare solo TLS 1.2 e successivi: la configurazione predefinita contiene il consiglio, ma non lo applica.

La riga 80 (`SSLProxyProtocol all -SSLv3`) non è stata modificata: riguarda le connessioni TLS che Apache apre **verso altri server** quando fa da reverse proxy (mod_proxy), funzione non attiva in questa configurazione.

**Applicazione:**

```bash
docker exec apache-hw3 httpd -t     # test della sintassi prima del riavvio
docker compose restart              # riavvia il container: Apache rilegge la configurazione
```

```
[+] Restarting 1/1
 ✔ Container apache-hw3  Started
```

Il bind mount `:ro` non impedisce la modifica: il file si modifica sul PC, il container lo legge soltanto. Che la sintassi sia corretta lo conferma il fatto che il server risponde dopo il riavvio: con un errore di configurazione Apache non partirebbe e il container si fermerebbe.

**Verifica dopo:**

```bash
openssl s_client -connect localhost:8443 -servername localhost -CAfile client/root_ca.crt -tls1 -cipher 'DEFAULT:@SECLEVEL=0' -brief </dev/null
openssl s_client -connect localhost:8443 -servername localhost -CAfile client/root_ca.crt -tls1_1 -cipher 'DEFAULT:@SECLEVEL=0' -brief </dev/null
openssl s_client -connect localhost:8443 -servername localhost -CAfile client/root_ca.crt -tls1_2 -brief </dev/null
openssl s_client -connect localhost:8443 -servername localhost -CAfile client/root_ca.crt -tls1_3 -brief </dev/null
grep -n '^SSLProtocol' conf/extra/httpd-ssl.conf
```

```
# TLS 1.0
D4D80000:error:0A00042E:SSL routines:ssl3_read_bytes:tlsv1 alert protocol version:../openssl-3.5.3/ssl/record/rec_layer_s3.c:916:SSL alert number 70

# TLS 1.1
34500000:error:0A00042E:SSL routines:ssl3_read_bytes:tlsv1 alert protocol version:../openssl-3.5.3/ssl/record/rec_layer_s3.c:916:SSL alert number 70

# TLS 1.2
CONNECTION ESTABLISHED
Protocol version: TLSv1.2
Ciphersuite: ECDHE-RSA-AES256-GCM-SHA384
Signature type: rsa_pss_rsae_sha256
Verification: OK

# TLS 1.3
CONNECTION ESTABLISHED
Protocol version: TLSv1.3
Ciphersuite: TLS_AES_256_GCM_SHA384
Hash used: SHA256
Signature type: rsa_pss_rsae_sha256
Verification: OK
Peer Temp Key: X25519, 253 bits

# grep
79:SSLProtocol -all +TLSv1.2 +TLSv1.3
```

**Osservazioni:**

| Osservazione | Significato |
|---|---|
| TLS 1.0 e 1.1: `tlsv1 alert protocol version`, `SSL alert number 70` | il client (con `SECLEVEL=0`) ha davvero proposto la versione vecchia e il **server** ha risposto con l'allarme TLS 70 (*protocol_version*): "non supporto questa versione". L'errore è in `ssl3_read_bytes`, cioè il client lo ha **ricevuto**. Prima (3.1) l'errore `no protocols available` nasceva invece nel client |
| TLS 1.2: invariato | la modifica non ha rotto i client moderni |
| TLS 1.3: `TLS_AES_256_GCM_SHA384` | in TLS 1.3 il nome del cifrario non contiene lo scambio di chiavi: è sempre effimero (qui X25519), quindi la *forward secrecy* è garantita dal protocollo. Tutti i cifrari di TLS 1.3 sono AEAD |
| grep: riga 79 | la direttiva corrisponde all'*Audit* del CIS |

**Risultato:** CIS 7.4 → **conforme**.
