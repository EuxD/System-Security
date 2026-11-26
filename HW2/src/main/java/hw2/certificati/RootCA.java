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
        kpg.initialize(3072); //chiave a 3072 bit, come la Root dell’HW1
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
        //addExtension(nome, critica, valore) aggiunge un'estensione v3. Il true/false in mezzo dice se è critica
        builder.addExtension(Extension.basicConstraints, true, new BasicConstraints(true));
        builder.addExtension(Extension.keyUsage, true,
                new KeyUsage(KeyUsage.keyCertSign | KeyUsage.cRLSign));
        builder.addExtension(Extension.subjectKeyIdentifier, false,
                extUtils.createSubjectKeyIdentifier(rootKeys.getPublic()));
        builder.addExtension(Extension.authorityKeyIdentifier, false,
                extUtils.createAuthorityKeyIdentifier(rootKeys.getPublic()));

        // 5. Firma con la chiave privata della Root stessa
        //JcaContentSignerBuilder(...).build(privata)	“chi firma e con quale algoritmo”
        ContentSigner signer = new JcaContentSignerBuilder("SHA256withRSA").build(rootKeys.getPrivate());
        //builder.build(signer)	assembla e firma. JcaX509CertificateConverter lo trasforma in un X509Certificate standard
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