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
        String nomeFile = args.length > 0 ? args[0] : "output/manomesso.pdf";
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
                if (!tuttoCoperto) {
                    System.out.println("Firma NON valida: il PDF è stato modificato dopo la firma.");
                    return;
                }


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