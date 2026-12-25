# Monta o app Android do CarnaVou (o Capacitor, com as telas, os dados e o mapa dentro do pacote).
#
# Uso, no PowerShell, na raiz do projeto:
#   .\scripts\app\montar-android.ps1 -Teste   um APK para instalar no meu celular, sem senha
#   .\scripts\app\montar-android.ps1          o pacote assinado para a Google Play (pede a senha da chave)
#
# O projeto fica em app\android, mas é montado numa cópia fora do OneDrive (o Gradle não aceita caminho com
# acento). O que sai vai para privado\android. Usa o Android SDK que o Bubblewrap instalou.
param([switch] $Teste)
$ErrorActionPreference = 'Stop'

$raiz = Split-Path -Parent (Split-Path -Parent $PSScriptRoot)
$app = Join-Path $raiz 'app'
$particular = Join-Path $raiz 'privado\android'
$chave = Join-Path $particular 'carnavou-envio.keystore'
$obra = Join-Path $HOME '.cache\carnavou\app'
if (-not $env:ANDROID_HOME) { $env:ANDROID_HOME = Join-Path $HOME '.bubblewrap\android_sdk' }
New-Item -ItemType Directory -Force $particular, $obra | Out-Null

function Copy-Pasta([string] $origem, [string] $destino, [string[]] $menos = @()) {
  robocopy $origem $destino /MIR /NFL /NDL /NJH /NJS /NP /XD $menos | Out-Null
  if ($LASTEXITCODE -ge 8) { throw "Não consegui copiar $origem." }
}

if (-not $Teste) {
  if (-not (Test-Path $chave)) { throw "Falta a chave de envio: $chave" }
  $segura = Read-Host 'Senha da chave de envio do CarnaVou' -AsSecureString
  $env:CARNAVOU_SENHA = [Net.NetworkCredential]::new('', $segura).Password
  $env:CARNAVOU_CHAVE = $chave
}
try {
  Push-Location $app
  try {
    npm run app
    if ($LASTEXITCODE) { throw 'O build do app falhou.' }
    npx cap sync android
    if ($LASTEXITCODE) { throw 'O Capacitor não preparou o projeto Android.' }
  } finally {
    Pop-Location
  }

  Copy-Pasta (Join-Path $app 'android') (Join-Path $obra 'android') @('build', '.gradle')
  Copy-Pasta (Join-Path $app 'node_modules\@capacitor') (Join-Path $obra 'node_modules\@capacitor') @('build')
  Copy-Item (Join-Path $app 'package.json') $obra -Force

  $tarefa = if ($Teste) { 'assembleDebug' } else { 'bundleRelease' }
  Push-Location (Join-Path $obra 'android')
  try {
    & .\gradlew.bat $tarefa --console=plain
    if ($LASTEXITCODE) { throw 'O Gradle não montou o app.' }
  } finally {
    Pop-Location
  }

  $saida = Join-Path $obra 'android\app\build\outputs'
  if ($Teste) {
    Copy-Item (Join-Path $saida 'apk\debug\app-debug.apk') (Join-Path $particular 'carnavou-teste.apk') -Force
  } else {
    Copy-Item (Join-Path $saida 'bundle\release\app-release.aab') (Join-Path $particular 'carnavou.aab') -Force
  }
  Write-Host "Pronto! O app está em $particular"
} finally {
  Remove-Item Env:CARNAVOU_SENHA, Env:CARNAVOU_CHAVE -ErrorAction SilentlyContinue
}
