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