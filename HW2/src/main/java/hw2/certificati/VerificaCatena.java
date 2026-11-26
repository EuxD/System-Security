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