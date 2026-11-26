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

        // 4. Decifratura (equivale a: openssl enc -d -aes-256-cbc -K ... -iv ...)
        Cipher decipher = Cipher.getInstance("AES/CBC/PKCS5Padding");
        decipher.init(Cipher.DECRYPT_MODE, chiave, new IvParameterSpec(iv));
        byte[] decifrato = decipher.doFinal(cifrato);

        String risultato = new String(decifrato, StandardCharsets.UTF_8);
        System.out.println("Decifrato        : " + risultato);
        System.out.println("Identico all'originale? " + risultato.equals(messaggio));
    }
}