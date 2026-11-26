package hw2.firme;

import java.io.FileInputStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.security.MessageDigest;
import java.security.cert.CertPathValidator;
import java.security.cert.CertificateFactory;
import java.security.cert.PKIXParameters;
import java.security.cert.TrustAnchor;
import java.security.cert.X509Certificate;
import java.util.Arrays;
import java.util.Date;
import java.util.List;
import java.util.Set;
import org.bouncycastle.asn1.cms.Attribute;
import org.bouncycastle.asn1.cms.AttributeTable;
import org.bouncycastle.asn1.cms.Time;
import org.bouncycastle.asn1.ess.SigningCertificateV2;
import org.bouncycastle.asn1.pkcs.PKCSObjectIdentifiers;
import org.bouncycastle.cert.X509CertificateHolder;
import org.bouncycastle.cert.jcajce.JcaX509CertificateConverter;
import org.bouncycastle.cms.CMSSignedData;
import org.bouncycastle.cms.SignerInformation;
import org.bouncycastle.cms.jcajce.JcaSimpleSignerInfoVerifierBuilder;

public class VerificaCAdES {

    public static void main(String[] args) throws Exception {
        // 1. Lettura della busta CMS dal file .p7m
        CMSSignedData busta = new CMSSignedData(Files.readAllBytes(Path.of("output/documento.txt.p7m")));

        // 2. Il documento contenuto nella busta (firma attached)
        byte[] documento = (byte[]) busta.getSignedContent().getContent();
        System.out.println("Documento contenuto: " + new String(documento, StandardCharsets.UTF_8).trim());
        System.out.println("Certificati nella busta: " + busta.getCertificates().getMatches(null).size());

        // 3. Per ogni firmatario (qui uno solo)
        for (SignerInformation firmatario : busta.getSignerInfos().getSigners()) {
            // 3a. Il certificato che ha firmato, cercato nella busta tramite issuer + seriale (sid)
            X509CertificateHolder holder = (X509CertificateHolder)
                    busta.getCertificates().getMatches(firmatario.getSID()).iterator().next();
            X509Certificate cert = new JcaX509CertificateConverter().getCertificate(holder);
            System.out.println("\nFirmatario: " + cert.getSubjectX500Principal().getName());

            // 3b. Attributi firmati: ora della firma
            AttributeTable attr = firmatario.getSignedAttributes();
            Attribute ora = attr.get(PKCSObjectIdentifiers.pkcs_9_at_signingTime);
            Date quando = Time.getInstance(ora.getAttrValues().getObjectAt(0)).getDate();
            System.out.println("Ora della firma (dichiarata): " + quando);

            // 3c. Firma crittografica: hash del documento (messageDigest) + firma RSA sugli attributi
            boolean firmaOk = firmatario.verify(new JcaSimpleSignerInfoVerifierBuilder().build(cert));
            System.out.println("Firma valida: " + firmaOk);

            // 3d. CAdES: signing-certificate-v2 deve contenere l'hash del certificato usato
            Attribute sc = attr.get(PKCSObjectIdentifiers.id_aa_signingCertificateV2);
            byte[] hashAtteso = SigningCertificateV2.getInstance(sc.getAttrValues().getObjectAt(0))
                    .getCerts()[0].getCertHash();
            byte[] hashReale = MessageDigest.getInstance("SHA-256").digest(cert.getEncoded());
            System.out.println("signing-certificate-v2 corrisponde al certificato: " + Arrays.equals(hashAtteso, hashReale));

            // 3e. Validazione della catena del firmatario fino alla Root fidata (come nella 3.3)
            X509Certificate root;
            try (FileInputStream in = new FileInputStream("output/root_ca.crt")) {
                root = (X509Certificate) CertificateFactory.getInstance("X.509").generateCertificate(in);
            }
            X509Certificate inter = null;
            for (Object o : busta.getCertificates().getMatches(null)) {
                X509Certificate c = new JcaX509CertificateConverter().getCertificate((X509CertificateHolder) o);
                if (c.getSubjectX500Principal().equals(cert.getIssuerX500Principal())) inter = c;
            }
            PKIXParameters param = new PKIXParameters(Set.of(new TrustAnchor(root, null)));
            param.setRevocationEnabled(false);
            CertPathValidator.getInstance("PKIX").validate(
                    CertificateFactory.getInstance("X.509").generateCertPath(List.of(cert, inter)), param);
            System.out.println("Catena del firmatario valida fino a: " + root.getSubjectX500Principal().getName());
        }
    }
}