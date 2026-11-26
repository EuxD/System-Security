# Apre la relazione in Word, aggiorna l'indice e i campi, salva e (opzionale) esporta in PDF.
# Uso: powershell -File aggiorna_word.ps1 -Docx <percorso.docx> [-Pdf <percorso.pdf>]
param([Parameter(Mandatory=$true)][string]$Docx, [string]$Pdf)
$word = New-Object -ComObject Word.Application
$word.Visible = $false
$word.DisplayAlerts = 0
try {
  $doc = $word.Documents.Open($Docx)
  foreach ($toc in $doc.TablesOfContents) { $toc.Update() }
  $doc.Fields.Update() | Out-Null
  foreach ($toc in $doc.TablesOfContents) { $toc.Update() }
  $doc.Save()
  if ($Pdf) { $doc.ExportAsFixedFormat($Pdf, 17) }   # 17 = wdExportFormatPDF
  $doc.Close()
} finally { $word.Quit() }
