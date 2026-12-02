# Generazione di relazione e presentazioni

La **fonte** dei contenuti sono gli appunti Markdown di ogni homework (`HWn/appunti.md`).
Relazione e presentazioni si rigenerano da questi script: le modifiche fatte a mano nei file
Word/PowerPoint vengono **sovrascritte** alla rigenerazione.

| File | Cosa genera |
|---|---|
| `build_relazione.js` | `../Relazione_Homework_2026.docx` (frontespizio, indice, introduzione, un capitolo per homework dalla lista `CHAPTERS`) |
| `build_presentazione_hw1.js` | `../HW1/Presentazione_HW1.pptx` |
| `build_presentazione_hw3.js` | `../HW3/Presentazione_HW3_hardening.pptx` (parti 1-3: installazione, HTTPS, hardening CIS) |
| `aggiorna_word.ps1` | aggiorna l'indice in Word ed esporta il PDF |
| `esporta_slide.ps1` | esporta le slide in PNG per il controllo visivo |

## Requisiti

Node.js con i pacchetti `docx` e `pptxgenjs` installati **fuori da OneDrive** (per esempio in una cartella temporanea):

```bash
mkdir -p /tmp/build && cd /tmp/build && npm init -y && npm install docx pptxgenjs
```

## Comandi

```bash
NODE_PATH=/tmp/build/node_modules node build_relazione.js
powershell -File aggiorna_word.ps1 -Docx "<percorso>\Relazione_Homework_2026.docx" -Pdf "<percorso>\Relazione_Homework_2026.pdf"
NODE_PATH=/tmp/build/node_modules APPLY_THEME=<skill pptx>/scripts/apply_theme.js node build_presentazione_hw1.js
```

## Aggiungere un homework alla relazione

1. Scrivere `HWn/appunti.md` con la stessa struttura di `HW1/appunti.md` (`##` sezioni, `###` sottosezioni, blocchi ```` ```bash ```` per i comandi e ```` ``` ```` per gli output).
2. Aggiungere la voce in `CHAPTERS` e aggiornare lo stato in `HOMEWORK_STATUS` dentro `build_relazione.js`.
3. Rigenerare e aggiornare l'indice con `aggiorna_word.ps1`.
