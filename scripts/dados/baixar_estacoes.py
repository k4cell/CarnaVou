"""Baixa do OpenStreetMap (Overpass) as estações de metrô, trem e monotrilho da Grande SP, com as linhas.

Uso: python -I baixar_estacoes.py arquivo_de_saida.json

As estações vêm das próprias linhas (as relações route=subway, train e monorail): cada parada de
cada linha, com o nome e o lugar. As paradas com o mesmo nome a menos de JUNTAR metros viram uma
estação só, com todas as linhas que param ali (a Luz, por exemplo, tem quatro). É mais confiável que
as etiquetas das estações, que no OpenStreetMap de São Paulo vêm marcadas de muitos jeitos.

Só entram as linhas que têm número ("Linha 9 - Esmeralda"): os expressos usam as mesmas estações. A
data em que cada linha nova abriu fica em inauguracao-das-linhas.json, que o gerar_dados.py usa para
deixar de fora as estações que ainda não existiam no carnaval daquele ano.
"""

import datetime
import json
import math
import re
import sys
import time
import unicodedata
import urllib.parse
import urllib.request

SERVIDOR = "https://overpass-api.de/api/interpreter"
QUEM_PEDE = {"User-Agent": "CarnaVou (https://github.com/k4cell/CarnaVou)"}
# A cidade de São Paulo e as vizinhas, sem chegar à Baixada Santista.
CAIXA = "-23.85,-46.86,-23.33,-46.33"
# Paradas com o mesmo nome a menos disso são a mesma estação (as duas plataformas, ou duas linhas).
JUNTAR = 800


def perguntar(consulta):
    for tentativa in range(6):
        try:
            dados = urllib.parse.urlencode({"data": consulta}).encode()
            pedido = urllib.request.Request(SERVIDOR, data=dados, headers=QUEM_PEDE)
            with urllib.request.urlopen(pedido, timeout=300) as resposta:
                return json.load(resposta)
        except Exception as erro:  # servidor ocupado: espera e tenta de novo
            print("   tentativa", tentativa + 1, "falhou:", erro, flush=True)
            time.sleep(30 * (tentativa + 1))
    raise RuntimeError("o Overpass não respondeu")


def chave(nome):
    """O nome sem acento, sem "Estação" e sem os espaços em volta dos traços, para comparar."""
    texto = unicodedata.normalize("NFKD", nome).encode("ascii", "ignore").decode().lower()
    texto = re.sub(r"^estacao (de metro )?", "", texto)
    return re.sub(r"[\s\-–•]+", " ", texto).strip()


def limpar(nome):
    """"Palmeiras - Barra Funda" e "Palmeiras-Barra Funda" ficam iguais; sai o "(Linha 7)"."""
    nome = re.sub(r"^Estação (de Metrô )?", "", nome.strip())
    nome = re.sub(r"\s*\(Linha \d+\)$", "", nome)
    return re.sub(r"\s*[-–•]\s*", "-", nome)


def distancia_em_metros(a, b):
    x = (a[0] - b[0]) * math.cos(math.radians(a[1])) * 111320
    y = (a[1] - b[1]) * 110540
    return math.hypot(x, y)


def nome_da_linha(rota):
    """"Linha 9 - Esmeralda: Varginha ⇒ Osasco" vira "Linha 9-Esmeralda"; o que não for linha, None."""
    achado = re.match(r"Linha (\d+)\s*[-–]\s*([A-Za-zÀ-ú]+)", rota.get("name", ""))
    return f"Linha {achado[1]}-{achado[2]}" if achado else None


if len(sys.argv) != 2:
    sys.exit("Uso: python -I baixar_estacoes.py arquivo_de_saida.json")
resposta = perguntar(
    f'[out:json][timeout:180][bbox:{CAIXA}];rel["route"~"^(subway|train|monorail)$"]->.linhas;'
    ".linhas out body;node(r.linhas);out;"
)
nos = {e["id"]: e for e in resposta["elements"] if e["type"] == "node"}
paradas = []  # (nome, chave, [lng, lat], linha)
for rota in (e for e in resposta["elements"] if e["type"] == "relation"):
    linha = nome_da_linha(rota["tags"])
    if not linha:
        continue
    for membro in rota["members"]:
        no = nos.get(membro["ref"]) if membro["type"] == "node" and membro["role"].startswith("stop") else None
        if no and no.get("tags", {}).get("name"):
            nome = no["tags"]["name"]
            paradas.append((limpar(nome), chave(nome), [no["lon"], no["lat"]], linha))

estacoes = []  # cada uma: {"chave", "nomes": [...], "pontos": [...], "linhas": set()}
for nome, ch, ponto, linha in paradas:
    estacao = next(
        (e for e in estacoes if e["chave"] == ch and min(distancia_em_metros(ponto, p) for p in e["pontos"]) <= JUNTAR),
        None,
    )
    if estacao is None:
        estacao = {"chave": ch, "nomes": [], "pontos": [], "linhas": set()}
        estacoes.append(estacao)
    estacao["nomes"].append(nome)
    estacao["pontos"].append(ponto)
    estacao["linhas"].add(linha)


def numero(linha):
    return int(re.search(r"\d+", linha)[0])


saida = []
for estacao in estacoes:
    pontos = estacao["pontos"]
    saida.append({
        # O nome escrito do jeito mais comum entre as paradas.
        "nome": max(set(estacao["nomes"]), key=lambda n: (estacao["nomes"].count(n), n)),
        "linhas": sorted(estacao["linhas"], key=numero),
        "ponto": [round(sum(p[0] for p in pontos) / len(pontos), 5), round(sum(p[1] for p in pontos) / len(pontos), 5)],
    })
saida.sort(key=lambda e: (chave(e["nome"]), e["ponto"]))
documento = {
    "fonte": "© OpenStreetMap contributors (ODbL), pela Overpass API: as paradas das linhas de metrô, trem e monotrilho",
    "baixado_em": datetime.date.today().isoformat(),
    "estacoes": saida,
}
with open(sys.argv[1], "w", encoding="utf-8", newline="\n") as arquivo:
    json.dump(documento, arquivo, ensure_ascii=False, indent=1)
    arquivo.write("\n")
print(len(saida), "estações;", len({l for e in saida for l in e["linhas"]}), "linhas")
