# Esporta ogni slide di una presentazione come PNG (anteprima per il controllo visivo).
# Uso: powershell -File esporta_slide.ps1 -Pptx <percorso.pptx> -OutDir <cartella>
param([Parameter(Mandatory=$true)][string]$Pptx, [Parameter(Mandatory=$true)][string]$OutDir)
New-Item -ItemType Directory -Force $OutDir | Out-Null
Get-ChildItem $OutDir -Filter "slide-*.png" | Remove-Item -Force
$app = New-Object -ComObject PowerPoint.Application
try {
  $pres = $app.Presentations.Open($Pptx, $true, $false, $false)   # ReadOnly, Untitled, WithWindow
  $i = 0
  foreach ($s in $pres.Slides) { $i++; $s.Export((Join-Path $OutDir ("slide-{0:D2}.png" -f $i)), "PNG", 1600, 900) }
  "Slide esportate: $i"
  $pres.Close()
} finally { $app.Quit() }
