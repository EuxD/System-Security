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