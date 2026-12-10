# Monta o app Android do CarnaVou para a Google Play: um app que abre o carnavou.app em tela cheia
# (uma TWA), feito pelo Bubblewrap a partir do twa-manifest.json desta pasta.
#
# Uso, no PowerShell, na raiz do projeto: .\android\montar-o-pacote.ps1
#
# - Na primeira vez, cria a chave de envio (privado\android\carnavou-envio.keystore) com a senha que
#   eu escolher. Sem a chave e a senha, não dá para mandar versão nova para a loja: guardar as duas.
#   O certificado da chave (privado\android\certificado-de-envio.pem) é público: dele sai a impressão
#   digital que vai no app\public\.well-known\assetlinks.json.
# - Na primeira vez, o Bubblewrap oferece instalar o JDK 17 e o Android SDK (em ~\.bubblewrap) e pede
#   para aceitar os termos do Android SDK.
# - O projeto Android é montado fora do OneDrive, em ~\.cache\carnavou\android (o Gradle não aceita
#   caminho com acento e cria milhares de arquivos), e o pacote assinado vem para privado\android:
#   app-release-bundle.aab (o que vai para a Play) e app-release-signed.apk (para instalar no celular).
# - Versão nova do app na loja: subir o appVersionCode (e o appVersionName) no twa-manifest.json antes.
$ErrorActionPreference = 'Stop'

$raiz = Split-Path -Parent $PSScriptRoot
$particular = Join-Path $raiz 'privado\android'
$chave = Join-Path $particular 'carnavou-envio.keystore'
$certificado = Join-Path $particular 'certificado-de-envio.pem'
$obra = Join-Path $HOME '.cache\carnavou\android'
$bubblewrap = '@bubblewrap/cli@1.28.1'

New-Item -ItemType Directory -Force $particular, $obra | Out-Null

function Read-Senha([string] $pergunta) {
  $segura = Read-Host $pergunta -AsSecureString
  $bstr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($segura)
  try {
    [Runtime.InteropServices.Marshal]::PtrToStringBSTR($bstr)
  } finally {
    [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($bstr)
  }
}

if (Test-Path $chave) {
  $senha = Read-Senha 'Senha da chave de envio do CarnaVou'
} else {
  Write-Host 'Primeira vez: vou criar a chave de envio do CarnaVou.'
  while ($true) {
    $senha = Read-Senha 'Escolha a senha da chave (pelo menos 6 caracteres)'
    $repetida = Read-Senha 'Repita a senha'
    if ($senha -cne $repetida) {
      Write-Host 'As senhas não batem. De novo.'
    } elseif ($senha.Length -lt 6) {
      Write-Host 'Senha curta demais. De novo.'
    } else {
      break
    }
  }
}

# A senha só fica nesta janela, enquanto o script roda.
$env:CARNAVOU_SENHA = $senha
$env:BUBBLEWRAP_KEYSTORE_PASSWORD = $senha
$env:BUBBLEWRAP_KEY_PASSWORD = $senha
try {
  if (-not (Test-Path $chave)) {
    keytool -genkeypair -keystore $chave -storetype PKCS12 -alias carnavou -keyalg RSA -keysize 2048 `
      -validity 10000 -dname 'CN=CarnaVou, C=BR' -storepass:env CARNAVOU_SENHA -keypass:env CARNAVOU_SENHA
    if ($LASTEXITCODE) { throw 'O keytool não criou a chave.' }
    Write-Host "Chave criada: $chave"
  }
  keytool -exportcert -rfc -alias carnavou -keystore $chave -storepass:env CARNAVOU_SENHA -file $certificado
  if ($LASTEXITCODE) { throw 'O keytool não abriu a chave: a senha está certa?' }

  # A cópia do twa-manifest.json na pasta do projeto Android, com o caminho completo da chave.
  $copiar = @'
const fs = require('fs');
const [origem, destino, chave] = process.argv.slice(1);
const manifesto = JSON.parse(fs.readFileSync(origem, 'utf8'));
manifesto.signingKey.path = chave;
fs.writeFileSync(destino, JSON.stringify(manifesto, null, 2) + '\n');
'@
  node -e $copiar (Join-Path $PSScriptRoot 'twa-manifest.json') (Join-Path $obra 'twa-manifest.json') $chave
  if ($LASTEXITCODE) { throw 'Não consegui copiar o twa-manifest.json.' }

  # O Bubblewrap chama o gradlew.bat pelo nome, e o cmd pode estar sem procurar programas na pasta
  # atual (NoDefaultCurrentDirectoryInExePath): com a pasta do projeto no PATH, ele acha.
  $pathAntes = $env:Path
  $env:Path = "$obra;$env:Path"
  Push-Location $obra
  try {
    npx --yes $bubblewrap update --skipVersionUpgrade
    if ($LASTEXITCODE) { throw 'O Bubblewrap não montou o projeto Android.' }
    npx --yes $bubblewrap build
    if ($LASTEXITCODE) { throw 'O Bubblewrap não montou o pacote.' }
  } finally {
    Pop-Location
    $env:Path = $pathAntes
  }

  Copy-Item (Join-Path $obra 'app-release-bundle.aab'), (Join-Path $obra 'app-release-signed.apk') $particular -Force
  Write-Host ''
  Write-Host "Pronto! O pacote para a Play e o APK para o celular estão em $particular"
} finally {
  Remove-Item Env:CARNAVOU_SENHA, Env:BUBBLEWRAP_KEYSTORE_PASSWORD, Env:BUBBLEWRAP_KEY_PASSWORD -ErrorAction SilentlyContinue
}
