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