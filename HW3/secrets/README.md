# Chiave privata del server (CIS 7.3)

`server.key` è la chiave privata del certificato HTTPS (PKI dell'HW1, didattica).

Apache **non** la legge da questa cartella. Il CIS Benchmark (raccomandazione 7.3) chiede che la chiave appartenga a `root:root` con permessi `0400`, ma una cartella montata da Windows non conserva i permessi Unix. Per questo la chiave va copiata in un volume Docker, che i permessi li conserva.

Da eseguire **una volta**, dalla cartella `HW3`, prima di `docker compose up -d`:

```bash
docker volume create apache-hw3-key
MSYS_NO_PATHCONV=1 docker run --rm -v apache-hw3-key:/key -v "$(pwd -W)/secrets:/src:ro" httpd:2.4.49 install -o root -g root -m 0400 /src/server.key /key/server.key
```

Spiegazione in `HW3/appunti.md`, sezione 3.A (raccomandazione CIS 7.3).
