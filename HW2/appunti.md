# HW2 – Java Cryptography Architecture (JCA): appunti di laboratorio

> Base per la relazione finale. Ogni sezione contiene: obiettivo, codice e comandi eseguiti, output reali, spiegazione.
> Ambiente: Windows 11, Git Bash (MINGW64), **JDK 21** (Oracle), **Apache Maven 3.9.11**, **BouncyCastle 1.86**.

## Indice

0. [Introduzione a JCA e preparazione del progetto](#0-introduzione-a-jca-e-preparazione-del-progetto)
1. [Crittografia simmetrica](#1-crittografia-simmetrica)
   - 1.1 [Cifratura con 3DES: KeyGenerator e Cipher](#11-cifratura-con-3des-keygenerator-e-cipher)
   - 1.2 [AES-256 in modalità CBC](#12-aes-256-in-modalità-cbc)
2. [Crittografia asimmetrica (RSA)](#2-crittografia-asimmetrica-rsa)
   - 2.1 [Coppia di chiavi RSA, cifratura e decifratura](#21-coppia-di-chiavi-rsa-cifratura-e-decifratura)
   - 2.2 [Firma digitale e verifica](#22-firma-digitale-e-verifica)
3. [Certificati X.509 e catena di certificazione](#3-certificati-x509-e-catena-di-certificazione)
   - 3.1 [Root CA autofirmata](#31-root-ca-autofirmata)
   - 3.2 [Catena di certificati e keystore PKCS#12](#32-catena-di-certificati-e-keystore-pkcs12)
   - 3.3 [Validazione della catena con CertPathValidator](#33-validazione-della-catena-con-certpathvalidator)
4. [Estrazione dei campi di un certificato](#4-estrazione-dei-campi-di-un-certificato)
5. [Firma di documenti: CAdES, PAdES](#5-firma-di-documenti-cades-pades)
   - 5.1 [Firma CAdES (file `.p7m`)](#51-firma-cades-file-p7m)
   - 5.2 [Verifica della firma CAdES in Java](#52-verifica-della-firma-cades-in-java)
   - 5.3 [Firma PAdES (firma dentro il PDF)](#53-firma-pades-firma-dentro-il-pdf)
   - 5.4 [Verifica della firma PAdES in Java e prova di manomissione](#54-verifica-della-firma-pades-in-java-e-prova-di-manomissione)
6. [Sintesi](#6-sintesi)

---

## 0. Introduzione a JCA e preparazione del progetto

### Che cos'è JCA

La **Java Cryptography Architecture** è l'insieme di API crittografiche della piattaforma Java (package `java.security` e `javax.crypto`). Rispetto a OpenSSL, che offre comandi pronti, JCA offre **classi** che il programmatore combina nel proprio codice.

Il principio chiave è la **separazione tra interfaccia e implementazione**: il codice chiede un algoritmo **per nome** e un **provider** fornisce l'implementazione.

```java
Cipher c = Cipher.getInstance("DESede/CBC/PKCS5Padding");   // nessun riferimento all'implementazione
```

| Concetto JCA | Equivalente in OpenSSL (HW1) |
|---|---|
| **Provider** (`SunJCE`, `SUN`, `SunRsaSign`, `BC`, …) | provider di OpenSSL 3 (`default`, `legacy`, `fips`) |
| `getInstance("nome")` (metodo *factory*) | nome dell'algoritmo nel comando (`-des-ede3-cbc`) |
| `KeyGenerator`, `KeyPairGenerator`, `SecureRandom` | `openssl rand`, `openssl genpkey` |
| `Cipher` | `openssl enc`, `openssl pkeyutl -encrypt` |
| `Signature`, `MessageDigest`, `Mac` | `openssl dgst` |
| `KeyStore` | file PKCS#12 / `keytool` |
| `CertificateFactory`, `X509Certificate` | `openssl x509` |

Le classi principali seguono tutte lo stesso schema: **`getInstance` → `init` → uso (`update`/`doFinal`, `sign`, …)**.

**BouncyCastle (BC)** è un provider esterno open source. Il JDK sa *leggere* e *verificare* i certificati, ma non ha un'API pubblica per *crearli*; BC aggiunge la creazione di certificati X.509, CSR e la firma CMS/CAdES.

### Storia: JCA e JCE

- **JCA** nasce con il JDK 1.1 (1997) nel package `java.security`: hash, firme digitali, numeri casuali.
- La **cifratura** (`javax.crypto`) era distribuita separatamente come **JCE** (*Java Cryptography Extension*) a causa delle restrizioni statunitensi all'esportazione della crittografia. Dal JDK 1.4 è integrata, e oggi con "JCA" si indicano entrambe.
- Componenti vicini nella piattaforma: **JSSE** (TLS, usato nell'HW3), **CertPath** (validazione delle catene), **XMLDSig** (firme XML), **PKCS#11** (smart card e HSM).

### Principi di progettazione

| Principio | Significato |
|---|---|
| **Indipendenza dall'implementazione** | l'applicazione non sa *chi* implementa l'algoritmo: lo chiede per nome e lo fornisce un provider |
| **Interoperabilità** | provider diversi producono dati compatibili (una firma creata con BC si verifica con SunRsaSign; un file cifrato con OpenSSL si decifra in Java) |
| **Estendibilità degli algoritmi** | si aggiungono algoritmi installando un nuovo provider, senza modificare il codice dell'applicazione |

### Architettura a provider

```
             Applicazione
                  │   Cipher.getInstance("DESede/CBC/PKCS5Padding")
                  ▼
   Engine class (API pubblica)   Cipher, Signature, KeyGenerator, ...
                  │   cerca un provider che offra il servizio
                  ▼
   SPI (Service Provider Interface)   CipherSpi, SignatureSpi, ...
                  │
     ┌────────────┼────────────┬──────────────┐
     ▼            ▼            ▼              ▼
    SUN       SunRsaSign     SunJCE      BouncyCastle (BC)
```

- Le **engine class** sono le classi che il programmatore usa. Non si istanziano con `new`, ma con il metodo *factory* `getInstance`.
- Ogni engine class ha una classe astratta **`…Spi`** corrispondente, che i provider implementano.
- I provider sono elencati **in ordine di priorità** nel file `$JAVA_HOME/conf/security/java.security`. `getInstance("X")` restituisce l'implementazione del **primo** provider che supporta `X`.

Provider del JDK 21 usato (`security.provider.N` in `java.security`):

| N | Provider | Contenuto principale |
|---|---|---|
| 1 | `SUN` | SHA-*, `SecureRandom`, lettura certificati X.509, KeyStore PKCS12/JKS, validazione catene (PKIX) |
| 2 | `SunRsaSign` | chiavi e firme RSA |
| 3 | `SunEC` | curve ellittiche (ECDSA, ECDH, EdDSA) |
| 4 | `SunJSSE` | TLS |
| 5 | `SunJCE` | cifrari simmetrici (DES, 3DES, AES, ChaCha20), cifratura RSA, HMAC, PBKDF2, Diffie-Hellman |
| 8 | `XMLDSig` | firme XML |
| 12 | `SunMSCAPI` | accesso al keystore di Windows |

Si può anche chiedere un provider preciso:

```java
Security.addProvider(new BouncyCastleProvider());          // registra BC (in fondo alla lista)
Cipher c = Cipher.getInstance("AES/GCM/NoPadding", "BC");   // usa BC anche se SunJCE viene prima
```

Se nessun provider supporta il nome richiesto, si ottiene `NoSuchAlgorithmException: Cannot find any provider supporting …`.

### Le engine class principali

| Area | Classe | Uso | Equivalente HW1 |
|---|---|---|---|
| Casualità | `SecureRandom` | CSPRNG per chiavi, IV, salt | `openssl rand` |
| Hash | `MessageDigest` | SHA-256, SHA-3 | `openssl dgst -sha256` |
| MAC | `Mac` | HMAC-SHA256 | `openssl mac` |
| Simmetrica | `KeyGenerator` | genera una `SecretKey` | `openssl rand -hex 24` |
| | `SecretKeyFactory` | converte o deriva chiavi (es. PBKDF2 da password) | `-pbkdf2 -iter` |
| | `Cipher` | cifra e decifra | `openssl enc` |
| Asimmetrica | `KeyPairGenerator` | genera una `KeyPair` (pubblica + privata) | `openssl genpkey` |
| | `KeyFactory` | converte chiavi tra oggetti e byte codificati | `openssl pkey` |
| | `Cipher` (RSA) | cifratura asimmetrica | `openssl pkeyutl -encrypt` |
| | `Signature` | firma e verifica | `openssl dgst -sign` / `-verify` |
| | `KeyAgreement` | Diffie-Hellman / ECDH | `openssl pkeyutl -derive` |
| Certificati | `CertificateFactory` | legge certificati X.509 (DER o PEM) | `openssl x509 -in` |
| | `CertPathValidator` | valida una catena di certificati | `openssl verify -CAfile` |
| Archivi | `KeyStore` | file PKCS#12 / JKS con chiavi e certificati | `openssl pkcs12`, `keytool` |

### Schema di utilizzo comune

```java
X obj = X.getInstance("algoritmo");   // 1. scelta dell'algoritmo (e del provider)
obj.init(...);                        // 2. inizializzazione: chiave, modalità, parametri
obj.update(dati);                     // 3. dati, anche a pezzi (facoltativo)
byte[] r = obj.doFinal();             // 4. risultato (doFinal / sign / verify / digest)
```

Dopo `doFinal` l'oggetto torna allo stato iniziale e si può riusare con la stessa chiave. Gli oggetti **non sono thread-safe**.

### Rappresentazione delle chiavi

| Interfaccia / classe | Che cosa rappresenta |
|---|---|
| `Key` | ogni chiave: `getAlgorithm()`, `getFormat()`, `getEncoded()` |
| `SecretKey` | chiave simmetrica (formato `RAW`: i byte della chiave) |
| `PublicKey` | chiave pubblica (formato `X.509`: struttura *SubjectPublicKeyInfo*, la stessa del file PEM `BEGIN PUBLIC KEY`) |
| `PrivateKey` | chiave privata (formato `PKCS#8`, la stessa del file PEM `BEGIN PRIVATE KEY`) |
| `KeyPair` | coppia pubblica + privata |

JCA distingue le chiavi **opache** (oggetti `Key`, da usare con le engine class) dalle **specifiche trasparenti** (`KeySpec`), che espongono il contenuto: `SecretKeySpec`, `X509EncodedKeySpec`, `PKCS8EncodedKeySpec`, `RSAPublicKeySpec` (modulo ed esponente). `KeyFactory` e `SecretKeyFactory` convertono dall'una all'altra; servono per esempio per **caricare da file** una chiave creata con OpenSSL.

Allo stesso modo i parametri degli algoritmi si passano come `AlgorithmParameterSpec`: `IvParameterSpec` (IV), `GCMParameterSpec` (nonce e lunghezza del tag), `PBEKeySpec` (password, salt, iterazioni).

### Trasformazioni di `Cipher` e valori predefiniti

`Cipher.getInstance` accetta la forma **`algoritmo/modalità/padding`**, ad esempio `AES/CBC/PKCS5Padding`, `AES/GCM/NoPadding`, `RSA/ECB/OAEPWithSHA-256AndMGF1Padding`.

Se si indica solo l'algoritmo, il provider sceglie modalità e padding predefiniti, e la scelta **non è sicura**:

| Richiesta | Trasformazione effettiva in SunJCE |
|---|---|
| `Cipher.getInstance("AES")` | `AES/ECB/PKCS5Padding` (modalità ECB, senza IV) |
| `Cipher.getInstance("RSA")` | `RSA/ECB/PKCS1Padding` (padding PKCS#1 v1.5) |

Verifica: cifrando con `Cipher.getInstance("AES")` 32 byte a zero si ottengono due blocchi da 16 byte **identici** (`5d58f363…decb` ripetuto), la firma tipica di ECB vista nell'HW1 (sezione 1.2). Per questo la trasformazione va **sempre scritta per intero**. (In `RSA/ECB/…` la parola "ECB" non ha significato: RSA cifra un solo blocco.)

### Eccezioni

Le operazioni JCA dichiarano eccezioni *checked*, che corrispondono agli errori visti con OpenSSL:

| Eccezione | Quando |
|---|---|
| `NoSuchAlgorithmException` | nessun provider supporta l'algoritmo richiesto |
| `InvalidKeyException` | chiave del tipo o della lunghezza sbagliata |
| `InvalidAlgorithmParameterException` | IV mancante o della lunghezza sbagliata |
| `BadPaddingException` | padding non valido dopo la decifratura (il `bad decrypt` di OpenSSL) |
| `AEADBadTagException` | tag GCM non valido: dati modificati o chiave sbagliata |
| `SignatureException` | errore durante la firma o la verifica |

Nei programmi dell'homework il `main` dichiara `throws Exception` per semplicità: un errore interrompe il programma e ne stampa la causa.

### BouncyCastle

BouncyCastle si usa in due modi:

1. **come provider JCA** (`bcprov`): si registra con `Security.addProvider(new BouncyCastleProvider())` e aggiunge algoritmi al meccanismo `getInstance`;
2. **con le sue API di alto livello** (`bcpkix`): classi che il JDK non ha, come `X509v3CertificateBuilder` (creazione di certificati), `PKCS10CertificationRequestBuilder` (CSR), `CMSSignedDataGenerator` (firme CMS/CAdES), `JcaPEMWriter` (scrittura di file PEM).

### Piano dell'homework

| Sezione | Classi JCA / BC | Corrisponde a |
|---|---|---|
| 1. Simmetrica | `KeyGenerator`, `SecureRandom`, `Cipher` (3DES, AES) | HW1 sez. 1 |
| 2. Asimmetrica | `KeyPairGenerator`, `Cipher` (RSA), `Signature`, `KeyFactory` | HW1 sez. 2 |
| 3. Certificati e catena | BC `X509v3CertificateBuilder`, `CertPathValidator`, `KeyStore` | HW1 sez. 3–4 |
| 4. Estrazione dei campi | `CertificateFactory`, `X509Certificate` | `openssl x509 -text` |
| 5. Firma di documenti | BC CMS (CAdES), libreria PDF (PAdES) | — |

### Struttura del progetto

Si usa un unico progetto **Maven**, così le dipendenze (BouncyCastle, poi la libreria per i PDF) vengono scaricate automaticamente.

```
HW2/
├── appunti.md
├── pom.xml                          configurazione Maven e dipendenze
├── .mvn/jvm.config                  opzioni della JVM (codifica UTF-8 della console)
├── src/main/java/hw2/
│   ├── simmetrica/                  sezione 1
│   ├── asimmetrica/                 sezione 2
│   ├── certificati/                 sezioni 3 e 4
│   └── firme/                       sezione 5
├── dati/                            documenti da cifrare/firmare
└── output/                          chiavi, certificati e firme generati
```

`src/main/java` è la convenzione Maven per i sorgenti; le cartelle sotto `hw2/` corrispondono ai **package** Java.

### `pom.xml`

```xml
<?xml version="1.0" encoding="UTF-8"?>
<project xmlns="http://maven.apache.org/POM/4.0.0"
         xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
         xsi:schemaLocation="http://maven.apache.org/POM/4.0.0 https://maven.apache.org/xsd/maven-4.0.0.xsd">
  <modelVersion>4.0.0</modelVersion>

  <groupId>it.unina.systemsecurity</groupId>
  <artifactId>hw2-jca</artifactId>
  <version>1.0</version>

  <properties>
    <maven.compiler.release>21</maven.compiler.release>
    <project.build.sourceEncoding>UTF-8</project.build.sourceEncoding>
    <bc.version>1.86</bc.version>
  </properties>

  <dependencies>
    <dependency>
      <groupId>org.bouncycastle</groupId>
      <artifactId>bcprov-jdk18on</artifactId>
      <version>${bc.version}</version>
    </dependency>
    <dependency>
      <groupId>org.bouncycastle</groupId>
      <artifactId>bcpkix-jdk18on</artifactId>
      <version>${bc.version}</version>
    </dependency>
  </dependencies>

  <build>
    <plugins>
      <plugin>
        <groupId>org.codehaus.mojo</groupId>
        <artifactId>exec-maven-plugin</artifactId>
        <version>3.6.4</version>
      </plugin>
    </plugins>
  </build>
</project>
```

| Elemento | Significato |
|---|---|
| `groupId` / `artifactId` / `version` | identificativo del progetto (le "coordinate" Maven) |
| `maven.compiler.release` = 21 | compila per Java 21 |
| `project.build.sourceEncoding` | i sorgenti sono in UTF-8 (lettere accentate nelle stringhe) |
| `bcprov-jdk18on` | provider BouncyCastle: algoritmi crittografici |
| `bcpkix-jdk18on` | BouncyCastle PKIX: certificati X.509, CSR, CMS (CAdES) |
| `exec-maven-plugin` | permette di eseguire una classe con `mvn exec:java` |

Nella sezione 5.3 si aggiunge la dipendenza **Apache PDFBox** (`org.apache.pdfbox:pdfbox:3.0.8`) per la firma PAdES.

### `.mvn/jvm.config`

```
-Dstdout.encoding=UTF-8 -Dstderr.encoding=UTF-8
```

Senza questa riga la JVM scrive sulla console di Git Bash con la code page di Windows e le lettere accentate appaiono come `�`.

### Creazione del progetto e verifica delle dipendenze

Comandi eseguiti nel terminale Git Bash integrato di VS Code, dalla cartella `HW2/`:

```bash
mkdir -p src/main/java/hw2/{simmetrica,asimmetrica,certificati,firme} dati output .mvn
printf -- '-Dstdout.encoding=UTF-8 -Dstderr.encoding=UTF-8\n' > .mvn/jvm.config
# creazione di pom.xml con il contenuto riportato sopra
mvn -q compile
ls ~/.m2/repository/org/bouncycastle/
```

```
bcpkix-jdk18on/  bcprov-jdk18on/  bcutil-jdk18on/
```

| Parte | Significato |
|---|---|
| `{a,b,c}` | espansione delle graffe di bash: crea le quattro cartelle dei package con un solo comando |
| `printf --` | `--` indica a `printf` che il testo che segue non è una sua opzione, anche se inizia con `-` |
| `mvn -q compile` | scarica dipendenze e plugin e compila. Con `-q`, se va tutto bene, non stampa nulla |

Maven ha scaricato le dipendenze nella cache locale `~/.m2/repository`. Oltre alle due dichiarate (`bcprov`, `bcpkix`) compare **`bcutil`**: è una **dipendenza transitiva**, richiesta da `bcpkix` (contiene le strutture ASN.1 comuni). Maven risolve automaticamente anche le dipendenze delle dipendenze.

### Esecuzione di un programma

```bash
cd "<cartella Homework>/HW2"     # percorso della cartella del progetto sul proprio PC
mvn -q compile exec:java -Dexec.mainClass=hw2.simmetrica.TripleDES
```

| Parte | Significato |
|---|---|
| `-q` | *quiet*: mostra solo l'output del programma e gli errori |
| `compile` | compila i sorgenti in `target/classes` |
| `exec:java` | esegue una classe Java nella stessa JVM di Maven |
| `-Dexec.mainClass=...` | nome completo (package + classe) della classe con il metodo `main` |

La cartella di lavoro del programma è `HW2/`: i percorsi relativi nel codice (`dati/…`, `output/…`) partono da lì.

---

## 1. Crittografia simmetrica

### 1.1 Cifratura con 3DES: KeyGenerator e Cipher

**Obiettivo:** ripetere l'esercizio 1.1 dell'HW1 (3DES in CBC con chiave e IV casuali) con le API JCA.

File: `src/main/java/hw2/simmetrica/TripleDES.java`

```java
package hw2.simmetrica;

import java.nio.charset.StandardCharsets;
import java.security.SecureRandom;
import java.util.HexFormat;
import javax.crypto.Cipher;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;
import javax.crypto.spec.IvParameterSpec;

public class TripleDES {

    public static void main(String[] args) throws Exception {
        HexFormat hex = HexFormat.of();
        String messaggio = "La password per il secondo homework di system security è: System2026";
        byte[] plain = messaggio.getBytes(StandardCharsets.UTF_8);

        // 1. Generazione della chiave 3DES (equivale a: openssl rand -hex 24)
        KeyGenerator kg = KeyGenerator.getInstance("DESede");
        kg.init(168);
        SecretKey chiave = kg.generateKey();

        // 2. Generazione dell'IV (equivale a: openssl rand -hex 8)
        byte[] iv = new byte[8];
        new SecureRandom().nextBytes(iv);

        System.out.println("Algoritmo chiave : " + chiave.getAlgorithm());
        System.out.println("Formato chiave   : " + chiave.getFormat());
        System.out.println("Chiave (" + chiave.getEncoded().length + " byte): " + hex.formatHex(chiave.getEncoded()));
        System.out.println("IV     (" + iv.length + " byte) : " + hex.formatHex(iv));

        // 3. Cifratura (equivale a: openssl enc -des-ede3-cbc -K ... -iv ...)
        Cipher cipher = Cipher.getInstance("DESede/CBC/PKCS5Padding");
        cipher.init(Cipher.ENCRYPT_MODE, chiave, new IvParameterSpec(iv));
        byte[] cifrato = cipher.doFinal(plain);

        System.out.println("Provider         : " + cipher.getProvider());
        System.out.println("Testo in chiaro  : " + plain.length + " byte");
        System.out.println("Testo cifrato    : " + cifrato.length + " byte");
        System.out.println("Cifrato (hex)    : " + hex.formatHex(cifrato));

        // 4. Decifratura (equivale a: openssl enc -d ...)
        Cipher decipher = Cipher.getInstance("DESede/CBC/PKCS5Padding");
        decipher.init(Cipher.DECRYPT_MODE, chiave, new IvParameterSpec(iv));
        byte[] decifrato = decipher.doFinal(cifrato);

        String risultato = new String(decifrato, StandardCharsets.UTF_8);
        System.out.println("Decifrato        : " + risultato);
        System.out.println("Identico all'originale? " + risultato.equals(messaggio));
    }
}
```

**Spiegazione del codice:**

| Istruzione | Significato |
|---|---|
| `getBytes(StandardCharsets.UTF_8)` | i cifrari lavorano su **byte**, non su stringhe: la stringa va codificata (qui in UTF-8) |
| `KeyGenerator.getInstance("DESede")` | generatore di chiavi per 3DES. `DESede` = DES **E**ncrypt-**D**ecrypt-**E**ncrypt |
| `kg.init(168)` | chiave a tre componenti: 3 × 56 = 168 bit effettivi (24 byte con i bit di parità). Con `112` si otterrebbe 3DES a due chiavi (K3 = K1) |
| `SecretKey` | interfaccia di una chiave simmetrica. `getEncoded()` restituisce i byte grezzi (`RAW`) |
| `SecureRandom` | generatore di numeri casuali **crittograficamente sicuro** (CSPRNG). Non va usato `java.util.Random`, che è prevedibile |
| `Cipher.getInstance("DESede/CBC/PKCS5Padding")` | trasformazione nella forma **algoritmo/modalità/padding** |
| `IvParameterSpec` | contenitore per l'IV da passare al `Cipher` |
| `init(Cipher.ENCRYPT_MODE, …)` / `DECRYPT_MODE` | stesso oggetto per cifrare o decifrare: la direzione si sceglie in `init` |
| `doFinal(…)` | elabora tutti i dati e aggiunge (o rimuove) il padding. Per file grandi si usano più chiamate a `update` seguite da `doFinal` |

**PKCS5Padding** in Java corrisponde al padding PKCS#7 di OpenSSL (N byte di valore N): formalmente PKCS#5 è definito solo per blocchi da 8 byte, ma Java usa questo nome anche per AES.

**Esecuzione:**

```bash
mvn -q compile exec:java -Dexec.mainClass=hw2.simmetrica.TripleDES
```

```
Algoritmo chiave : DESede
Formato chiave   : RAW
Chiave (24 byte): ae2afefe4cb979bcfebaf1cda7cb5dd0f8e3153470e91c6d
IV     (8 byte) : 33998fea49285aa0
Provider         : SunJCE version 21
Testo in chiaro  : 69 byte
Testo cifrato    : 72 byte
Cifrato (hex)    : 974e4f3f9d7ee52f0796fcaa20f466532f954aadca5a5e442a60b182209f8d26a9ef8d6faadb117617207e9898e6052a1e51eea9834ecca8053fff4d06830035d151e6c87f3fb006
Decifrato        : La password per il secondo homework di system security è: System2026
Identico all'originale? true
```

**Analisi:**

- **Provider:** l'implementazione di 3DES è stata fornita da **SunJCE**, il provider del JDK per i cifrari simmetrici. Il codice non lo nomina mai: è il meccanismo `getInstance` a sceglierlo (vedi sezione 0).
- **Chiave:** 24 byte = K1‖K2‖K3, come il file `3des.key` dell'HW1. Il formato `RAW` indica che `getEncoded()` restituisce i byte della chiave senza nessuna struttura.
- **Dimensioni e padding:** il messaggio ha 68 caratteri, ma la `è` in UTF-8 occupa 2 byte (`c3 a8`), quindi i byte sono **69**. 69 = 8 × 8 + 5, quindi il padding PKCS#5/PKCS#7 aggiunge 3 byte `03 03 03` e si arriva a **72 byte** = 9 blocchi da 8 byte. È lo stesso comportamento di `openssl enc` (HW1, 1.3.a).
- **Decifratura:** con la stessa chiave e lo stesso IV si ottiene il messaggio originale (`true`).

> Nel terminale di VS Code la `è` compariva come `├¿`: Java scrive i byte UTF-8 `c3 a8`, ma il terminale li interpretava con la code page 850 di Windows (lo stesso effetto `├®` visto con OpenSSL nell'HW1). Il dato è corretto, come conferma il confronto `true`; si risolve impostando il terminale in UTF-8 con `chcp.com 65001`.

**Seconda esecuzione** (dopo `chcp.com 65001`, ora la `è` è visualizzata correttamente):

```
Chiave (24 byte): f7f1b58fe0fb2c203b8a3734fd380ee0971683f19898f8dc
IV     (8 byte) : f4edb96d4ee288ba
...
Cifrato (hex)    : f02b393a0cb34ad974df2449c2864b6192cab82b0713f78142c398ec6c44edb89d55e2c6ee0ba204861a4089ebb2ab793f89fd887019ab8be28a5197e946c8cfb493df492df788b5
Decifrato        : La password per il secondo homework di system security è: System2026
Identico all'originale? true
```

Chiave, IV e testo cifrato sono **completamente diversi** a ogni esecuzione, perché sono prodotti dal CSPRNG. Va però distinto il ruolo dei due valori:

- la **chiave** qui cambia solo perché il programma ne genera una nuova a ogni avvio. In un caso reale è fissa e condivisa tra mittente e destinatario, e resta il **problema della distribuzione delle chiavi**, tipico della crittografia simmetrica. Si risolve con la crittografia asimmetrica (cifratura ibrida, HW1 sez. 2.4, e sezione 2 di questo homework) o con Diffie-Hellman;
- l'**IV** invece deve cambiare a ogni cifratura **anche con la stessa chiave**: è ciò che rende la cifratura CBC non deterministica, così lo stesso messaggio cifrato due volte produce due testi cifrati diversi. Non è segreto e viaggia insieme al testo cifrato.

Inoltre la chiave esiste solo nella memoria del programma: alla fine dell'esecuzione è persa e il testo cifrato non si può più decifrare. Per conservarla serve un `KeyStore` (vedi sezione 3).

**Bit di parità della chiave.** Primi byte della chiave della prima esecuzione, in binario:

| Byte | Binario | Bit a 1 |
|---|---|---|
| `ae` | `1010 1110` | 5 |
| `2a` | `0010 1010` | 3 |
| `fe` | `1111 1110` | 7 |
| `4c` | `0100 1100` | 3 |

Tutti i byte hanno un numero **dispari** di bit a 1, e lo stesso vale per tutti gli altri byte della chiave e per le altre esecuzioni (es. `f7` = 7 bit, `01` = 1 bit). Ogni byte di una chiave DES contiene **7 bit di chiave + 1 bit di parità** (il meno significativo), scelto in modo che il numero di bit a 1 sia dispari (*odd parity*): per questo una chiave DES da 64 bit ha solo **56 bit effettivi**, e 3DES 3 × 56 = 168. `KeyGenerator` di SunJCE imposta correttamente i bit di parità; `openssl rand -hex 24` dell'HW1 produceva invece 24 byte del tutto casuali, con parità non corretta. Non è un errore: DES **ignora** i bit di parità, quindi entrambe le chiavi funzionano e hanno la stessa sicurezza (sono un residuo storico per il controllo degli errori di trasmissione).

### 1.2 AES-256 in modalità CBC

**Obiettivo:** ripetere l'esercizio 1.1 con **AES-256**, l'algoritmo raccomandato al posto di 3DES (HW1, sezione 1.5), e confrontare i risultati.

**Richiami:** AES ha **blocchi da 128 bit (16 byte)** e chiavi da 128, 192 o 256 bit. Rispetto a 3DES cambiano quindi la lunghezza della chiave (32 byte invece di 24), dell'IV (16 byte invece di 8) e del padding (multipli di 16 invece di 8).

File: `src/main/java/hw2/simmetrica/Aes.java`

```java
package hw2.simmetrica;

import java.nio.charset.StandardCharsets;
import java.security.SecureRandom;
import java.util.HexFormat;
import javax.crypto.Cipher;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;
import javax.crypto.spec.IvParameterSpec;

public class Aes {

    public static void main(String[] args) throws Exception {
        HexFormat hex = HexFormat.of();
        String messaggio = "La password per il secondo homework di system security è: System2026";
        byte[] plain = messaggio.getBytes(StandardCharsets.UTF_8);

        // 1. Generazione della chiave AES-256 (equivale a: openssl rand -hex 32)
        KeyGenerator kg = KeyGenerator.getInstance("AES");
        kg.init(256);
        SecretKey chiave = kg.generateKey();

        // 2. Generazione dell'IV: 16 byte, cioè un blocco AES (equivale a: openssl rand -hex 16)
        byte[] iv = new byte[16];
        new SecureRandom().nextBytes(iv);

        System.out.println("Algoritmo chiave : " + chiave.getAlgorithm());
        System.out.println("Formato chiave   : " + chiave.getFormat());
        System.out.println("Chiave (" + chiave.getEncoded().length + " byte): " + hex.formatHex(chiave.getEncoded()));
        System.out.println("IV     (" + iv.length + " byte) : " + hex.formatHex(iv));

        // 3. Cifratura (equivale a: openssl enc -aes-256-cbc -K ... -iv ...)
        Cipher cipher = Cipher.getInstance("AES/CBC/PKCS5Padding");
        cipher.init(Cipher.ENCRYPT_MODE, chiave, new IvParameterSpec(iv));
        byte[] cifrato = cipher.doFinal(plain);

        System.out.println("Provider         : " + cipher.getProvider());
        System.out.println("Testo in chiaro  : " + plain.length + " byte");
        System.out.println("Testo cifrato    : " + cifrato.length + " byte");
        System.out.println("Cifrato (hex)    : " + hex.formatHex(cifrato));

        // 4. Decifratura (equivale a: openssl enc -d -aes-256-cbc ...)
        Cipher decipher = Cipher.getInstance("AES/CBC/PKCS5Padding");
        decipher.init(Cipher.DECRYPT_MODE, chiave, new IvParameterSpec(iv));
        byte[] decifrato = decipher.doFinal(cifrato);

        String risultato = new String(decifrato, StandardCharsets.UTF_8);
        System.out.println("Decifrato        : " + risultato);
        System.out.println("Identico all'originale? " + risultato.equals(messaggio));
    }
}
```

**Differenze rispetto a `TripleDES.java`:** la struttura è identica (schema `getInstance` → `init` → `doFinal`), cambiano solo nomi e dimensioni.

| 3DES (1.1) | AES (1.2) | Perché |
|---|---|---|
| `KeyGenerator.getInstance("DESede")` | `KeyGenerator.getInstance("AES")` | algoritmo diverso |
| `kg.init(168)` | `kg.init(256)` | AES-256: chiave da 32 byte, senza bit di parità |
| `new byte[8]` | `new byte[16]` | l'IV è lungo quanto un blocco: 8 byte in DES, 16 in AES |
| `"DESede/CBC/PKCS5Padding"` | `"AES/CBC/PKCS5Padding"` | stessa modalità e stesso padding (per AES il nome resta `PKCS5Padding`, ma è PKCS#7 a 16 byte) |

È un esempio dell'**indipendenza dall'implementazione** di JCA: per cambiare algoritmo basta cambiare le stringhe passate a `getInstance`.

**Esecuzione:**

```bash
mvn -q compile exec:java -Dexec.mainClass=hw2.simmetrica.Aes
```

```
Algoritmo chiave : AES
Formato chiave   : RAW
Chiave (32 byte): e6377db42cb6aab879708cb4303158f95c906ef1c856a3b6c1da7ad593163bb1
IV     (16 byte) : 1c18375724a086cd2ecde4ae6ff9a591
Provider         : SunJCE version 21
Testo in chiaro  : 69 byte
Testo cifrato    : 80 byte
Cifrato (hex)    : 204a0d9c680ef5c264587934c0527597543e9e27a5b546c8f83d01f5bc40aa11174c094012669fd90d6e08e4c4bc530b009631f0af6509439e14a44840947294fd303d19bffa2a738e250cdb9642707a
Decifrato        : La password per il secondo homework di system security è: System2026
Identico all'originale? true
```

**Analisi:**

- **Chiave e IV:** 32 byte (256 bit) di chiave e 16 byte di IV, il doppio di 3DES perché il blocco AES è da 16 byte.
- **Dimensioni e padding:** con lo stesso messaggio di 69 byte, 69 = 4 × 16 + 5, quindi il padding aggiunge **11 byte** di valore `0x0b` e il testo cifrato è di **80 byte** = 5 blocchi da 16. Con 3DES lo stesso messaggio diventava di 72 byte (padding di 3 byte su blocchi da 8): il padding dipende dalla dimensione del blocco, non dalla lunghezza della chiave.
- **Provider:** anche AES è fornito da **SunJCE**.

**Confronto 3DES / AES in JCA:**

| | 3DES (1.1) | AES-256 (1.2) |
|---|---|---|
| Nome JCA | `DESede` | `AES` |
| Chiave | 24 byte (168 bit effettivi, ~112 bit di sicurezza) | 32 byte (256 bit) |
| Blocco / IV | 8 byte | 16 byte |
| Testo cifrato per 69 byte | 72 byte | 80 byte |
| Codice | — | identico, cambiano solo le stringhe e le dimensioni |

> **Possibili estensioni (non svolte):** modalità **GCM** (`AES/GCM/NoPadding` con `GCMParameterSpec`), che aggiunge un tag di autenticazione e rileva le manomissioni del testo cifrato; derivazione della chiave da password con **PBKDF2** (`SecretKeyFactory.getInstance("PBKDF2WithHmacSHA256")`), come nell'HW1 1.4.

---

## 2. Crittografia asimmetrica (RSA)

**Richiami:** vedi HW1, sezione 2. Ogni utente ha una coppia di chiavi: la **pubblica** `(n, e)` serve a cifrare e a verificare le firme, la **privata** `(n, d)` a decifrare e a firmare.

### 2.1 Coppia di chiavi RSA, cifratura e decifratura

**Obiettivo:** ripetere gli esercizi 2.1 e 2.2 dell'HW1 (generazione delle chiavi, cifratura con la pubblica e decifratura con la privata) con JCA.

File: `src/main/java/hw2/asimmetrica/Rsa.java`

```java
package hw2.asimmetrica;

import java.nio.charset.StandardCharsets;
import java.security.KeyPair;
import java.security.KeyPairGenerator;
import java.security.PrivateKey;
import java.security.PublicKey;
import java.security.interfaces.RSAPublicKey;
import java.util.HexFormat;
import javax.crypto.Cipher;

public class Rsa {

    public static void main(String[] args) throws Exception {
        HexFormat hex = HexFormat.of();
        String messaggio = "Ciao, questo messaggio è confidenziale. La password di accesso è: System2026";
        byte[] plain = messaggio.getBytes(StandardCharsets.UTF_8);

        // 1. Generazione della coppia di chiavi (equivale a: openssl genpkey -algorithm RSA -pkeyopt rsa_keygen_bits:2048)
        KeyPairGenerator kpg = KeyPairGenerator.getInstance("RSA");
        kpg.initialize(2048);
        KeyPair coppia = kpg.generateKeyPair();
        PublicKey pubblica = coppia.getPublic();
        PrivateKey privata = coppia.getPrivate();

        // 2. Contenuto della chiave pubblica (equivale a: openssl pkey -pubin -text)
        RSAPublicKey rsaPub = (RSAPublicKey) pubblica;
        System.out.println("Provider chiavi  : " + kpg.getProvider());
        System.out.println("Modulo n         : " + rsaPub.getModulus().bitLength() + " bit");
        System.out.println("Esponente e      : " + rsaPub.getPublicExponent());
        System.out.println("Pubblica, formato: " + pubblica.getFormat() + ", " + pubblica.getEncoded().length + " byte");
        System.out.println("Privata,  formato: " + privata.getFormat() + ", " + privata.getEncoded().length + " byte");

        // 3. Cifratura con la chiave PUBBLICA (equivale a: openssl pkeyutl -encrypt -pubin)
        Cipher cipher = Cipher.getInstance("RSA/ECB/OAEPWithSHA-256AndMGF1Padding");
        cipher.init(Cipher.ENCRYPT_MODE, pubblica);
        byte[] cifrato = cipher.doFinal(plain);

        System.out.println("Provider cifrario: " + cipher.getProvider());
        System.out.println("Testo in chiaro  : " + plain.length + " byte");
        System.out.println("Testo cifrato    : " + cifrato.length + " byte");
        System.out.println("Cifrato (inizio) : " + hex.formatHex(cifrato, 0, 16) + "...");

        // 4. Decifratura con la chiave PRIVATA (equivale a: openssl pkeyutl -decrypt)
        cipher.init(Cipher.DECRYPT_MODE, privata);
        String risultato = new String(cipher.doFinal(cifrato), StandardCharsets.UTF_8);
        System.out.println("Decifrato        : " + risultato);
        System.out.println("Identico all'originale? " + risultato.equals(messaggio));
    }
}
```

**Spiegazione del codice:**

| Istruzione | Significato |
|---|---|
| `KeyPairGenerator.getInstance("RSA")` | generatore di **coppie** di chiavi (per la simmetrica era `KeyGenerator`) |
| `kpg.initialize(2048)` | lunghezza del modulo `n` in bit. Nota: qui il metodo si chiama `initialize`, non `init` |
| `generateKeyPair()` | restituisce un `KeyPair`, da cui si estraggono `getPublic()` e `getPrivate()` |
| `(RSAPublicKey) pubblica` | *cast* all'interfaccia specifica di RSA, che espone `getModulus()` (n) e `getPublicExponent()` (e) |
| `getFormat()` / `getEncoded()` | la pubblica è codificata in formato **X.509** (*SubjectPublicKeyInfo*), la privata in **PKCS#8**: sono le stesse strutture dei file PEM di OpenSSL |
| `"RSA/ECB/OAEPWithSHA-256AndMGF1Padding"` | RSA con padding **OAEP** (basato su SHA-256), più sicuro del PKCS#1 v1.5 usato di default da OpenSSL nell'HW1 e da `Cipher.getInstance("RSA")`. "ECB" è solo un segnaposto: RSA cifra un unico blocco |
| `init(ENCRYPT_MODE, pubblica)` | si cifra con la chiave **pubblica** del destinatario. Non serve IV: la casualità è dentro il padding OAEP |
| `init(DECRYPT_MODE, privata)` | si decifra con la chiave **privata**. Lo stesso oggetto `Cipher` viene riusato reinizializzandolo |

**Esecuzione:**

```bash
mvn -q compile exec:java -Dexec.mainClass=hw2.asimmetrica.Rsa
```

```
Provider chiavi  : SunRsaSign version 21
Modulo n         : 2048 bit
Esponente e      : 65537
Pubblica, formato: X.509, 294 byte
Privata,  formato: PKCS#8, 1218 byte
Provider cifrario: SunJCE version 21
Testo in chiaro  : 78 byte
Testo cifrato    : 256 byte
Cifrato (inizio) : a5c1e10419b78a4ca2a9404e5706bc64...
Decifrato        : Ciao, questo messaggio è confidenziale. La password di accesso è: System2026
Identico all'originale? true
```

**Analisi:**

- **Chiave:** modulo da 2048 bit ed esponente pubblico **65537** (2¹⁶ + 1), gli stessi valori ottenuti con `openssl genpkey` nell'HW1.
- **Formati:** la chiave pubblica è codificata in **X.509** (*SubjectPublicKeyInfo*, 294 byte in DER): è esattamente il contenuto, in Base64, del file PEM `-----BEGIN PUBLIC KEY-----` dell'HW1. La privata è in **PKCS#8** (~1218 byte, perché contiene anche `d`, `p`, `q` e i valori ausiliari per il CRT), come il file `BEGIN PRIVATE KEY`. La sua dimensione esatta può variare di qualche byte tra un'esecuzione e l'altra, a seconda di quanti byte servono per codificare i singoli numeri.
- **Dimensione del testo cifrato:** **256 byte = 2048 bit**, cioè la dimensione del modulo, indipendentemente dai 78 byte del messaggio. È lo stesso risultato dell'HW1 (`msg.enc` di 256 byte): RSA lavora su numeri modulo `n`.
- **Limite sul messaggio:** con OAEP e SHA-256 si possono cifrare al massimo 256 − 2 × 32 − 2 = **190 byte** (con PKCS#1 v1.5 erano 245). OAEP "costa" più spazio, ma è sicuro contro gli attacchi a padding oracle. Per dati più lunghi si usa la cifratura ibrida (HW1, 2.4).
- **Due provider diversi:** le chiavi sono state generate da **SunRsaSign**, la cifratura è stata eseguita da **SunJCE**. Funziona perché le chiavi sono oggetti **standard** (interfacce `RSAPublicKey`/`RSAPrivateKey`, codifiche X.509 e PKCS#8): qualsiasi provider sa usarle. È un esempio concreto del principio di **interoperabilità** tra provider.

### 2.2 Firma digitale e verifica

**Obiettivo:** ripetere l'esercizio 2.3 dell'HW1 (firma con la chiave privata, verifica con la pubblica, verifica dopo una modifica) con la engine class `Signature`.

File: `src/main/java/hw2/asimmetrica/Firma.java`

```java
package hw2.asimmetrica;

import java.nio.charset.StandardCharsets;
import java.security.KeyPair;
import java.security.KeyPairGenerator;
import java.security.Signature;
import java.util.HexFormat;

public class Firma {

    public static void main(String[] args) throws Exception {
        HexFormat hex = HexFormat.of();
        byte[] documento = "Io sottoscritto autorizzo il pagamento di 100 euro.".getBytes(StandardCharsets.UTF_8);

        // 1. Coppia di chiavi del firmatario
        KeyPairGenerator kpg = KeyPairGenerator.getInstance("RSA");
        kpg.initialize(2048);
        KeyPair coppia = kpg.generateKeyPair();

        // 2. Firma con la chiave PRIVATA (equivale a: openssl dgst -sha256 -sign rsa_priv.pem)
        Signature firmatario = Signature.getInstance("SHA256withRSA");
        firmatario.initSign(coppia.getPrivate());
        firmatario.update(documento);
        byte[] firma = firmatario.sign();

        System.out.println("Provider         : " + firmatario.getProvider());
        System.out.println("Documento        : " + documento.length + " byte");
        System.out.println("Firma            : " + firma.length + " byte");
        System.out.println("Firma (inizio)   : " + hex.formatHex(firma, 0, 16) + "...");

        // 3. Verifica con la chiave PUBBLICA (equivale a: openssl dgst -sha256 -verify rsa_pub.pem -signature ...)
        Signature verificatore = Signature.getInstance("SHA256withRSA");
        verificatore.initVerify(coppia.getPublic());
        verificatore.update(documento);
        System.out.println("Firma valida sul documento originale? " + verificatore.verify(firma));

        // 4. Verifica dopo una modifica del documento
        byte[] modificato = "Io sottoscritto autorizzo il pagamento di 900 euro.".getBytes(StandardCharsets.UTF_8);
        verificatore.initVerify(coppia.getPublic());
        verificatore.update(modificato);
        System.out.println("Firma valida sul documento modificato? " + verificatore.verify(firma));
    }
}
```

**Spiegazione del codice:**

| Istruzione | Significato |
|---|---|
| `Signature.getInstance("SHA256withRSA")` | algoritmo di firma: hash **SHA-256** del documento, poi firma RSA (padding PKCS#1 v1.5). È lo stesso schema di `openssl dgst -sha256 -sign` |
| `initSign(privata)` | modalità firma: si usa la chiave **privata** |
| `update(documento)` | passa i dati da firmare (anche a pezzi, per file grandi). L'hash viene calcolato internamente |
| `sign()` | restituisce la firma |
| `initVerify(pubblica)` | modalità verifica: si usa la chiave **pubblica** |
| `verify(firma)` | ricalcola l'hash dei dati passati con `update` e lo confronta con quello contenuto nella firma: `true` o `false` |

Non c'è un `Cipher`: la firma è un'operazione diversa dalla cifratura e ha la sua engine class.

**Esecuzione:**

```bash
mvn -q compile exec:java -Dexec.mainClass=hw2.asimmetrica.Firma
```

```
Provider         : SunRsaSign version 21
Documento        : 51 byte
Firma            : 256 byte
Firma (inizio)   : 142dc8cc7c47b3df91618ac5557953d7...
Firma valida sul documento originale? true
Firma valida sul documento modificato? false
```

**Analisi:**

- **Provider:** la firma RSA è fornita da **SunRsaSign** (nella 2.1 la *cifratura* RSA era di SunJCE: provider diversi per servizi diversi).
- **Dimensione della firma:** **256 byte**, come il modulo da 2048 bit e come `msg.sig` dell'HW1. Non dipende dalla lunghezza del documento (51 byte qui, ma sarebbe uguale per un file di 1 GB), perché si firma l'**hash** SHA-256 (32 byte), non il documento.
- **Documento modificato:** basta cambiare una cifra (100 → 900 euro) perché l'hash cambi completamente e la verifica restituisca `false`. La firma garantisce quindi l'**integrità**: qualunque modifica viene rilevata. Garantisce inoltre l'**autenticità** e il **non ripudio**, perché solo il possessore della chiave privata può produrre una firma che si verifica con la sua chiave pubblica (vedi HW1, 2.3).
- **Differenza con OpenSSL:** `verify` non lancia un'eccezione per una firma non valida, ma restituisce `false`. Tocca al programma controllare il valore restituito: ignorarlo è un errore di sicurezza comune.

---

## 3. Certificati X.509 e catena di certificazione

**Richiami:** vedi HW1, sezione 3. Un certificato X.509 v3 lega un'**identità** (Subject) a una **chiave pubblica**, ed è firmato da una CA (Issuer). Si costruisce la stessa PKI a tre livelli dell'HW1:

```
Root CA                    (autofirmata, trust anchor)
  └── CA Intermedia        (firmata dalla Root CA)
        └── Server         (firmato dalla CA Intermedia)
```

**Perché serve BouncyCastle:** il JDK sa **leggere** e **verificare** i certificati (`CertificateFactory`, `X509Certificate`, `CertPathValidator`), ma non ha un'API pubblica per **crearli** (`keytool` usa classi interne del JDK). Le classi di BouncyCastle (`bcpkix`) usate:

| Classe BC | Ruolo | Equivalente HW1 |
|---|---|---|
| `X500Name` | Distinguished Name (`C=…, O=…, CN=…`) | `-subj "/C=IT/O=…/CN=…"` |
| `JcaX509v3CertificateBuilder` | raccoglie i campi del certificato: Issuer, seriale, validità, Subject, chiave pubblica | `openssl req -x509` / `-CA` |
| `addExtension(…)` | aggiunge le estensioni v3 | `-addext "…"` |
| `JcaX509ExtensionUtils` | calcola SKI e AKI dalla chiave pubblica | aggiunti in automatico da OpenSSL |
| `JcaContentSignerBuilder` → `ContentSigner` | firma la struttura del certificato con la chiave privata dell'Issuer | `-key` / `-CAkey` |
| `JcaX509CertificateConverter` | converte il risultato BC in un `X509Certificate` standard di JCA | — |
| `JcaPEMWriter` | scrive il certificato in formato PEM | `-out file.crt` |

Il prefisso **`Jca`** indica le classi "ponte" che accettano oggetti JCA standard (`PublicKey`, `PrivateKey`) e restituiscono oggetti JCA standard (`X509Certificate`).

### 3.1 Root CA autofirmata

**Obiettivo:** creare in Java il certificato autofirmato della Root CA, con le stesse estensioni dell'HW1 (3.1), salvarlo in PEM e controllarlo con OpenSSL.

File: `src/main/java/hw2/certificati/RootCA.java`

```java
package hw2.certificati;

import java.io.FileWriter;
import java.math.BigInteger;
import java.security.KeyPair;
import java.security.KeyPairGenerator;
import java.security.SecureRandom;
import java.security.cert.X509Certificate;
import java.time.Duration;
import java.time.Instant;
import java.util.Date;
import org.bouncycastle.asn1.x500.X500Name;
import org.bouncycastle.asn1.x509.BasicConstraints;
import org.bouncycastle.asn1.x509.Extension;
import org.bouncycastle.asn1.x509.KeyUsage;
import org.bouncycastle.cert.X509v3CertificateBuilder;
import org.bouncycastle.cert.jcajce.JcaX509CertificateConverter;
import org.bouncycastle.cert.jcajce.JcaX509ExtensionUtils;
import org.bouncycastle.cert.jcajce.JcaX509v3CertificateBuilder;
import org.bouncycastle.openssl.jcajce.JcaPEMWriter;
import org.bouncycastle.operator.ContentSigner;
import org.bouncycastle.operator.jcajce.JcaContentSignerBuilder;

public class RootCA {

    public static void main(String[] args) throws Exception {
        // 1. Coppia di chiavi della Root CA (equivale a: openssl genpkey ... rsa_keygen_bits:3072)
        KeyPairGenerator kpg = KeyPairGenerator.getInstance("RSA");
        kpg.initialize(3072);
        KeyPair rootKeys = kpg.generateKeyPair();

        // 2. Dati del certificato
        X500Name nome = new X500Name("C=IT, O=Homework System Security, CN=Root CA Homework JCA");
        BigInteger seriale = new BigInteger(159, new SecureRandom());
        Instant adesso = Instant.now();
        Date inizio = Date.from(adesso);
        Date fine = Date.from(adesso.plus(Duration.ofDays(3650)));

        // 3. Costruzione del certificato: Issuer = Subject (autofirmato)
        X509v3CertificateBuilder builder = new JcaX509v3CertificateBuilder(
                nome, seriale, inizio, fine, nome, rootKeys.getPublic());

        // 4. Estensioni v3 (equivale a: -addext ...)
        JcaX509ExtensionUtils extUtils = new JcaX509ExtensionUtils();
        builder.addExtension(Extension.basicConstraints, true, new BasicConstraints(true));
        builder.addExtension(Extension.keyUsage, true,
                new KeyUsage(KeyUsage.keyCertSign | KeyUsage.cRLSign));
        builder.addExtension(Extension.subjectKeyIdentifier, false,
                extUtils.createSubjectKeyIdentifier(rootKeys.getPublic()));
        builder.addExtension(Extension.authorityKeyIdentifier, false,
                extUtils.createAuthorityKeyIdentifier(rootKeys.getPublic()));

        // 5. Firma con la chiave privata della Root stessa
        ContentSigner signer = new JcaContentSignerBuilder("SHA256withRSA").build(rootKeys.getPrivate());
        X509Certificate rootCert = new JcaX509CertificateConverter().getCertificate(builder.build(signer));

        // 6. Controllo: la firma si verifica con la chiave pubblica della Root stessa
        rootCert.verify(rootKeys.getPublic());
        System.out.println("Certificato creato e firma verificata");
        System.out.println("Subject : " + rootCert.getSubjectX500Principal());
        System.out.println("Issuer  : " + rootCert.getIssuerX500Principal());
        System.out.println("Seriale : " + rootCert.getSerialNumber().toString(16));
        System.out.println("Validità: " + rootCert.getNotBefore() + "  ->  " + rootCert.getNotAfter());

        // 7. Salvataggio in formato PEM (come root_ca.crt dell'HW1)
        try (JcaPEMWriter pem = new JcaPEMWriter(new FileWriter("output/root_ca.crt"))) {
            pem.writeObject(rootCert);
        }
        System.out.println("Salvato in output/root_ca.crt");
    }
}
```

**Spiegazione del codice:**

| Istruzione | Significato |
|---|---|
| `kpg.initialize(3072)` | chiave a 3072 bit per la CA, come nell'HW1 (una CA resta in uso molti anni) |
| `new X500Name("C=IT, O=…, CN=…")` | nome della Root CA. Usato due volte nel builder: come **Issuer** e come **Subject** |
| `new BigInteger(159, new SecureRandom())` | numero di serie casuale e positivo, < 2¹⁵⁹ (RFC 5280: al massimo 20 byte, positivo). La casualità protegge dagli attacchi a collisione sull'hash |
| `Instant.now()`, `plus(Duration.ofDays(3650))` | validità di 10 anni (`-days 3650`). `Date.from` converte nel tipo richiesto dal builder |
| `new JcaX509v3CertificateBuilder(issuer, seriale, inizio, fine, subject, chiavePubblica)` | campi principali. Issuer = Subject → certificato **autofirmato** |
| `Extension.basicConstraints, true, new BasicConstraints(true)` | `basicConstraints=critical,CA:TRUE`. Il secondo parametro `true` = estensione **critica** |
| `new KeyUsage(KeyUsage.keyCertSign \| KeyUsage.cRLSign)` | `keyUsage=critical,keyCertSign,cRLSign`. I flag si combinano con l'OR bit a bit `\|` |
| `createSubjectKeyIdentifier` / `createAuthorityKeyIdentifier` | SKI e AKI. Per una Root sono uguali: la chiave che firma è quella certificata |
| `new JcaContentSignerBuilder("SHA256withRSA").build(privata)` | oggetto che firma con la chiave privata della Root stessa |
| `builder.build(signer)` | assembla il certificato e lo firma |
| `rootCert.verify(pubblica)` | controllo: la firma si verifica con la chiave pubblica della Root. Se non fosse valida lancerebbe un'eccezione |
| `try (JcaPEMWriter pem = …) { … }` | *try-with-resources*: il file viene chiuso automaticamente alla fine del blocco |

**Esecuzione e controllo con OpenSSL:**

```bash
mvn -q compile exec:java -Dexec.mainClass=hw2.certificati.RootCA
openssl x509 -in output/root_ca.crt -text -noout
```

```
Certificato creato e firma verificata
Subject : CN=Root CA Homework JCA, O=Homework System Security, C=IT
Issuer  : CN=Root CA Homework JCA, O=Homework System Security, C=IT
Seriale : 7b46687654288419019523c9433aa14f51a8b9f3
Validità: Tue Nov 17 18:29:45 CET 2026  ->  Fri Nov 14 18:29:45 CET 2036
Salvato in output/root_ca.crt
```

```
Certificate:
    Data:
        Version: 3 (0x2)
        Serial Number:
            7b:46:68:76:54:28:84:19:01:95:23:c9:43:3a:a1:4f:51:a8:b9:f3
        Signature Algorithm: sha256WithRSAEncryption
        Issuer: C=IT, O=Homework System Security, CN=Root CA Homework JCA
        Validity
            Not Before: Nov 17 17:29:45 2026 GMT
            Not After : Nov 14 17:29:45 2036 GMT
        Subject: C=IT, O=Homework System Security, CN=Root CA Homework JCA
        Subject Public Key Info:
            Public Key Algorithm: rsaEncryption
                Public-Key: (3072 bit)
                Modulus:
                    00:bf:31:c3:5f:4a:75:44:24:f8:3e:01:e2:b6:57:
                    ...
                Exponent: 65537 (0x10001)
        X509v3 extensions:
            X509v3 Basic Constraints: critical
                CA:TRUE
            X509v3 Key Usage: critical
                Certificate Sign, CRL Sign
            X509v3 Subject Key Identifier:
                79:31:55:F5:C5:C5:E1:A2:C3:2C:82:DB:55:A7:A5:67:4E:4B:9D:5C
            X509v3 Authority Key Identifier:
                79:31:55:F5:C5:C5:E1:A2:C3:2C:82:DB:55:A7:A5:67:4E:4B:9D:5C
    Signature Algorithm: sha256WithRSAEncryption
    Signature Value:
        82:1f:b2:74:1f:90:4f:8e:1b:50:c1:a8:6d:82:ec:42:60:8f:
        ...
```

**Analisi:**

- **Compatibilità:** il certificato creato da BouncyCastle è letto da OpenSSL senza errori. Entrambi seguono lo stesso standard (X.509 v3, codifica DER, involucro PEM), quindi un certificato prodotto in Java si può usare con qualsiasi altro strumento.
- **Stessi campi della Root dell'HW1 (3.1):** versione 3, seriale casuale da 160 bit, `sha256WithRSAEncryption`, Issuer = Subject, validità di 10 anni, chiave RSA da 3072 bit con e = 65537, estensioni `Basic Constraints: critical CA:TRUE` e `Key Usage: critical Certificate Sign, CRL Sign`, firma da 384 byte. Non manca nulla e non c'è nulla in più: con OpenSSL SKI e AKI erano aggiunti in automatico, qui sono stati aggiunti esplicitamente nel codice.
- **SKI = AKI:** come per ogni Root, la chiave che firma è la stessa che viene certificata (certificato autofirmato).
- **Ordine del nome:** Java stampa `CN=…, O=…, C=IT`, OpenSSL `C=IT, O=…, CN=…`. È **lo stesso nome**: nel certificato il DN è una sequenza ordinata di attributi (prima `C`, poi `O`, poi `CN`). OpenSSL li stampa nell'ordine in cui sono codificati, mentre Java (`X500Principal`) usa la rappresentazione testuale dell'RFC 2253/4514, che li elenca **in ordine inverso**, dal più specifico al più generale.
- **Orari:** Java mostra l'ora locale (CET, UTC+1), OpenSSL l'ora GMT: 18:29:45 CET = 17:29:45 GMT. Nel certificato le date sono sempre memorizzate in UTC.
- **Limite di questo programma:** la chiave privata della Root esiste solo in memoria e va persa a fine esecuzione, quindi questa Root non potrebbe firmare altri certificati. Nella 3.2 l'intera catena viene costruita in un unico programma, e la chiave che serve dopo viene salvata in un keystore.

### 3.2 Catena di certificati e keystore PKCS#12

**Obiettivo:** costruire la catena completa **Root CA → CA Intermedia → certificato end-entity**, come nell'HW1 (3.1–3.3), e salvare la chiave privata dell'utente finale con la sua catena in un **keystore PKCS#12** (HW1, sezione 4).

Come certificato end-entity si emette quello di un **firmatario** (una persona), invece che di un server: servirà nella sezione 5 per firmare i documenti in formato CAdES e PAdES.

| Livello | Firmato da | Chiave | Validità | Estensioni |
|---|---|---|---|---|
| Root CA | se stessa | RSA 3072 | 10 anni | `CA:TRUE`, `keyCertSign, cRLSign` |
| CA Intermedia | Root CA | RSA 3072 | 5 anni | `CA:TRUE, pathlen:0`, `keyCertSign, cRLSign` |
| Firmatario | CA Intermedia | RSA 2048 | 1 anno | `CA:FALSE`, `digitalSignature, nonRepudiation` |

Per non ripetere tre volte lo stesso codice, le parti comuni sono raccolte in **metodi** (`nuoveChiavi`, `builderBase`, `firma`, `salvaPem`).

File: `src/main/java/hw2/certificati/Catena.java`

```java
package hw2.certificati;

import java.io.FileOutputStream;
import java.io.FileWriter;
import java.math.BigInteger;
import java.security.KeyPair;
import java.security.KeyPairGenerator;
import java.security.KeyStore;
import java.security.PrivateKey;
import java.security.PublicKey;
import java.security.SecureRandom;
import java.security.cert.Certificate;
import java.security.cert.X509Certificate;
import java.time.Duration;
import java.time.Instant;
import java.util.Date;
import org.bouncycastle.asn1.x500.X500Name;
import org.bouncycastle.asn1.x509.BasicConstraints;
import org.bouncycastle.asn1.x509.Extension;
import org.bouncycastle.asn1.x509.KeyUsage;
import org.bouncycastle.cert.X509v3CertificateBuilder;
import org.bouncycastle.cert.jcajce.JcaX509CertificateConverter;
import org.bouncycastle.cert.jcajce.JcaX509ExtensionUtils;
import org.bouncycastle.cert.jcajce.JcaX509v3CertificateBuilder;
import org.bouncycastle.openssl.jcajce.JcaPEMWriter;
import org.bouncycastle.operator.jcajce.JcaContentSignerBuilder;

public class Catena {

    static final char[] PASSWORD = "Homework2026".toCharArray();

    public static void main(String[] args) throws Exception {
        // ---------- 1. Root CA (come in RootCA.java) ----------
        KeyPair rootKeys = nuoveChiavi(3072);
        X500Name rootNome = new X500Name("C=IT, O=Homework System Security, CN=Root CA Homework JCA");

        X509v3CertificateBuilder b = builderBase(rootNome, rootKeys.getPublic(), rootNome, rootKeys.getPublic(), 3650);
        b.addExtension(Extension.basicConstraints, true, new BasicConstraints(true));
        b.addExtension(Extension.keyUsage, true, new KeyUsage(KeyUsage.keyCertSign | KeyUsage.cRLSign));
        X509Certificate rootCert = firma(b, rootKeys.getPrivate());

        // ---------- 2. CA Intermedia, firmata dalla Root ----------
        KeyPair interKeys = nuoveChiavi(3072);
        X500Name interNome = new X500Name("C=IT, O=Homework System Security, CN=Intermediate CA Homework JCA");

        b = builderBase(rootNome, rootKeys.getPublic(), interNome, interKeys.getPublic(), 1825);
        b.addExtension(Extension.basicConstraints, true, new BasicConstraints(0));   // CA:TRUE, pathlen:0
        b.addExtension(Extension.keyUsage, true, new KeyUsage(KeyUsage.keyCertSign | KeyUsage.cRLSign));
        X509Certificate interCert = firma(b, rootKeys.getPrivate());

        // ---------- 3. Certificato end-entity del firmatario, firmato dall'Intermedia ----------
        KeyPair userKeys = nuoveChiavi(2048);
        X500Name userNome = new X500Name("C=IT, O=Homework System Security, CN=Firmatario Homework JCA");

        b = builderBase(interNome, interKeys.getPublic(), userNome, userKeys.getPublic(), 365);
        b.addExtension(Extension.basicConstraints, true, new BasicConstraints(false));  // CA:FALSE
        b.addExtension(Extension.keyUsage, true,
                new KeyUsage(KeyUsage.digitalSignature | KeyUsage.nonRepudiation));
        X509Certificate userCert = firma(b, interKeys.getPrivate());

        // ---------- 4. Controllo delle firme lungo la catena ----------
        rootCert.verify(rootKeys.getPublic());    // Root firmata da se stessa
        interCert.verify(rootKeys.getPublic());   // Intermedia firmata dalla Root
        userCert.verify(interKeys.getPublic());   // Firmatario firmato dall'Intermedia
        System.out.println("Firme della catena verificate");
        stampa("Root      ", rootCert);
        stampa("Intermedia", interCert);
        stampa("Firmatario", userCert);

        // ---------- 5. Salvataggio dei certificati in PEM ----------
        salvaPem(rootCert, "output/root_ca.crt");
        salvaPem(interCert, "output/inter_ca.crt");
        salvaPem(userCert, "output/firmatario.crt");

        // ---------- 6. Chiave privata del firmatario + catena in un keystore PKCS#12 ----------
        KeyStore ks = KeyStore.getInstance("PKCS12");
        ks.load(null, null);                                   // keystore vuoto
        Certificate[] catena = { userCert, interCert, rootCert };
        ks.setKeyEntry("firmatario", userKeys.getPrivate(), PASSWORD, catena);
        try (FileOutputStream out = new FileOutputStream("output/firmatario.p12")) {
            ks.store(out, PASSWORD);
        }
        System.out.println("Salvati: root_ca.crt, inter_ca.crt, firmatario.crt, firmatario.p12 in output/");
    }

    // Genera una coppia di chiavi RSA della lunghezza indicata
    static KeyPair nuoveChiavi(int bit) throws Exception {
        KeyPairGenerator kpg = KeyPairGenerator.getInstance("RSA");
        kpg.initialize(bit);
        return kpg.generateKeyPair();
    }

    // Campi comuni a tutti i certificati: Issuer, seriale, validità, Subject, chiave pubblica, SKI e AKI
    static X509v3CertificateBuilder builderBase(X500Name issuer, PublicKey issuerPub,
                                                X500Name subject, PublicKey subjectPub, int giorni) throws Exception {
        BigInteger seriale = new BigInteger(159, new SecureRandom());
        Instant adesso = Instant.now();
        X509v3CertificateBuilder b = new JcaX509v3CertificateBuilder(issuer, seriale,
                Date.from(adesso), Date.from(adesso.plus(Duration.ofDays(giorni))), subject, subjectPub);
        JcaX509ExtensionUtils ext = new JcaX509ExtensionUtils();
        b.addExtension(Extension.subjectKeyIdentifier, false, ext.createSubjectKeyIdentifier(subjectPub));
        b.addExtension(Extension.authorityKeyIdentifier, false, ext.createAuthorityKeyIdentifier(issuerPub));
        return b;
    }

    // Firma il certificato con la chiave privata dell'Issuer
    static X509Certificate firma(X509v3CertificateBuilder b, PrivateKey issuerKey) throws Exception {
        var signer = new JcaContentSignerBuilder("SHA256withRSA").build(issuerKey);
        return new JcaX509CertificateConverter().getCertificate(b.build(signer));
    }

    static void salvaPem(Object oggetto, String file) throws Exception {
        try (JcaPEMWriter pem = new JcaPEMWriter(new FileWriter(file))) {
            pem.writeObject(oggetto);
        }
    }

    static void stampa(String etichetta, X509Certificate c) {
        System.out.println(etichetta + " | Subject: " + c.getSubjectX500Principal().getName()
                + "\n           | Issuer : " + c.getIssuerX500Principal().getName());
    }
}
```

**Spiegazione del codice:**

| Istruzione | Significato |
|---|---|
| `static … nuoveChiavi(int bit)` | metodo di supporto: genera una coppia RSA. `static` perché si chiama direttamente da `main`, senza creare oggetti |
| `builderBase(issuer, issuerPub, subject, subjectPub, giorni)` | imposta i campi comuni. **Issuer** e **Subject** ora sono diversi (tranne che per la Root) |
| `createAuthorityKeyIdentifier(issuerPub)` | l'AKI è calcolato dalla chiave dell'**Issuer**: così chi valida trova il certificato del firmatario superiore nella catena |
| `firma(b, rootKeys.getPrivate())` | l'Intermedia è firmata con la chiave privata della **Root** |
| `firma(b, interKeys.getPrivate())` | il firmatario è firmato con la chiave privata dell'**Intermedia** |
| `new BasicConstraints(0)` | `CA:TRUE, pathlen:0`: l'Intermedia può emettere solo certificati end-entity, non altre CA |
| `new BasicConstraints(false)` | `CA:FALSE`: il firmatario non può emettere certificati |
| `KeyUsage.digitalSignature \| KeyUsage.nonRepudiation` | la chiave serve a firmare. `nonRepudiation` (chiamato anche *contentCommitment*) indica firme su documenti con valore di impegno, tipiche della firma digitale |
| `interCert.verify(rootKeys.getPublic())` | ogni certificato si verifica con la chiave pubblica di **chi l'ha firmato** |
| `KeyStore.getInstance("PKCS12")` + `load(null, null)` | crea un keystore vuoto in memoria |
| `setKeyEntry(alias, chiavePrivata, password, catena)` | inserisce la chiave privata con la sua **catena di certificati**, dal certificato dell'utente fino alla Root. `"firmatario"` è l'**alias**, il nome della voce |
| `ks.store(out, PASSWORD)` | scrive il file `.p12`, cifrato e protetto da un MAC con la password |

**Esecuzione e controllo con OpenSSL:**

```bash
mvn -q compile exec:java -Dexec.mainClass=hw2.certificati.Catena
cd output
openssl verify -CAfile root_ca.crt -untrusted inter_ca.crt firmatario.crt
openssl pkcs12 -in firmatario.p12 -passin pass:Homework2026 -nokeys -info
cd ..
```

```
Firme della catena verificate
Root       | Subject: CN=Root CA Homework JCA,O=Homework System Security,C=IT
           | Issuer : CN=Root CA Homework JCA,O=Homework System Security,C=IT
Intermedia | Subject: CN=Intermediate CA Homework JCA,O=Homework System Security,C=IT
           | Issuer : CN=Root CA Homework JCA,O=Homework System Security,C=IT
Firmatario | Subject: CN=Firmatario Homework JCA,O=Homework System Security,C=IT
           | Issuer : CN=Intermediate CA Homework JCA,O=Homework System Security,C=IT
Salvati: root_ca.crt, inter_ca.crt, firmatario.crt, firmatario.p12 in output/
```

```
firmatario.crt: OK
```

```
MAC: sha256, Iteration 10000
MAC length: 32, salt length: 20
PKCS7 Data
Shrouded Keybag: PBES2, PBKDF2, AES-256-CBC, Iteration 10000, PRF hmacWithSHA256
PKCS7 Encrypted data: PBES2, PBKDF2, AES-256-CBC, Iteration 10000, PRF hmacWithSHA256
Certificate bag
Bag Attributes
    friendlyName: firmatario
    localKeyID: 54 69 6D 65 20 31 37 39 34 39 33 37 32 37 30 37 34 34
subject=C=IT, O=Homework System Security, CN=Firmatario Homework JCA
issuer=C=IT, O=Homework System Security, CN=Intermediate CA Homework JCA
-----BEGIN CERTIFICATE-----
...
Certificate bag
Bag Attributes
    friendlyName: CN=Intermediate CA Homework JCA,O=Homework System Security,C=IT
subject=C=IT, O=Homework System Security, CN=Intermediate CA Homework JCA
issuer=C=IT, O=Homework System Security, CN=Root CA Homework JCA
-----BEGIN CERTIFICATE-----
...
Certificate bag
Bag Attributes
    friendlyName: CN=Root CA Homework JCA,O=Homework System Security,C=IT
subject=C=IT, O=Homework System Security, CN=Root CA Homework JCA
issuer=C=IT, O=Homework System Security, CN=Root CA Homework JCA
-----BEGIN CERTIFICATE-----
...
```

**Analisi:**

- **Catena:** ogni certificato ha come Issuer il Subject del livello superiore (Firmatario → Intermedia → Root), e la Root ha Issuer = Subject. Le tre chiamate a `verify` non hanno lanciato eccezioni: ogni firma è valida.
- **Verifica con OpenSSL:** `openssl verify` risponde `firmatario.crt: OK`, quindi OpenSSL ha costruito e validato la catena (firme, `CA:TRUE` sulle CA, `pathlen`, validità) partendo dalla Root come trust anchor. I certificati creati con BouncyCastle sono pienamente compatibili.
- **Contenuto del keystore:** `firmatario.p12` contiene la **chiave privata** (nella *Shrouded Keybag*, non mostrata per via di `-nokeys`) e **tre certificati**, nell'ordine della catena: firmatario, intermedia, root. Il certificato del firmatario ha `friendlyName: firmatario`, l'alias scelto nel codice, e un `localKeyID` che lo collega alla chiave privata: i byte `54 69 6D 65 20 31 37 39 …` sono il testo ASCII `Time 1794937270744`, cioè l'istante di creazione in millisecondi, il valore usato dal JDK.
- **Protezione:** il keystore creato dal JDK 21 usa algoritmi moderni: chiave privata e certificati cifrati con **AES-256-CBC**, con chiave derivata dalla password tramite **PBKDF2-HMAC-SHA256** (10.000 iterazioni, come nell'HW1 sez. 1.4), più un **MAC HMAC-SHA256** sull'intero file che ne garantisce l'integrità. I keystore PKCS#12 più vecchi usavano 3DES e RC2 a 40 bit.
- **Uso pratico:** un file `.p12` con chiave privata e catena è il formato in cui una CA consegna un certificato di firma a un utente, e quello che si importa nei browser e nei programmi di firma. Nella sezione 5 verrà caricato da Java con `KeyStore.load`.

### 3.3 Validazione della catena con CertPathValidator

**Obiettivo:** validare la catena **in Java**, con le sole API del JDK (senza BouncyCastle), come fa `openssl verify`. Inoltre verificare che la stessa catena **non** è valida se la trust anchor è un'altra Root CA, quella creata con OpenSSL nell'HW1.

**Richiami:** l'algoritmo di validazione **PKIX** (RFC 5280) parte dalla trust anchor e percorre la catena verso il certificato finale. Per ogni certificato controlla: firma valida con la chiave dell'Issuer, nome dell'Issuer uguale al Subject del certificato superiore, periodo di validità, `CA:TRUE` e `keyCertSign` per le CA, `pathlen`, estensioni critiche riconosciute e, se abilitato, lo stato di revoca (CRL/OCSP).

File: `src/main/java/hw2/certificati/VerificaCatena.java`

```java
package hw2.certificati;

import java.io.FileInputStream;
import java.security.cert.CertPath;
import java.security.cert.CertPathValidator;
import java.security.cert.CertPathValidatorException;
import java.security.cert.CertificateFactory;
import java.security.cert.PKIXCertPathValidatorResult;
import java.security.cert.PKIXParameters;
import java.security.cert.TrustAnchor;
import java.security.cert.X509Certificate;
import java.util.List;
import java.util.Set;

public class VerificaCatena {

    public static void main(String[] args) throws Exception {
        // 1. Lettura dei certificati PEM (equivale a: openssl x509 -in ...)
        X509Certificate root = leggi("output/root_ca.crt");
        X509Certificate inter = leggi("output/inter_ca.crt");
        X509Certificate firmatario = leggi("output/firmatario.crt");

        // 2. Il percorso da validare: dal certificato finale verso la Root (la Root è esclusa)
        CertificateFactory cf = CertificateFactory.getInstance("X.509");
        CertPath percorso = cf.generateCertPath(List.of(firmatario, inter));

        // 3. Validazione con la Root della catena come trust anchor
        //    (equivale a: openssl verify -CAfile root_ca.crt -untrusted inter_ca.crt firmatario.crt)
        System.out.println("Trust anchor: Root CA Homework JCA");
        valida(percorso, root);

        // 4. Validazione con una trust anchor diversa: la Root dell'HW1 (OpenSSL)
        X509Certificate rootHw1 = leggi("../HW1/3_certificati/root/root_ca.crt");
        System.out.println("\nTrust anchor: " + rootHw1.getSubjectX500Principal().getName());
        valida(percorso, rootHw1);
    }

    static X509Certificate leggi(String file) throws Exception {
        CertificateFactory cf = CertificateFactory.getInstance("X.509");
        try (FileInputStream in = new FileInputStream(file)) {
            return (X509Certificate) cf.generateCertificate(in);
        }
    }

    static void valida(CertPath percorso, X509Certificate trustAnchor) throws Exception {
        PKIXParameters parametri = new PKIXParameters(Set.of(new TrustAnchor(trustAnchor, null)));
        parametri.setRevocationEnabled(false);   // nessuna CRL/OCSP disponibile per questa PKI di prova

        CertPathValidator validatore = CertPathValidator.getInstance("PKIX");
        try {
            PKIXCertPathValidatorResult r = (PKIXCertPathValidatorResult) validatore.validate(percorso, parametri);
            System.out.println("Catena VALIDA (provider " + validatore.getProvider().getName() + ")");
            System.out.println("Ancorata a: " + r.getTrustAnchor().getTrustedCert().getSubjectX500Principal().getName());
        } catch (CertPathValidatorException e) {
            System.out.println("Catena NON valida: " + e.getMessage());
        }
    }
}
```

**Spiegazione del codice:**

| Istruzione | Significato |
|---|---|
| `CertificateFactory.getInstance("X.509")` | engine class del JDK che **legge** certificati, sia DER sia PEM |
| `cf.generateCertificate(in)` | legge un certificato da un file. Il risultato è un `Certificate` generico, convertito in `X509Certificate` con un *cast* |
| `cf.generateCertPath(List.of(firmatario, inter))` | il **percorso** da validare, dal certificato finale verso l'alto. La Root **non** fa parte del percorso: è la trust anchor |
| `new TrustAnchor(root, null)` | la Root di cui ci si fida (il `null` sono vincoli opzionali sui nomi) |
| `new PKIXParameters(Set.of(...))` | parametri della validazione: l'insieme delle trust anchor (in un sistema reale contiene tutte le Root del trust store) |
| `setRevocationEnabled(false)` | disattiva il controllo di revoca: questa PKI di prova non pubblica CRL né ha un server OCSP. Se restasse attivo, la validazione fallirebbe |
| `CertPathValidator.getInstance("PKIX")` | engine class che applica l'algoritmo PKIX |
| `validate(percorso, parametri)` | restituisce un risultato se la catena è valida, altrimenti lancia `CertPathValidatorException` con il motivo |
| `leggi(...)` / `valida(...)` | metodi di supporto, usati due volte |

**Esecuzione:**

```bash
mvn -q compile exec:java -Dexec.mainClass=hw2.certificati.VerificaCatena
```

```
Trust anchor: Root CA Homework JCA
Catena VALIDA (provider SUN)
Ancorata a: CN=Root CA Homework JCA,O=Homework System Security,C=IT

Trust anchor: CN=Root CA Homework,O=Homework System Security,C=IT
Catena NON valida: Path does not chain with any of the trust anchors
```

**Analisi:**

- **Prima prova:** la catena Firmatario → Intermedia si collega alla Root JCA ed è **valida**. La validazione è stata eseguita dal provider **SUN** del JDK: BouncyCastle serve solo a creare i certificati, mentre leggerli e validarli è compito delle API standard.
- **Seconda prova:** con la Root dell'HW1 come unica trust anchor la catena **non è valida**: `Path does not chain with any of the trust anchors`, cioè il percorso non arriva a nessuna delle Root fidate. Il certificato dell'Intermedia JCA ha come Issuer `Root CA Homework JCA` ed è firmato con la chiave privata di quella Root; la Root dell'HW1 ha un nome diverso (`Root CA Homework`) e, soprattutto, una **chiave diversa**, quindi la firma dell'Intermedia non si verifica con la sua chiave pubblica.
- **Il nome non basta:** anche se un attaccante creasse una Root con un nome **identico** a quello della Root JCA, la validazione fallirebbe comunque, perché il controllo decisivo è crittografico (la firma si verifica solo con la chiave pubblica giusta). Il nome e l'AKI servono solo a *trovare* il candidato Issuer.
- **Ruolo della trust anchor:** un certificato è valido solo **rispetto a un insieme di Root fidate**. La stessa catena è valida per chi si fida della Root JCA e non valida per chi si fida solo della Root dell'HW1. È il motivo per cui il contenuto del trust store (sistema operativo, browser, `cacerts` di Java) è così importante.

---

## 4. Estrazione dei campi di un certificato

**Obiettivo:** leggere un certificato X.509 da file ed estrarne i campi principali (nome, chiave pubblica, validità, key usage, …) con le API del JDK, come fa `openssl x509 -text`. Il programma viene applicato al certificato del firmatario (sezione 3.2) e al certificato del server creato con OpenSSL nell'HW1 (3.3), che contiene estensioni in più.

File: `src/main/java/hw2/certificati/EstraiCampi.java`

```java
package hw2.certificati;

import java.io.FileInputStream;
import java.security.MessageDigest;
import java.security.cert.CertificateExpiredException;
import java.security.cert.CertificateFactory;
import java.security.cert.CertificateNotYetValidException;
import java.security.cert.X509Certificate;
import java.security.interfaces.RSAPublicKey;
import java.util.ArrayList;
import java.util.HexFormat;
import java.util.List;

public class EstraiCampi {

    // Nomi dei 9 bit dell'estensione Key Usage, nell'ordine dell'RFC 5280
    static final String[] KEY_USAGE = { "digitalSignature", "nonRepudiation", "keyEncipherment",
            "dataEncipherment", "keyAgreement", "keyCertSign", "cRLSign", "encipherOnly", "decipherOnly" };

    public static void main(String[] args) throws Exception {
        // Il file da analizzare si può passare come argomento; altrimenti il certificato del firmatario
        String file = args.length > 0 ? args[0] : "output/firmatario.crt";

        X509Certificate c;
        try (FileInputStream in = new FileInputStream(file)) {
            c = (X509Certificate) CertificateFactory.getInstance("X.509").generateCertificate(in);
        }
        System.out.println("File               : " + file);

        // 1. Campi base
        System.out.println("Versione           : " + c.getVersion());
        System.out.println("Numero di serie    : " + c.getSerialNumber().toString(16));
        System.out.println("Algoritmo di firma : " + c.getSigAlgName());
        System.out.println("Issuer             : " + c.getIssuerX500Principal().getName());
        System.out.println("Subject            : " + c.getSubjectX500Principal().getName());

        // 2. Validità
        System.out.println("Valido dal         : " + c.getNotBefore());
        System.out.println("Valido fino al     : " + c.getNotAfter());
        try {
            c.checkValidity();
            System.out.println("Stato              : valido oggi");
        } catch (CertificateExpiredException | CertificateNotYetValidException e) {
            System.out.println("Stato              : NON valido oggi (" + e.getMessage() + ")");
        }

        // 3. Chiave pubblica
        System.out.println("Chiave pubblica    : " + c.getPublicKey().getAlgorithm());
        if (c.getPublicKey() instanceof RSAPublicKey rsa) {
            System.out.println("  modulo           : " + rsa.getModulus().bitLength() + " bit");
            System.out.println("  esponente        : " + rsa.getPublicExponent());
        }

        // 4. Estensioni v3
        int bc = c.getBasicConstraints();
        System.out.println("Basic Constraints  : " + (bc == -1 ? "CA:FALSE"
                : "CA:TRUE" + (bc == Integer.MAX_VALUE ? "" : ", pathlen:" + bc)));

        boolean[] ku = c.getKeyUsage();
        List<String> usi = new ArrayList<>();
        if (ku != null) {
            for (int i = 0; i < ku.length && i < KEY_USAGE.length; i++) {
                if (ku[i]) usi.add(KEY_USAGE[i]);
            }
        }
        System.out.println("Key Usage          : " + (ku == null ? "(assente)" : usi));
        System.out.println("Extended Key Usage : " + (c.getExtendedKeyUsage() == null ? "(assente)" : c.getExtendedKeyUsage()));
        System.out.println("Subject Alt. Names : " + (c.getSubjectAlternativeNames() == null ? "(assente)" : c.getSubjectAlternativeNames()));
        System.out.println("Estensioni critiche: " + c.getCriticalExtensionOIDs());

        // 5. Impronta (fingerprint) SHA-256 del certificato (equivale a: openssl x509 -fingerprint -sha256)
        byte[] impronta = MessageDigest.getInstance("SHA-256").digest(c.getEncoded());
        System.out.println("Impronta SHA-256   : " + HexFormat.ofDelimiter(":").withUpperCase().formatHex(impronta));
    }
}
```

**Metodi di `X509Certificate` usati:**

| Metodo | Campo del certificato | Restituisce |
|---|---|---|
| `getVersion()` | Version | `3` (il valore codificato è 2) |
| `getSerialNumber()` | Serial Number | `BigInteger`, stampato in esadecimale |
| `getSigAlgName()` | Signature Algorithm | es. `SHA256withRSA` |
| `getIssuerX500Principal()` / `getSubjectX500Principal()` | Issuer / Subject | nome X.500 |
| `getNotBefore()` / `getNotAfter()` | Validity | `Date` |
| `checkValidity()` | — | nessun valore; lancia un'eccezione se il certificato è scaduto o non ancora valido |
| `getPublicKey()` | Subject Public Key Info | `PublicKey`. Con `instanceof RSAPublicKey rsa` si controlla il tipo e si ottiene subito la variabile `rsa` (*pattern matching*, Java 16+) |
| `getBasicConstraints()` | Basic Constraints | `-1` se `CA:FALSE`; altrimenti il `pathlen` (`Integer.MAX_VALUE` se non c'è limite) |
| `getKeyUsage()` | Key Usage | array di 9 `boolean`, uno per bit, nell'ordine dell'RFC 5280; `null` se l'estensione manca |
| `getExtendedKeyUsage()` | Extended Key Usage | lista di **OID** (es. `1.3.6.1.5.5.7.3.1` = `serverAuth`) |
| `getSubjectAlternativeNames()` | Subject Alternative Name | lista di coppie `[tipo, valore]`: `2` = DNS, `7` = indirizzo IP, `1` = email |
| `getCriticalExtensionOIDs()` | estensioni marcate critiche | insieme di OID (`2.5.29.15` = Key Usage, `2.5.29.19` = Basic Constraints) |
| `getEncoded()` | tutto il certificato | i byte DER, usati qui per calcolare l'impronta SHA-256 con `MessageDigest` |

Altre istruzioni:

| Istruzione | Significato |
|---|---|
| `args.length > 0 ? args[0] : "output/firmatario.crt"` | operatore ternario: se è stato passato un argomento lo usa come nome del file, altrimenti usa il firmatario |
| `catch (A \| B e)` | *multi-catch*: un solo blocco per due tipi di eccezione |
| `HexFormat.ofDelimiter(":").withUpperCase()` | esadecimale maiuscolo con `:` tra i byte, lo stesso formato di OpenSSL |

**Esecuzione** sul certificato del firmatario e sul certificato del server dell'HW1:

```bash
mvn -q compile exec:java -Dexec.mainClass=hw2.certificati.EstraiCampi
mvn -q compile exec:java -Dexec.mainClass=hw2.certificati.EstraiCampi -Dexec.args="../HW1/3_certificati/server/server.crt"
openssl x509 -in ../HW1/3_certificati/server/server.crt -noout -fingerprint -sha256
```

`-Dexec.args` passa gli argomenti al metodo `main` (finiscono in `args`).

```
File               : output/firmatario.crt
Versione           : 3
Numero di serie    : 18ea96c429b7297fe95f3fb44a99b9e9a46245a4
Algoritmo di firma : SHA256withRSA
Issuer             : CN=Intermediate CA Homework JCA,O=Homework System Security,C=IT
Subject            : CN=Firmatario Homework JCA,O=Homework System Security,C=IT
Valido dal         : Tue Nov 17 18:41:10 CET 2026
Valido fino al     : Wed Nov 17 18:41:10 CET 2027
Stato              : valido oggi
Chiave pubblica    : RSA
  modulo           : 2048 bit
  esponente        : 65537
Basic Constraints  : CA:FALSE
Key Usage          : [digitalSignature, nonRepudiation]
Extended Key Usage : (assente)
Subject Alt. Names : (assente)
Estensioni critiche: [2.5.29.15, 2.5.29.19]
Impronta SHA-256   : F0:FF:A3:21:73:DE:4C:42:EF:89:CF:9C:F3:45:F8:D4:31:30:F8:50:06:42:28:D5:46:B0:91:A2:ED:68:17:D7
```

```
File               : ../HW1/3_certificati/server/server.crt
Versione           : 3
Numero di serie    : 23502f8bf1d04bdfd05ee774e9c60aba9d0f91b7
Algoritmo di firma : SHA256withRSA
Issuer             : CN=Intermediate CA Homework,O=Homework System Security,C=IT
Subject            : CN=localhost,O=Homework System Security,C=IT
Valido dal         : Fri Nov 06 13:35:07 CET 2026
Valido fino al     : Sat Nov 06 13:35:07 CET 2027
Stato              : valido oggi
Chiave pubblica    : RSA
  modulo           : 2048 bit
  esponente        : 65537
Basic Constraints  : CA:FALSE
Key Usage          : [digitalSignature, keyEncipherment]
Extended Key Usage : [1.3.6.1.5.5.7.3.1]
Subject Alt. Names : [[2, localhost], [7, 127.0.0.1]]
Estensioni critiche: [2.5.29.15, 2.5.29.19]
Impronta SHA-256   : 19:E8:BE:84:CA:41:BB:4F:43:97:49:BB:F2:F0:FD:91:39:96:88:38:4A:01:BF:F6:AB:80:A9:ED:B1:98:67:AE
```

```
sha256 Fingerprint=19:E8:BE:84:CA:41:BB:4F:43:97:49:BB:F2:F0:FD:91:39:96:88:38:4A:01:BF:F6:AB:80:A9:ED:B1:98:67:AE
```

**Analisi:**

- **Un solo programma per certificati di origine diversa:** `CertificateFactory` legge allo stesso modo il certificato creato con BouncyCastle e quello creato con OpenSSL, perché il formato è lo stesso standard.
- **Key Usage** (uso *crittografico* della chiave):
  - firmatario: `digitalSignature, nonRepudiation`, cioè la chiave serve solo a **firmare**, anche documenti con valore di impegno;
  - server: `digitalSignature, keyEncipherment`, cioè la chiave serve a firmare (es. lo scambio ECDHE in TLS) e a **cifrare chiavi** (il *key transport* RSA di TLS 1.2).
- **Extended Key Usage** (uso *applicativo*): il server ha `1.3.6.1.5.5.7.3.1` = **`serverAuth`**, cioè il certificato può autenticare un server TLS; un browser rifiuta un certificato server senza questo valore. Il firmatario non ha EKU: se l'estensione manca, non ci sono restrizioni applicative. Il JDK restituisce gli **OID** numerici e non i nomi, che il programma deve tradurre (OpenSSL invece lo fa da solo).
- **Subject Alternative Name:** solo il server lo ha: `[2, localhost]` (tipo 2 = nome DNS) e `[7, 127.0.0.1]` (tipo 7 = indirizzo IP). I browser oggi controllano il nome del sito **solo** nel SAN e ignorano il CN.
- **Estensioni critiche:** in entrambi Key Usage (`2.5.29.15`) e Basic Constraints (`2.5.29.19`), come impostato in fase di emissione. Entrambi sono `CA:FALSE` (`getBasicConstraints()` = -1): certificati *end-entity*.
- **Impronta SHA-256:** il valore calcolato in Java per `server.crt` coincide byte per byte con il `sha256 Fingerprint` di OpenSSL. L'impronta non è un campo del certificato, ma l'hash della sua codifica DER: un identificativo calcolato, usato per confrontare un certificato con un valore di riferimento (es. *certificate pinning*, verifica dell'impronta di una Root).

---

## 5. Firma di documenti: CAdES, PAdES

### Richiami: firme "avanzate" e formati ETSI

Nella sezione 2.2 la firma era un semplice array di 256 byte, separato dal documento e senza informazioni su **chi** ha firmato, **quando** e con **quale certificato**. Nella pratica serve un **formato** che metta insieme tutto questo.

Il Regolamento europeo **eIDAS** (UE 910/2014) definisce la firma elettronica avanzata e qualificata; i formati tecnici sono standardizzati dall'**ETSI**:

| Formato | Basato su | Dove sta la firma | Uso tipico |
|---|---|---|---|
| **CAdES** (CMS Advanced Electronic Signatures) | CMS / PKCS#7 (RFC 5652) | busta binaria che contiene documento e firma (*attached*, file `.p7m`) o solo la firma (*detached*) | qualunque tipo di file; in Italia è il classico file **`.p7m`** della firma digitale |
| **PAdES** (PDF Advanced Electronic Signatures) | CMS dentro il PDF | **all'interno** del file PDF | documenti PDF, verificabili con Adobe Reader |
| **XAdES** (XML Advanced Electronic Signatures) | XML Signature | dentro o accanto a un documento XML | fatture elettroniche, documenti XML |

Tutti prevedono più **livelli**: **B** (*Basic*: firma + certificato del firmatario), **T** (+ marca temporale di una TSA), **LT** (+ informazioni di revoca), **LTA** (+ marche temporali periodiche per l'archiviazione a lungo termine). Qui si realizza il livello **B**.

**Struttura di una busta CMS `SignedData`:**

```
SignedData
├── encapContentInfo        il documento (assente nella firma detached)
├── certificates            certificati del firmatario e della catena
└── signerInfos             una voce per ogni firmatario
     ├── sid                quale certificato ha firmato (issuer + seriale)
     ├── signedAttrs        attributi FIRMATI: contentType, messageDigest (hash del documento),
     │                      signingTime, signingCertificateV2 (hash del certificato)
     ├── signatureAlgorithm sha256WithRSAEncryption
     └── signature          firma RSA calcolata sugli attributi firmati
```

La firma RSA non è calcolata direttamente sul documento, ma sugli **attributi firmati**, che contengono l'hash del documento (`messageDigest`). Così la firma protegge anche l'ora e l'identificativo del certificato.

**Differenza tra CMS semplice e CAdES:** CAdES-B richiede in più l'attributo firmato **`signing-certificate-v2`**, che contiene l'hash del certificato del firmatario. Senza, un attaccante potrebbe sostituire il certificato nella busta con un altro che ha la stessa chiave pubblica (*attacco di sostituzione del certificato*).

### 5.1 Firma CAdES (file `.p7m`)

**Obiettivo:** firmare un file di testo in formato **CAdES-B attached** con la chiave del firmatario, caricata dal keystore della sezione 3.2, e verificare la busta con OpenSSL.

**Documento da firmare:**

```bash
echo "Contratto di prova: il sottoscritto si impegna a consegnare l'HW2 entro la scadenza." > dati/documento.txt
```

File: `src/main/java/hw2/firme/FirmaCAdES.java`

```java
package hw2.firme;

import java.io.FileInputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.security.KeyStore;
import java.security.MessageDigest;
import java.security.PrivateKey;
import java.security.cert.Certificate;
import java.security.cert.X509Certificate;
import java.util.Arrays;
import org.bouncycastle.asn1.ASN1EncodableVector;
import org.bouncycastle.asn1.DERSet;
import org.bouncycastle.asn1.cms.Attribute;
import org.bouncycastle.asn1.cms.AttributeTable;
import org.bouncycastle.asn1.ess.ESSCertIDv2;
import org.bouncycastle.asn1.ess.SigningCertificateV2;
import org.bouncycastle.asn1.pkcs.PKCSObjectIdentifiers;
import org.bouncycastle.cert.jcajce.JcaCertStore;
import org.bouncycastle.cms.CMSProcessableByteArray;
import org.bouncycastle.cms.CMSSignedData;
import org.bouncycastle.cms.CMSSignedDataGenerator;
import org.bouncycastle.cms.DefaultSignedAttributeTableGenerator;
import org.bouncycastle.cms.jcajce.JcaSignerInfoGeneratorBuilder;
import org.bouncycastle.operator.ContentSigner;
import org.bouncycastle.operator.jcajce.JcaContentSignerBuilder;
import org.bouncycastle.operator.jcajce.JcaDigestCalculatorProviderBuilder;

public class FirmaCAdES {

    static final char[] PASSWORD = "Homework2026".toCharArray();

    public static void main(String[] args) throws Exception {
        // 1. Chiave privata e catena del firmatario dal keystore PKCS#12 (sezione 3.2)
        KeyStore ks = KeyStore.getInstance("PKCS12");
        try (FileInputStream in = new FileInputStream("output/firmatario.p12")) {
            ks.load(in, PASSWORD);
        }
        PrivateKey chiave = (PrivateKey) ks.getKey("firmatario", PASSWORD);
        Certificate[] catena = ks.getCertificateChain("firmatario");
        X509Certificate cert = (X509Certificate) catena[0];
        System.out.println("Firmatario : " + cert.getSubjectX500Principal().getName());

        // 2. Documento da firmare
        byte[] documento = Files.readAllBytes(Path.of("dati/documento.txt"));
        System.out.println("Documento  : dati/documento.txt, " + documento.length + " byte");

        // 3. Attributo firmato signing-certificate-v2: hash del certificato del firmatario (richiesto da CAdES)
        byte[] hashCert = MessageDigest.getInstance("SHA-256").digest(cert.getEncoded());
        SigningCertificateV2 sigCert = new SigningCertificateV2(new ESSCertIDv2[] { new ESSCertIDv2(hashCert) });
        ASN1EncodableVector attributi = new ASN1EncodableVector();
        attributi.add(new Attribute(PKCSObjectIdentifiers.id_aa_signingCertificateV2, new DERSet(sigCert)));

        // 4. Generatore della busta CMS: chi firma, con quale algoritmo, con quali attributi
        ContentSigner signer = new JcaContentSignerBuilder("SHA256withRSA").build(chiave);
        CMSSignedDataGenerator gen = new CMSSignedDataGenerator();
        gen.addSignerInfoGenerator(new JcaSignerInfoGeneratorBuilder(new JcaDigestCalculatorProviderBuilder().build())
                .setSignedAttributeGenerator(new DefaultSignedAttributeTableGenerator(new AttributeTable(attributi)))
                .build(signer, cert));
        gen.addCertificates(new JcaCertStore(Arrays.asList(catena)));   // certificati inclusi nella busta

        // 5. Firma "attached": il documento viene incluso nella busta (file .p7m)
        CMSSignedData firmato = gen.generate(new CMSProcessableByteArray(documento), true);
        Files.write(Path.of("output/documento.txt.p7m"), firmato.getEncoded());
        System.out.println("Firma CAdES: output/documento.txt.p7m, " + firmato.getEncoded().length + " byte");
    }
}
```

**Spiegazione del codice:**

| Istruzione | Significato |
|---|---|
| `KeyStore.getInstance("PKCS12")` + `ks.load(in, PASSWORD)` | apre il keystore creato nella 3.2 (equivale a `openssl pkcs12 -in`) |
| `ks.getKey("firmatario", PASSWORD)` | estrae la chiave privata con il suo alias. Il *cast* `(PrivateKey)` serve perché `getKey` restituisce una `Key` generica |
| `ks.getCertificateChain("firmatario")` | la catena salvata con la chiave: `[firmatario, intermedia, root]` |
| `ESSCertIDv2(hashCert)` / `SigningCertificateV2` | l'attributo `signing-certificate-v2` di CAdES: hash SHA-256 del certificato del firmatario |
| `Attribute(PKCSObjectIdentifiers.id_aa_signingCertificateV2, …)` | l'attributo con il suo OID (`1.2.840.113549.1.9.16.2.47`) |
| `CMSSignedDataGenerator` | generatore della busta CMS `SignedData` |
| `JcaSignerInfoGeneratorBuilder(...).build(signer, cert)` | descrive il firmatario: chiave (dentro `signer`), certificato e algoritmo di hash del documento |
| `DefaultSignedAttributeTableGenerator(...)` | aggiunge agli attributi firmati quelli standard (`contentType`, `messageDigest`, `signingTime`) più quelli passati, cioè `signingCertificateV2` |
| `gen.addCertificates(new JcaCertStore(...))` | inserisce nella busta la catena di certificati, così chi verifica non deve procurarsela |
| `gen.generate(new CMSProcessableByteArray(documento), true)` | crea la firma. `true` = *encapsulate*: il documento viene **incluso** nella busta (firma *attached*) |
| `firmato.getEncoded()` | la busta in codifica DER, salvata su file |

**Esecuzione e verifica con OpenSSL:**

```bash
mvn -q compile exec:java -Dexec.mainClass=hw2.firme.FirmaCAdES
cd output
openssl cms -verify -in documento.txt.p7m -inform DER -CAfile root_ca.crt -out documento_estratto.txt
cat documento_estratto.txt
openssl cms -cmsout -print -in documento.txt.p7m -inform DER | grep -E "object:|UTCTIME"
cd ..
```

| Opzione | Significato |
|---|---|
| `cms -verify` | verifica una busta CMS: firma, hash del documento e catena dei certificati fino alla trust anchor |
| `-inform DER` | la busta è in formato binario DER (non PEM) |
| `-CAfile root_ca.crt` | la Root fidata. I certificati intermedi sono già nella busta |
| `-out` | salva il documento estratto dalla busta |
| `cms -cmsout -print` | stampa la struttura ASN.1 della busta; `grep` tiene solo gli OID e l'ora |

```
Firmatario : CN=Firmatario Homework JCA,O=Homework System Security,C=IT
Documento  : dati/documento.txt, 85 byte
Firma CAdES: output/documento.txt.p7m, 4181 byte
```

```
CMS Verification successful
```

```
Contratto di prova: il sottoscritto si impegna a consegnare l'HW2 entro la scadenza.
```

```
              object: X509v3 Subject Key Identifier (2.5.29.14)
              object: X509v3 Authority Key Identifier (2.5.29.35)
              object: X509v3 Basic Constraints (2.5.29.19)
              object: X509v3 Key Usage (2.5.29.15)
              ... (ripetuto per i 3 certificati)
            object: contentType (1.2.840.113549.1.9.3)
            object: signingTime (1.2.840.113549.1.9.5)
              UTCTIME:Nov 17 18:28:31 2026 GMT
            object: id-aa-CMSAlgorithmProtection (1.2.840.113549.1.9.52)
            object: messageDigest (1.2.840.113549.1.9.4)
            object: id-smime-aa-signingCertificateV2 (1.2.840.113549.1.9.16.2.47)
```

**Analisi:**

- **Dimensione:** il documento è di 85 byte, la busta di **4181 byte**. Quasi tutto lo spazio è occupato dai **tre certificati** della catena (circa 1–1,2 KB ciascuno); il resto sono il documento, gli attributi firmati e la firma RSA da 256 byte.
- **Verifica con OpenSSL:** `CMS Verification successful`. OpenSSL ha ricalcolato l'hash del documento e lo ha confrontato con `messageDigest`, ha verificato la firma RSA sugli attributi firmati e ha validato la catena firmatario → intermedia (presi dalla busta) → Root (`-CAfile`). La busta prodotta da BouncyCastle è conforme allo standard CMS.
- **Firma attached:** con `-out` OpenSSL ha estratto il documento originale dalla busta. Il `.p7m` contiene quindi tutto il necessario: documento, firma e certificati.
- **Struttura:** gli `object:` più indentati sono le estensioni dei **3 certificati** inclusi (SKI, AKI, Basic Constraints, Key Usage, ripetute tre volte). Seguono i **5 attributi firmati**:

| Attributo | OID | Contenuto |
|---|---|---|
| `contentType` | 1.2.840.113549.1.9.3 | tipo del contenuto firmato (`data`) |
| `signingTime` | 1.2.840.113549.1.9.5 | ora della firma: 18:28:31 GMT = 19:28:31 ora italiana. È **dichiarata dal firmatario** (orologio del suo PC), non garantita da terzi: per una data certa serve una marca temporale (livello CAdES-T) |
| `CMSAlgorithmProtection` | 1.2.840.113549.1.9.52 | ripete gli algoritmi di hash e di firma dentro la parte firmata, per impedire che vengano sostituiti (RFC 6211). Aggiunto automaticamente da BouncyCastle |
| `messageDigest` | 1.2.840.113549.1.9.4 | hash SHA-256 del documento: è il legame tra la firma e il documento |
| `signingCertificateV2` | 1.2.840.113549.1.9.16.2.47 | hash del certificato del firmatario: è l'attributo che rende la busta **CAdES** e non un semplice CMS |

### 5.2 Verifica della firma CAdES in Java

**Obiettivo:** verificare la busta `.p7m` in Java, eseguendo gli stessi controlli di `openssl cms -verify` più quello specifico di CAdES:

1. estrarre il documento dalla busta;
2. trovare nella busta il certificato del firmatario;
3. leggere gli attributi firmati (ora della firma);
4. verificare la firma: hash del documento e firma RSA sugli attributi;
5. controllare che `signing-certificate-v2` corrisponda al certificato usato;
6. validare la catena del firmatario fino alla Root fidata (come nella 3.3).

File: `src/main/java/hw2/firme/VerificaCAdES.java`

```java
package hw2.firme;

import java.io.FileInputStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.security.MessageDigest;
import java.security.cert.CertPathValidator;
import java.security.cert.CertificateFactory;
import java.security.cert.PKIXParameters;
import java.security.cert.TrustAnchor;
import java.security.cert.X509Certificate;
import java.util.Arrays;
import java.util.Date;
import java.util.List;
import java.util.Set;
import org.bouncycastle.asn1.cms.Attribute;
import org.bouncycastle.asn1.cms.AttributeTable;
import org.bouncycastle.asn1.cms.Time;
import org.bouncycastle.asn1.ess.SigningCertificateV2;
import org.bouncycastle.asn1.pkcs.PKCSObjectIdentifiers;
import org.bouncycastle.cert.X509CertificateHolder;
import org.bouncycastle.cert.jcajce.JcaX509CertificateConverter;
import org.bouncycastle.cms.CMSSignedData;
import org.bouncycastle.cms.SignerInformation;
import org.bouncycastle.cms.jcajce.JcaSimpleSignerInfoVerifierBuilder;

public class VerificaCAdES {

    public static void main(String[] args) throws Exception {
        // 1. Lettura della busta CMS dal file .p7m
        CMSSignedData busta = new CMSSignedData(Files.readAllBytes(Path.of("output/documento.txt.p7m")));

        // 2. Il documento contenuto nella busta (firma attached)
        byte[] documento = (byte[]) busta.getSignedContent().getContent();
        System.out.println("Documento contenuto: " + new String(documento, StandardCharsets.UTF_8).trim());
        System.out.println("Certificati nella busta: " + busta.getCertificates().getMatches(null).size());

        // 3. Per ogni firmatario (qui uno solo)
        for (SignerInformation firmatario : busta.getSignerInfos().getSigners()) {
            // 3a. Il certificato che ha firmato, cercato nella busta tramite issuer + seriale (sid)
            X509CertificateHolder holder = (X509CertificateHolder)
                    busta.getCertificates().getMatches(firmatario.getSID()).iterator().next();
            X509Certificate cert = new JcaX509CertificateConverter().getCertificate(holder);
            System.out.println("\nFirmatario: " + cert.getSubjectX500Principal().getName());

            // 3b. Attributi firmati: ora della firma
            AttributeTable attr = firmatario.getSignedAttributes();
            Attribute ora = attr.get(PKCSObjectIdentifiers.pkcs_9_at_signingTime);
            Date quando = Time.getInstance(ora.getAttrValues().getObjectAt(0)).getDate();
            System.out.println("Ora della firma (dichiarata): " + quando);

            // 3c. Firma crittografica: hash del documento (messageDigest) + firma RSA sugli attributi
            boolean firmaOk = firmatario.verify(new JcaSimpleSignerInfoVerifierBuilder().build(cert));
            System.out.println("Firma valida: " + firmaOk);

            // 3d. CAdES: signing-certificate-v2 deve contenere l'hash del certificato usato
            Attribute sc = attr.get(PKCSObjectIdentifiers.id_aa_signingCertificateV2);
            byte[] hashAtteso = SigningCertificateV2.getInstance(sc.getAttrValues().getObjectAt(0))
                    .getCerts()[0].getCertHash();
            byte[] hashReale = MessageDigest.getInstance("SHA-256").digest(cert.getEncoded());
            System.out.println("signing-certificate-v2 corrisponde al certificato: " + Arrays.equals(hashAtteso, hashReale));

            // 3e. Validazione della catena del firmatario fino alla Root fidata (come nella 3.3)
            X509Certificate root;
            try (FileInputStream in = new FileInputStream("output/root_ca.crt")) {
                root = (X509Certificate) CertificateFactory.getInstance("X.509").generateCertificate(in);
            }
            X509Certificate inter = null;
            for (Object o : busta.getCertificates().getMatches(null)) {
                X509Certificate c = new JcaX509CertificateConverter().getCertificate((X509CertificateHolder) o);
                if (c.getSubjectX500Principal().equals(cert.getIssuerX500Principal())) inter = c;
            }
            PKIXParameters param = new PKIXParameters(Set.of(new TrustAnchor(root, null)));
            param.setRevocationEnabled(false);
            CertPathValidator.getInstance("PKIX").validate(
                    CertificateFactory.getInstance("X.509").generateCertPath(List.of(cert, inter)), param);
            System.out.println("Catena del firmatario valida fino a: " + root.getSubjectX500Principal().getName());
        }
    }
}
```

**Spiegazione del codice:**

| Istruzione | Significato |
|---|---|
| `new CMSSignedData(bytes)` | decodifica la busta CMS letta dal file |
| `busta.getSignedContent().getContent()` | il documento incluso nella busta (presente perché la firma è *attached*) |
| `busta.getCertificates()` | i certificati inclusi nella busta. `getMatches(null)` li restituisce tutti |
| `busta.getSignerInfos().getSigners()` | le informazioni di ogni firmatario: una busta può contenere più firme sullo stesso documento |
| `firmatario.getSID()` | identificativo del certificato che ha firmato (issuer + numero di serie), usato per cercarlo tra i certificati della busta |
| `JcaX509CertificateConverter().getCertificate(holder)` | converte il certificato dal formato BC (`X509CertificateHolder`) a `X509Certificate` di JCA |
| `getSignedAttributes()` / `attr.get(OID)` | legge un attributo firmato tramite il suo OID |
| `Time.getInstance(...).getDate()` | decodifica l'ora (UTCTime) in un oggetto `Date` |
| `firmatario.verify(new JcaSimpleSignerInfoVerifierBuilder().build(cert))` | la verifica crittografica: ricalcola l'hash del documento e lo confronta con `messageDigest`, poi verifica la firma RSA sugli attributi firmati con la chiave pubblica del certificato. Se il documento è stato modificato lancia `CMSSignerDigestMismatchException` |
| `SigningCertificateV2.getInstance(...).getCerts()[0].getCertHash()` | l'hash del certificato scritto nell'attributo al momento della firma |
| `Arrays.equals(hashAtteso, hashReale)` | il certificato presente nella busta deve essere proprio quello indicato dal firmatario |
| ciclo `for` sui certificati della busta | cerca l'Intermedia: il certificato il cui Subject è l'Issuer del firmatario |
| `CertPathValidator ... validate(...)` | stessa validazione PKIX della 3.3. In caso di catena non valida lancia un'eccezione e il programma si interrompe |

**Perché il controllo della catena è indispensabile:** `firmatario.verify` dimostra solo che la firma è stata fatta con la chiave del certificato **contenuto nella busta**. Ma la busta può essere costruita da chiunque: un attaccante potrebbe firmare con un proprio certificato autofirmato con il nome `CN=Firmatario Homework JCA`. Solo la validazione della catena fino a una Root **fidata** dimostra che quel certificato è stato davvero emesso dalla CA.

**Esecuzione:**

```bash
mvn -q compile exec:java -Dexec.mainClass=hw2.firme.VerificaCAdES
```

```
Documento contenuto: Contratto di prova: il sottoscritto si impegna a consegnare l'HW2 entro la scadenza.
Certificati nella busta: 3

Firmatario: CN=Firmatario Homework JCA,O=Homework System Security,C=IT
Ora della firma (dichiarata): Tue Nov 17 19:28:31 CET 2026
Firma valida: true
signing-certificate-v2 corrisponde al certificato: true
Catena del firmatario valida fino a: CN=Root CA Homework JCA,O=Homework System Security,C=IT
```

> Al primo tentativo Maven aveva risposto solo `An exception occurred while executing the Java class`: il file `VerificaCAdES.java` non era stato salvato su disco, quindi la classe non esisteva (`ClassNotFoundException`). Aggiungendo l'opzione `-e` al comando `mvn`, Maven stampa lo *stack trace* con l'eccezione Java vera e propria.

**Analisi:**

- Il programma ha eseguito in Java tutti i controlli di `openssl cms -verify` e in più quello specifico di CAdES:

| Controllo | Esito |
|---|---|
| documento estratto dalla busta (firma *attached*) | il testo del contratto |
| certificati presenti nella busta | 3 (firmatario, intermedia, root) |
| certificato del firmatario individuato tramite il `sid` | `CN=Firmatario Homework JCA` |
| ora dichiarata (`signingTime`) | 19:28:31 CET, la stessa mostrata da OpenSSL (18:28:31 GMT) |
| hash del documento = `messageDigest` e firma RSA sugli attributi firmati | `true` |
| `signing-certificate-v2` = hash del certificato usato | `true` |
| catena del firmatario fino alla Root fidata | valida |

- La firma è quindi **integra** (documento non modificato), **autentica** (prodotta con la chiave del certificato `Firmatario Homework JCA`) e **attendibile**, perché il certificato risale alla Root CA scelta come trust anchor.
- Restano fuori, come previsto dal livello CAdES-B: la **revoca** del certificato (nessuna CRL/OCSP) e la **data certa** (l'ora è dichiarata dal firmatario, non attestata da una marca temporale).

### 5.3 Firma PAdES (firma dentro il PDF)

**Obiettivo:** firmare un documento PDF in formato **PAdES-B**: la firma è contenuta **nel PDF stesso**, che resta un PDF normale, apribile con qualsiasi lettore, e Adobe Reader mostra il pannello delle firme.

**Richiami: come si firma un PDF.** Un PDF firmato contiene un **dizionario di firma** con:
- `/Filter` e `/SubFilter`: il formato della firma. Per PAdES è **`ETSI.CAdES.detached`**: una busta CAdES *detached* (senza documento dentro);
- `/Contents`: la busta CMS, scritta in esadecimale in uno spazio riservato in anticipo e riempito di zeri;
- `/ByteRange`: le due parti del file coperte dalla firma, cioè **tutto il file tranne `/Contents`** (la firma non può firmare se stessa);
- `/M`, `/Name`, `/Reason`, `/Location`: data, nome, motivo e luogo, mostrati dal lettore PDF.

```
PDF firmato:  [ inizio del file ... /Contents < busta CMS + 0000... > ... fine del file ]
               \______ ByteRange parte 1 ______/                       \__ parte 2 __/
```

La firma viene aggiunta con un **salvataggio incrementale**: il PDF originale resta intatto e la firma viene accodata in fondo al file. Così un PDF può ricevere più firme successive senza invalidare le precedenti.

**Differenze rispetto alla busta CAdES della 5.1:**

| | CAdES (5.1) | PAdES (5.3) |
|---|---|---|
| Dove sta la firma | file `.p7m` separato che contiene il documento | dentro il PDF |
| Busta CMS | *attached* (documento incluso) | *detached*: il contenuto sono i byte del PDF indicati da `/ByteRange` |
| Ora della firma | attributo `signingTime` nella busta | voce `/M` del dizionario PDF; PAdES vieta `signingTime` nella busta |
| `signing-certificate-v2` | sì | sì |

**Libreria:** per leggere e scrivere i PDF si usa **Apache PDFBox** 3.0.8, che si occupa della struttura del file (dizionario, `/ByteRange`, salvataggio incrementale); la busta CMS viene creata con BouncyCastle, come nella 5.1. Dipendenza aggiunta al `pom.xml`, dentro `<dependencies>`:

```xml
    <dependency>
      <groupId>org.apache.pdfbox</groupId>
      <artifactId>pdfbox</artifactId>
      <version>3.0.8</version>
    </dependency>
```

Il programma crea anche il PDF di prova (`dati/documento.pdf`), con lo stesso testo del contratto della 5.1.

File: `src/main/java/hw2/firme/FirmaPAdES.java`

```java
package hw2.firme;

import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.security.KeyStore;
import java.security.MessageDigest;
import java.security.PrivateKey;
import java.security.cert.Certificate;
import java.security.cert.X509Certificate;
import java.util.Arrays;
import java.util.Calendar;
import java.util.Hashtable;
import java.util.Map;
import org.apache.pdfbox.Loader;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.pdmodel.PDPage;
import org.apache.pdfbox.pdmodel.PDPageContentStream;
import org.apache.pdfbox.pdmodel.font.PDType1Font;
import org.apache.pdfbox.pdmodel.font.Standard14Fonts;
import org.apache.pdfbox.pdmodel.interactive.digitalsignature.PDSignature;
import org.bouncycastle.asn1.ASN1EncodableVector;
import org.bouncycastle.asn1.DERSet;
import org.bouncycastle.asn1.cms.Attribute;
import org.bouncycastle.asn1.cms.AttributeTable;
import org.bouncycastle.asn1.cms.CMSAttributes;
import org.bouncycastle.asn1.ess.ESSCertIDv2;
import org.bouncycastle.asn1.ess.SigningCertificateV2;
import org.bouncycastle.asn1.pkcs.PKCSObjectIdentifiers;
import org.bouncycastle.cert.jcajce.JcaCertStore;
import org.bouncycastle.cms.CMSProcessableByteArray;
import org.bouncycastle.cms.CMSSignedDataGenerator;
import org.bouncycastle.cms.DefaultSignedAttributeTableGenerator;
import org.bouncycastle.cms.jcajce.JcaSignerInfoGeneratorBuilder;
import org.bouncycastle.operator.jcajce.JcaContentSignerBuilder;
import org.bouncycastle.operator.jcajce.JcaDigestCalculatorProviderBuilder;

public class FirmaPAdES {

    static final char[] PASSWORD = "Homework2026".toCharArray();

    public static void main(String[] args) throws Exception {
        // 1. Creazione di un PDF di prova con una riga di testo
        try (PDDocument doc = new PDDocument()) {
            PDPage pagina = new PDPage();
            doc.addPage(pagina);
            try (PDPageContentStream testo = new PDPageContentStream(doc, pagina)) {
                testo.beginText();
                testo.setFont(new PDType1Font(Standard14Fonts.FontName.HELVETICA), 14);
                testo.newLineAtOffset(72, 700);
                testo.showText("Contratto di prova: il sottoscritto si impegna a consegnare l'HW2 entro la scadenza.");
                testo.endText();
            }
            doc.save("dati/documento.pdf");
        }
        System.out.println("PDF creato  : dati/documento.pdf");

        // 2. Chiave privata e catena del firmatario (come in FirmaCAdES)
        KeyStore ks = KeyStore.getInstance("PKCS12");
        try (FileInputStream in = new FileInputStream("output/firmatario.p12")) {
            ks.load(in, PASSWORD);
        }
        PrivateKey chiave = (PrivateKey) ks.getKey("firmatario", PASSWORD);
        Certificate[] catena = ks.getCertificateChain("firmatario");
        X509Certificate cert = (X509Certificate) catena[0];

        // 3. Dizionario della firma PDF: formato PAdES (ETSI.CAdES.detached) e informazioni visibili nel lettore
        PDSignature firma = new PDSignature();
        firma.setFilter(PDSignature.FILTER_ADOBE_PPKLITE);
        firma.setSubFilter(PDSignature.SUBFILTER_ETSI_CADES_DETACHED);
        firma.setName("Firmatario Homework JCA");
        firma.setReason("Approvazione del contratto");
        firma.setLocation("Napoli");
        firma.setSignDate(Calendar.getInstance());

        // 4. Firma: PDFBox passa i byte del PDF da firmare, noi restituiamo la busta CMS (CAdES detached)
        try (PDDocument doc = Loader.loadPDF(new File("dati/documento.pdf"));
             FileOutputStream out = new FileOutputStream("output/documento_firmato.pdf")) {
            doc.addSignature(firma, contenuto -> {
                try {
                    return creaCMS(contenuto.readAllBytes(), chiave, cert, catena);
                } catch (Exception e) {
                    throw new java.io.IOException(e);
                }
            });
            doc.saveIncremental(out);
        }
        System.out.println("PDF firmato : output/documento_firmato.pdf");
    }

    // Busta CMS detached con l'attributo signing-certificate-v2 (come FirmaCAdES), senza signingTime:
    // in PAdES l'ora della firma sta nel dizionario del PDF (/M), non nella busta
    static byte[] creaCMS(byte[] daFirmare, PrivateKey chiave, X509Certificate cert, Certificate[] catena) throws Exception {
        byte[] hashCert = MessageDigest.getInstance("SHA-256").digest(cert.getEncoded());
        ASN1EncodableVector attributi = new ASN1EncodableVector();
        attributi.add(new Attribute(PKCSObjectIdentifiers.id_aa_signingCertificateV2,
                new DERSet(new SigningCertificateV2(new ESSCertIDv2[] { new ESSCertIDv2(hashCert) }))));

        DefaultSignedAttributeTableGenerator generatoreAttributi =
                new DefaultSignedAttributeTableGenerator(new AttributeTable(attributi)) {
                    @Override
                    protected Hashtable createStandardAttributeTable(Map parametri) {
                        Hashtable tabella = super.createStandardAttributeTable(parametri);
                        tabella.remove(CMSAttributes.signingTime);
                        return tabella;
                    }
                };

        CMSSignedDataGenerator gen = new CMSSignedDataGenerator();
        gen.addSignerInfoGenerator(new JcaSignerInfoGeneratorBuilder(new JcaDigestCalculatorProviderBuilder().build())
                .setSignedAttributeGenerator(generatoreAttributi)
                .build(new JcaContentSignerBuilder("SHA256withRSA").build(chiave), cert));
        gen.addCertificates(new JcaCertStore(Arrays.asList(catena)));
        return gen.generate(new CMSProcessableByteArray(daFirmare), false).getEncoded();   // false = detached
    }
}
```

**Spiegazione del codice:**

| Istruzione | Significato |
|---|---|
| `new PDDocument()`, `new PDPage()`, `PDPageContentStream` | crea un PDF con una pagina e scrive una riga di testo con il font standard Helvetica (uno dei 14 font che ogni lettore PDF possiede) |
| `newLineAtOffset(72, 700)` | posizione del testo in punti tipografici (1/72 di pollice) dall'angolo in basso a sinistra |
| `PDSignature` | il dizionario di firma del PDF |
| `setFilter(FILTER_ADOBE_PPKLITE)` | il gestore di firma standard (`Adobe.PPKLite`) |
| `setSubFilter(SUBFILTER_ETSI_CADES_DETACHED)` | il formato: `ETSI.CAdES.detached`, cioè **PAdES** |
| `setName` / `setReason` / `setLocation` / `setSignDate` | nome, motivo, luogo e data mostrati da Adobe Reader (`/M` = data della firma) |
| `Loader.loadPDF(...)` | apre il PDF da firmare |
| `doc.addSignature(firma, contenuto -> { ... })` | registra la firma. Il secondo parametro è una *lambda* (funzione anonima): al momento del salvataggio PDFBox la chiama passando i byte del `/ByteRange`, e la funzione deve restituire la busta CMS |
| `try { ... } catch (Exception e) { throw new IOException(e); }` | la lambda può lanciare solo `IOException`: le altre eccezioni vengono "incapsulate" in una `IOException` |
| `doc.saveIncremental(out)` | salvataggio incrementale: copia il PDF originale e accoda la firma |
| `creaCMS(...)` | la busta CAdES della 5.1, con due differenze: `generate(..., false)` crea una busta **detached**, e l'attributo `signingTime` viene rimosso |
| `new DefaultSignedAttributeTableGenerator(...) { @Override ... }` | *classe anonima*: una sottoclasse "al volo" che modifica il metodo che crea gli attributi standard, per togliere `signingTime` (in PAdES la data sta in `/M`) |

**Esecuzione:**

```bash
mvn -q compile exec:java -Dexec.mainClass=hw2.firme.FirmaPAdES
```

Poi `output/documento_firmato.pdf` si apre con Adobe Acrobat Reader e si guarda il **pannello Firme**.

```
PDF creato  : dati/documento.pdf
PDF firmato : output/documento_firmato.pdf
```

**Apertura in Adobe Acrobat:** il PDF si apre normalmente e mostra il testo del contratto. Una barra in alto avvisa *"Almeno una delle firme deve essere convalidata"* e il pannello **Firme** riporta:

```
Rev. 1: firmato da Firmatario Homework JCA
    Firma non ancora verificata
    Ultimo controllo: Mai
    Campo: Signature1 (firma invisibile)
    Fare clic per visualizzare questa versione
```

- Adobe riconosce la firma e legge il nome del firmatario dal certificato contenuto nella busta CMS.
- **Rev. 1**: la firma ha creato una nuova *revisione* del PDF grazie al salvataggio incrementale; "Fare clic per visualizzare questa versione" mostra il documento esattamente com'era al momento della firma.
- **Firma invisibile**: la firma non ha un riquadro grafico sulla pagina (non è stato definito un aspetto visivo), ma è presente nel file.

**Analisi:**

- La firma PAdES è stata riconosciuta da un lettore PDF diffuso, sviluppato in modo del tutto indipendente da PDFBox e BouncyCastle: il formato prodotto rispetta lo standard (`/SubFilter ETSI.CAdES.detached`, busta CMS valida, `/ByteRange` corretto).
- Inizialmente Adobe non verifica la firma ("Ultimo controllo: Mai"): la verifica si avvia con *tasto destro → Convalida firma*.
- Dopo la convalida l'esito atteso distingue due aspetti:
  - **integrità**: "il documento non è stato modificato da quando è stata applicata la firma", cioè hash del `/ByteRange` e firma RSA corretti;
  - **identità del firmatario**: "sconosciuta", perché la catena termina in `Root CA Homework JCA`, che **non** è nel trust store di Adobe (Adobe si fida delle Root degli elenchi AATL ed EUTL). È lo stesso concetto della sezione 3.3: una firma è attendibile solo rispetto a un insieme di trust anchor. Importando `root_ca.crt` tra i certificati attendibili di Adobe (*Preferenze → Firme → Identità e certificati attendibili*) la firma diventa valida a tutti gli effetti; la Root va poi rimossa, essendo una CA di prova.

**Esito reale di "Convalida firma"** su `documento_firmato.pdf` (barra in alto: *"Almeno una firma presenta problemi"*, icona ⚠ gialla):

```
Rev. 1: firmato da Firmatario Homework JCA
  La validità della firma è sconosciuta:
    Documento non è stato modificato dopo l'apposizione della firma.
    L'identità del firmatario è sconosciuta perché non è stata inclusa nell'elenco dei
      certificati affidabili e nessuno dei suoi certificati principali è un certificato affidabile
    L'ora della firma proviene dall'orologio del computer del firmatario.
  Dettagli firma
    Motivo: Approvazione del contratto
    Posizione: Napoli
  Ultimo controllo: 2026.11.17 22:21:51 +01'00'
  Campo: Signature1 (firma invisibile)
```

Il risultato coincide con quello atteso:
- **integrità confermata** ("Documento non è stato modificato"): Adobe ha ricalcolato l'hash dei byte del `/ByteRange` e verificato la firma RSA, con lo stesso esito di `VerificaPAdES` (`Firma valida: true`);
- **validità sconosciuta** (⚠ gialla e non ✓ verde) solo perché la Root CA della catena non è tra i certificati affidabili di Adobe, e l'ora non è garantita da una marca temporale.

Confrontato con `manomesso.pdf` (sezione 5.4), che Adobe segna con la ✗ rossa ("Firma non valida: … il documento è stato modificato"), si vede la differenza tra una firma **non attendibile** (problema di fiducia nel certificato) e una firma **non valida** (documento alterato).

### 5.4 Verifica della firma PAdES in Java e prova di manomissione

**Obiettivo:** verificare in Java la firma contenuta nel PDF, con gli stessi controlli di Adobe, e dimostrare che una modifica di un solo byte del PDF firmato invalida la firma.

**Controlli eseguiti:**

1. lettura del dizionario di firma (nome, motivo, luogo, data, `/SubFilter`);
2. controllo che il `/ByteRange` copra **tutto il file** tranne `/Contents`: se dopo la firma fossero stati accodati altri byte (una revisione successiva), la firma coprirebbe solo una parte del documento;
3. ricostruzione della busta CMS *detached* a partire da `/Contents` e dai byte indicati dal `/ByteRange`;
4. verifica crittografica e validazione della catena, come nella 5.2.

File: `src/main/java/hw2/firme/VerificaPAdES.java`

```java
package hw2.firme;

import java.io.File;
import java.io.FileInputStream;
import java.security.cert.CertPathValidator;
import java.security.cert.CertificateFactory;
import java.security.cert.PKIXParameters;
import java.security.cert.TrustAnchor;
import java.security.cert.X509Certificate;
import java.util.List;
import java.util.Set;
import org.apache.pdfbox.Loader;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.pdmodel.interactive.digitalsignature.PDSignature;
import org.bouncycastle.asn1.ASN1InputStream;
import org.bouncycastle.asn1.cms.ContentInfo;
import org.bouncycastle.cert.X509CertificateHolder;
import org.bouncycastle.cert.jcajce.JcaX509CertificateConverter;
import org.bouncycastle.cms.CMSException;
import org.bouncycastle.cms.CMSProcessableByteArray;
import org.bouncycastle.cms.CMSSignedData;
import org.bouncycastle.cms.SignerInformation;
import org.bouncycastle.cms.jcajce.JcaSimpleSignerInfoVerifierBuilder;

public class VerificaPAdES {

    public static void main(String[] args) throws Exception {
        String nomeFile = args.length > 0 ? args[0] : "output/documento_firmato.pdf";
        File file = new File(nomeFile);

        try (PDDocument doc = Loader.loadPDF(file)) {
            for (PDSignature firma : doc.getSignatureDictionaries()) {
                // 1. Informazioni del dizionario della firma
                System.out.println("File       : " + nomeFile + " (" + file.length() + " byte)");
                System.out.println("Nome       : " + firma.getName());
                System.out.println("Motivo     : " + firma.getReason());
                System.out.println("Luogo      : " + firma.getLocation());
                System.out.println("Data       : " + firma.getSignDate().getTime());
                System.out.println("SubFilter  : " + firma.getSubFilter());

                // 2. ByteRange: le parti del file coperte dalla firma (tutto tranne la firma stessa)
                int[] br = firma.getByteRange();
                System.out.println("ByteRange  : [" + br[0] + ", " + br[1] + "] + [" + br[2] + ", " + br[3] + "]");
                boolean tuttoCoperto = (br[2] + br[3] == file.length());
                System.out.println("La firma copre tutto il file? " + tuttoCoperto);

                // 3. Busta CMS (detached) + byte firmati del PDF
                byte[] busta = firma.getContents();
                byte[] firmati;
                try (FileInputStream in = new FileInputStream(file)) {
                    firmati = firma.getSignedContent(in);
                }
                // /Contents ha una dimensione fissa riservata in anticipo: dopo la busta ci sono byte 00 di riempimento.
                // ASN1InputStream legge un solo oggetto ASN.1 (la busta) e ignora il riempimento.
                ContentInfo contentInfo;
                try (ASN1InputStream asn1 = new ASN1InputStream(busta)) {
                    contentInfo = ContentInfo.getInstance(asn1.readObject());
                }
                CMSSignedData cms = new CMSSignedData(new CMSProcessableByteArray(firmati), contentInfo);

                // 4. Verifica crittografica e catena (come in VerificaCAdES)
                SignerInformation firmatario = cms.getSignerInfos().getSigners().iterator().next();
                X509CertificateHolder holder = (X509CertificateHolder)
                        cms.getCertificates().getMatches(firmatario.getSID()).iterator().next();
                X509Certificate cert = new JcaX509CertificateConverter().getCertificate(holder);
                System.out.println("Firmatario : " + cert.getSubjectX500Principal().getName());
                try {
                    System.out.println("Firma valida: " + firmatario.verify(new JcaSimpleSignerInfoVerifierBuilder().build(cert)));
                } catch (CMSException e) {
                    System.out.println("Firma NON valida: " + e.getMessage());
                    return;
                }

                X509Certificate root;
                try (FileInputStream in = new FileInputStream("output/root_ca.crt")) {
                    root = (X509Certificate) CertificateFactory.getInstance("X.509").generateCertificate(in);
                }
                X509Certificate inter = null;
                for (Object o : cms.getCertificates().getMatches(null)) {
                    X509Certificate c = new JcaX509CertificateConverter().getCertificate((X509CertificateHolder) o);
                    if (c.getSubjectX500Principal().equals(cert.getIssuerX500Principal())) inter = c;
                }
                PKIXParameters param = new PKIXParameters(Set.of(new TrustAnchor(root, null)));
                param.setRevocationEnabled(false);
                CertPathValidator.getInstance("PKIX").validate(
                        CertificateFactory.getInstance("X.509").generateCertPath(List.of(cert, inter)), param);
                System.out.println("Catena valida fino a: " + root.getSubjectX500Principal().getName());
            }
        }
    }
}
```

**Spiegazione del codice:**

| Istruzione | Significato |
|---|---|
| `doc.getSignatureDictionaries()` | tutti i dizionari di firma del PDF (un PDF può avere più firme) |
| `firma.getByteRange()` | 4 numeri: inizio e lunghezza della prima parte, inizio e lunghezza della seconda. Il buco in mezzo è `/Contents` |
| `br[2] + br[3] == file.length()` | la seconda parte deve arrivare **fino alla fine del file** |
| `firma.getContents()` | i byte di `/Contents`: la busta CMS seguita dagli zeri di riempimento |
| `firma.getSignedContent(in)` | legge dal file i byte indicati dal `/ByteRange`, cioè quelli effettivamente firmati |
| `ASN1InputStream` + `readObject()` | legge **un solo** oggetto ASN.1 (la busta) e ignora gli zeri di riempimento. Passando direttamente `getContents()` a `CMSSignedData`, BouncyCastle 1.86 rifiuta i dati con l'errore `Extra data detected in stream` |
| `ContentInfo.getInstance(...)` | interpreta l'oggetto letto come busta CMS |
| `new CMSSignedData(new CMSProcessableByteArray(firmati), contentInfo)` | busta *detached*: il contenuto firmato viene fornito a parte (i byte del PDF) |
| `try { ... verify ... } catch (CMSException e)` | se l'hash dei byte firmati non corrisponde a `messageDigest`, BouncyCastle lancia `CMSSignerDigestMismatchException` (sottoclasse di `CMSException`): il programma stampa il motivo e si ferma |
| `args.length > 0 ? args[0] : ...` | si può indicare il PDF da verificare come argomento |

**Esecuzione sul PDF firmato:**

```bash
mvn -q compile exec:java -Dexec.mainClass=hw2.firme.VerificaPAdES
```

```
File       : output/documento_firmato.pdf (20955 byte)
Nome       : Firmatario Homework JCA
Motivo     : Approvazione del contratto
Luogo      : Napoli
Data       : Tue Nov 17 22:03:59 CET 2026
SubFilter  : ETSI.CAdES.detached
ByteRange  : [0, 1231] + [20177, 778]
La firma copre tutto il file? true
Firmatario : CN=Firmatario Homework JCA,O=Homework System Security,C=IT
Firma valida: true
Catena valida fino a: CN=Root CA Homework JCA,O=Homework System Security,C=IT
```

**Prova di manomissione – primo tentativo.** L'idea era cambiare la parola `scadenza` in `Scadenza` nel testo della pagina:

```bash
python -c "d=bytearray(open('output/documento_firmato.pdf','rb').read()); i=d.find(b'scadenza'); d[i]=ord('S'); open('output/manomesso.pdf','wb').write(d)"
mvn -q compile exec:java -Dexec.mainClass=hw2.firme.VerificaPAdES -Dexec.args=output/manomesso.pdf
```

Il confronto byte per byte dei due file ha però mostrato che la parola **non** è stata modificata: PDFBox salva il contenuto della pagina **compresso** (filtro `FlateDecode`), quindi il testo `scadenza` non compare in chiaro nel file e `d.find(...)` ha restituito **-1**. In Python l'indice -1 indica l'**ultimo** elemento, per cui il comando ha cambiato l'ultimo byte del file (il fine riga dopo `%%EOF`) in `S`. Anche questo byte è nella parte firmata (2ª parte del `/ByteRange`), quindi la firma è risultata comunque non valida:

```
File       : output/manomesso.pdf (20955 byte)
Nome       : Firmatario Homework JCA
Motivo     : Approvazione del contratto
Luogo      : Napoli
Data       : Tue Nov 17 22:03:59 CET 2026
SubFilter  : ETSI.CAdES.detached
ByteRange  : [0, 1231] + [20177, 778]
La firma copre tutto il file? true
Firmatario : CN=Firmatario Homework JCA,O=Homework System Security,C=IT
Firma NON valida: message-digest attribute value does not match calculated value
```

**Prova di manomissione – versione corretta.** Si modifica un dato che nel file è scritto in chiaro e che si vede nell'output: il luogo della firma `(Napoli)` diventa `(Milano)` (stessa lunghezza, quindi la struttura del PDF resta intatta). Si trova nel dizionario di firma, nella 1ª parte del `/ByteRange`:

```bash
python -c "d=open('output/documento_firmato.pdf','rb').read(); print('posizione:', d.find(b'(Napoli)')); open('output/manomesso.pdf','wb').write(d.replace(b'(Napoli)', b'(Milano)'))"
mvn -q compile exec:java -Dexec.mainClass=hw2.firme.VerificaPAdES -Dexec.args=output/manomesso.pdf
```

| Parte del comando Python | Significato |
|---|---|
| `open(..., 'rb').read()` | legge il PDF in binario |
| `d.find(b'(Napoli)')` | posizione del testo nel file: deve essere un numero minore di 1231 (1ª parte firmata), non -1 |
| `d.replace(b'(Napoli)', b'(Milano)')` | sostituisce il luogo con un altro della stessa lunghezza |
| `open('output/manomesso.pdf', 'wb').write(...)` | salva la copia modificata |

```
posizione: 1183
```

```
File       : output/manomesso.pdf (20955 byte)
Nome       : Firmatario Homework JCA
Motivo     : Approvazione del contratto
Luogo      : Milano
Data       : Tue Nov 17 22:03:59 CET 2026
SubFilter  : ETSI.CAdES.detached
ByteRange  : [0, 1231] + [20177, 778]
La firma copre tutto il file? true
Firmatario : CN=Firmatario Homework JCA,O=Homework System Security,C=IT
Firma NON valida: message-digest attribute value does not match calculated value
```

Il testo `(Napoli)` si trova alla posizione 1183, dentro la 1ª parte firmata (0–1230). Il luogo letto dal dizionario è ora `Milano`, ma la firma non è più valida.

**Lo stesso PDF manomesso in Adobe Acrobat** (*Convalida firma*), pannello Firme:

```
Rev. 1: firmato da Firmatario Homework JCA
  Firma non valida:
    Dopo la firma, il documento è stato modificato o si è danneggiato
    L'identità del firmatario è sconosciuta perché non è stata inclusa nell'elenco dei
      certificati affidabili e nessuno dei suoi certificati principali è un certificato affidabile
    L'ora della firma proviene dall'orologio del computer del firmatario.
  Dettagli firma
    Motivo: Approvazione del contratto
    Posizione: Milano
  Ultimo controllo: 2026.11.17 22:20:12 +01'00'
  Campo: Signature1 (firma invisibile)
```

Adobe arriva alle stesse conclusioni del programma Java e mostra separatamente i tre aspetti della verifica:

| Messaggio di Adobe | Controllo | Corrispondenza nel codice Java |
|---|---|---|
| "il documento è stato modificato o si è danneggiato" | **integrità**: hash dei byte del `/ByteRange` ≠ `messageDigest` | `CMSSignerDigestMismatchException` in `verify` |
| "l'identità del firmatario è sconosciuta … nessuno dei suoi certificati principali è affidabile" | **fiducia**: la catena termina in una Root che non è nel trust store di Adobe | `CertPathValidator` con la trust anchor: in Java la Root JCA è fidata perché la indichiamo noi |
| "l'ora della firma proviene dall'orologio del computer del firmatario" | **data**: nessuna marca temporale | la `/M` del dizionario è dichiarata dal firmatario (servirebbe PAdES-T) |

Il campo "Posizione: Milano" mostra che anche i metadati della firma sono protetti: chi li modifica invalida la firma.

**Analisi:**

- **PDF originale:** tutti i controlli superati: dizionario PAdES (`ETSI.CAdES.detached`), `/ByteRange` che copre tutto il file, firma valida, catena valida fino alla Root. Il programma Java arriva alla stessa conclusione di Adobe sull'integrità e, in più, considera attendibile la firma perché usa `root_ca.crt` come trust anchor.
- **Lettura del `/ByteRange` `[0, 1231] + [20177, 778]`:**

| Parte | Byte | Contenuto |
|---|---|---|
| 1ª parte firmata | da 0 a 1230 (1231 byte) | il PDF originale e l'inizio del dizionario di firma |
| non firmata | da 1231 a 20176 (**18.946 byte**) | `/Contents`: `<` + 18.944 cifre esadecimali + `>`, cioè 9.472 byte riservati da PDFBox per la busta CMS (circa 4,2 KB, come il `.p7m` della 5.1), il resto sono zeri di riempimento |
| 2ª parte firmata | da 20177 alla fine (778 byte) | fine del dizionario di firma, tabella dei riferimenti e trailer della revisione |

  20177 + 778 = **20955** = dimensione del file: la firma copre tutto tranne se stessa. Quasi tutto il file firmato (circa 19 KB su 21) è occupato dallo spazio riservato alla firma: il PDF di partenza era di soli 886 byte.
- **PDF manomesso:** stessa dimensione, stesso `/ByteRange` e stesso firmatario: a prima vista il file sembra identico. Ma sono cambiati alcuni byte dentro la parte firmata (nel primo tentativo un solo byte in fondo al file, nella versione corretta il luogo della firma), e la verifica fallisce con `message-digest attribute value does not match calculated value`: l'hash SHA-256 calcolato sui byte del `/ByteRange` non coincide più con l'attributo firmato `messageDigest`. La firma RSA sugli attributi è ancora intatta, ma non corrisponde più al documento.
- **Conclusione:** come nella 2.2 (100 → 900 euro), la firma garantisce l'**integrità**: qualunque modifica del contenuto firmato, anche di un solo bit, viene rilevata. Un attaccante non può "aggiustare" la firma, perché per ricalcolarla servirebbe la chiave privata del firmatario. Le modifiche lecite successive alla firma (es. una seconda firma) si fanno con un nuovo salvataggio incrementale, che **non tocca** i byte già firmati: in quel caso `br[2] + br[3]` sarebbe minore della dimensione del file e il verificatore deve segnalare che la prima firma copre solo una revisione precedente del documento.

---

## 6. Sintesi

| Requisito dell'homework | Sezione | Strumenti |
|---|---|---|
| Chiavi simmetriche (3DES, AES), cifratura | 1.1, 1.2 | `KeyGenerator`, `SecureRandom`, `Cipher` |
| Chiavi asimmetriche (RSA), cifratura e firma | 2.1, 2.2 | `KeyPairGenerator`, `Cipher` (OAEP), `Signature` |
| Certificati X.509 e catena di certificati | 3.1, 3.2 | BouncyCastle `JcaX509v3CertificateBuilder`, `KeyStore` PKCS#12 |
| Validazione della catena | 3.3 | `CertificateFactory`, `CertPathValidator` (PKIX) |
| Estrazione dei campi di un certificato | 4 | `X509Certificate` |
| Firma e verifica in formato CAdES | 5.1, 5.2 | BouncyCastle CMS |
| Firma e verifica in formato PAdES | 5.3, 5.4 | Apache PDFBox + BouncyCastle CMS |

**Confronto con l'HW1 (OpenSSL):**

| | OpenSSL (HW1) | JCA (HW2) |
|---|---|---|
| Uso | comandi pronti da terminale | API da usare nel codice di un'applicazione |
| Scelta dell'algoritmo | nome nel comando | stringa in `getInstance`, implementazione scelta dal provider |
| Valori predefiniti | alcuni insicuri (`EVP_BytesToKey`, padding PKCS#1 v1.5) | alcuni insicuri (`"AES"` = ECB, `"RSA"` = PKCS#1 v1.5): la trasformazione va scritta per intero |
| Errori | messaggi a terminale, a volte solo avvisi (chiave troppo corta) | eccezioni, chiavi di lunghezza errata rifiutate |
| Certificati | creazione, lettura e verifica | lettura e verifica nel JDK; per la creazione serve BouncyCastle |
| Interoperabilità | — | certificati, keystore e firme prodotti in Java sono stati letti e verificati da OpenSSL e Adobe Acrobat |

**Possibili miglioramenti (non svolti):**

| Miglioramento | Motivazione |
|---|---|
| AES in modalità **GCM** | cifratura autenticata: rileva le manomissioni del testo cifrato |
| Chiave derivata da password con **PBKDF2** (`SecretKeyFactory`) | come l'HW1 1.4, per cifrare con una password |
| Firma **RSA-PSS** o **ECDSA** | schemi di firma più moderni di PKCS#1 v1.5 |
| Livello **CAdES-T / PAdES-T** | marca temporale di una TSA (RFC 3161) per una data certa della firma |
| Livelli **LT / LTA** e controllo della revoca | CRL/OCSP incluse nella firma per la verifica a lungo termine |
| Firma PAdES **visibile** | riquadro grafico sulla pagina con nome e data |
| Libreria **EU DSS** | implementazione di riferimento europea di CAdES/PAdES/XAdES, con report di validazione conforme agli standard ETSI |
| **XAdES** | firma di documenti XML con l'API XMLDSig del JDK |
