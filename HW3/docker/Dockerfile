FROM httpd:2.4.49
# CIS 3.1-3.3: utente di sistema dedicato, senza shell, con account bloccato
RUN groupadd -r apache \
 && useradd -r -g apache -d /var/www -s /usr/sbin/nologin apache
# CIS 3.4-3.5: file di Apache di proprietà root:root
RUN chown -R root:root /usr/local/apache2
# CIS 5.5-5.6: script CGI di esempio rimossi
RUN rm -f /usr/local/apache2/cgi-bin/printenv /usr/local/apache2/cgi-bin/printenv.vbs \
          /usr/local/apache2/cgi-bin/printenv.wsf /usr/local/apache2/cgi-bin/test-cgi