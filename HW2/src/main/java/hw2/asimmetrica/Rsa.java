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