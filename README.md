# System Security

Repository degli homework del corso di **System Security**.

## Homework

| Homework | Argomento | Cartella |
|---|---|---|
| 1 | OpenSSL: crittografia simmetrica e asimmetrica, certificati X.509 v3, conservazione della chiave privata (PKCS#12, keystore), simulazione con Docker | [`Homework1/`](Homework1/) |
| 2 | Java Cryptography Architecture: cifratura, firme, certificati, firme CAdES/PAdES (progetto Maven) | [`HW2/`](HW2/) |
| 3 | Apache HTTPS (Docker, `httpd:2.4.49`) e hardening secondo linee guida Apache, CIS Benchmark e OWASP; vulnerabilità note — *in corso* | [`HW3/`](HW3/) |

Ogni cartella contiene il proprio `README.md` o `appunti.md` con obiettivi, comandi, output e spiegazioni.

Altri file:

- [`_build/`](_build/): script che generano la relazione Word e le presentazioni a partire dagli `appunti.md` (istruzioni in `_build/README.md`);
- `Relazione_Homework_2026.docx`: relazione cumulativa degli homework.

## Nota sulla sicurezza

Questo è un repository didattico. Chiavi private, password e certificati presenti nelle cartelle sono stati generati **solo per gli esercizi**: non vanno riutilizzati in ambienti reali.

Chiavi private e keystore sono inclusi **di proposito**, così tutto il gruppo lavora con gli stessi file (HW3 usa la stessa PKI di `Homework1/Asimmetrica/Certificati`). Siccome il repository è pubblico, queste chiavi vanno considerate **compromesse**:

- **non installare** `root_ca.crt` (né la CA intermedia) nel trust store del sistema o del browser: chiunque, con `root_ca.key`, potrebbe emettere certificati che quel PC accetterebbe per qualsiasi sito. Per i test si usa la fiducia limitata al singolo comando (`openssl -CAfile`, `curl --cacert`);
- non riutilizzare chiavi, certificati o password fuori dagli esercizi.
