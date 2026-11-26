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