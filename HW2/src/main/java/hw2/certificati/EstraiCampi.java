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