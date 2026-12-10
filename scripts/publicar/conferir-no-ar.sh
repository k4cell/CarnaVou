#!/usr/bin/env bash
# Confere se o CarnaVou está no ar em cada endereço: a tela inicial abre, o número da versão vem no
# ngsw.json, um pedaço do mapa chega, e o correcoes.json e o assetlinks.json (do app Android) são JSON
# que vale. Cada endereço tem até 3
# tentativas, com 20 segundos entre elas, para um tropeço da rede não virar alarme.
#
# Uso: bash scripts/publicar/conferir-no-ar.sh ["Nome|https://endereço/" ...]
# Sem nada, confere os endereços de sempre. Sai com erro se algum estiver fora do ar; no GitHub, o
# monitor (.github/workflows/monitor.yml) roda este script e o GitHub manda e-mail quando ele falha.
set -u

if [ "$#" -gt 0 ]; then
  SITES=("$@")
else
  SITES=(
    "carnavou.app|https://carnavou.app/"
    "Workers da Cloudflare|https://carnavou.carnavou.workers.dev/"
    "Cloudflare Pages|https://carnavou-teste.pages.dev/"
  )
fi
TENTATIVAS=${TENTATIVAS:-3}
ESPERA=${ESPERA:-20}
PEDACO_DO_MAPA="mapa/pedacos/14/6068/9286.pbf"
PASTA=$(mktemp -d)
trap 'rm -rf "$PASTA"' EXIT

# Baixa um endereço para um arquivo e diz o status (000 quando nem chegou resposta).
baixar() {
  curl -sS -L --max-time 20 -o "$2" -w '%{http_code}' "$1" 2>/dev/null || echo 000
}

# O número da versão de dentro do ngsw.json (vazio se o arquivo não for o que se espera).
versao_de() {
  node -e 'try { const d = JSON.parse(require("fs").readFileSync(process.argv[1], "utf8")); console.log(d.appData?.versao ?? "") } catch { console.log("") }' "$1"
}

json_vale() {
  node -e 'try { JSON.parse(require("fs").readFileSync(process.argv[1], "utf8")) } catch { process.exit(1) }' "$1"
}

# Uma tentativa num endereço: imprime os problemas, um por linha (nada quando está tudo certo).
conferir_uma_vez() {
  local base=$1
  [ "$(baixar "$base" "$PASTA/inicio")" = 200 ] && grep -q '<title>' "$PASTA/inicio" \
    || echo "a tela inicial não abriu"
  if [ "$(baixar "${base}ngsw.json" "$PASTA/ngsw.json")" = 200 ] && [ -n "$(versao_de "$PASTA/ngsw.json")" ]; then
    :
  else
    echo "o ngsw.json não veio ou não tem o número da versão"
  fi
  [ "$(baixar "${base}${PEDACO_DO_MAPA}" "$PASTA/pedaco")" = 200 ] && [ -s "$PASTA/pedaco" ] \
    || echo "o pedaço do mapa não chegou"
  [ "$(baixar "${base}correcoes.json" "$PASTA/correcoes.json")" = 200 ] && json_vale "$PASTA/correcoes.json" \
    || echo "o correcoes.json não veio ou não é um JSON que vale"
  # Sem ele, o app Android abre o site com a barra do navegador.
  [ "$(baixar "${base}.well-known/assetlinks.json" "$PASTA/assetlinks.json")" = 200 ] && json_vale "$PASTA/assetlinks.json" \
    || echo "o .well-known/assetlinks.json (do app Android) não veio ou não é um JSON que vale"
}

resumo="| Endereço | Situação |\n|---|---|\n"
fora=0
for site in "${SITES[@]}"; do
  nome=${site%%|*}
  base=${site#*|}
  for tentativa in $(seq 1 "$TENTATIVAS"); do
    problemas=$(conferir_uma_vez "$base")
    [ -z "$problemas" ] && break
    [ "$tentativa" -lt "$TENTATIVAS" ] && sleep "$ESPERA"
  done
  if [ -z "$problemas" ]; then
    versao=$(versao_de "$PASTA/ngsw.json")
    echo "no ar: $nome ($base), versão $versao"
    resumo+="| $nome | no ar, versão $versao |\n"
  else
    fora=1
    echo "FORA DO AR: $nome ($base)"
    echo "$problemas" | sed 's/^/  - /'
    resumo+="| $nome | **fora do ar**: $(echo "$problemas" | paste -sd ';' - | sed 's/;/; /g') |\n"
  fi
done

if [ -n "${GITHUB_STEP_SUMMARY:-}" ]; then
  printf '%b' "$resumo" >> "$GITHUB_STEP_SUMMARY"
fi
exit "$fora"
