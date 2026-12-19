"""Baixa do OpenStreetMap (Overpass) as estações de metrô, trem e monotrilho da Grande SP, e o traçado das linhas.

Uso: python -I baixar_estacoes.py arquivo_de_saida.json

As estações vêm das próprias linhas (as relações route=subway, train e monorail): cada parada de
cada linha, com o nome e o lugar. As paradas com o mesmo nome a menos de JUNTAR metros viram uma
estação só, com todas as linhas que param ali (a Luz, por exemplo, tem quatro). É mais confiável que
as etiquetas das estações, que no OpenStreetMap de São Paulo vêm marcadas de muitos jeitos.

O traçado de cada linha são os trilhos de um sentido só (o mais comprido): cada sentido usa o seu trilho, e
desenhar os dois deixava a linha dupla. Os pedaços de trilho são emendados (sem emenda, a linha
transparente fica mais escura em cada junta) e simplificados (SIMPLIFICAR metros) para pesar pouco no
mapa, com a cor que o OpenStreetMap dá para a linha (a mais comum entre os sentidos).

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
# Quanto o traçado pode se afastar dos trilhos de verdade, em metros, para ter menos pontos.
SIMPLIFICAR = 5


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


def simplificar(linha, tolerancia=SIMPLIFICAR):
    """Douglas-Peucker: tira os pontos que ficam a menos de `tolerancia` metros do caminho."""
    if len(linha) < 3:
        return linha
    inicio, fim = linha[0], linha[-1]
    base = distancia_em_metros(inicio, fim)
    maior, indice = 0, 0
    for i in range(1, len(linha) - 1):
        if base == 0:
            d = distancia_em_metros(linha[i], inicio)
        else:
            # A distância do ponto até a reta entre o começo e o fim (área do triângulo / base).
            a, b, c = distancia_em_metros(inicio, linha[i]), distancia_em_metros(linha[i], fim), base
            semi = (a + b + c) / 2
            d = 2 * math.sqrt(max(semi * (semi - a) * (semi - b) * (semi - c), 0)) / base
        if d > maior:
            maior, indice = d, i
    if maior <= tolerancia:
        return [inicio, fim]
    return simplificar(linha[: indice + 1], tolerancia)[:-1] + simplificar(linha[indice:], tolerancia)


def emendar(pedacos):
    """Junta os pedaços que se tocam pela ponta (o fim de um é o começo do outro) em linhas mais compridas."""
    linhas = [list(p) for p in pedacos]
    juntou = True
    while juntou:
        juntou = False
        for i, a in enumerate(linhas):
            for j in range(i + 1, len(linhas)):
                b = linhas[j]
                if a[-1] == b[0]:
                    novo = a + b[1:]
                elif a[-1] == b[-1]:
                    novo = a + b[-2::-1]
                elif a[0] == b[-1]:
                    novo = b + a[1:]
                elif a[0] == b[0]:
                    novo = b[::-1] + a[1:]
                else:
                    continue
                linhas[i] = novo
                del linhas[j]
                juntou = True
                break
            if juntou:
                break
    return linhas


def comprimento(pontos):
    return sum(distancia_em_metros(a, b) for a, b in zip(pontos, pontos[1:]))


def nome_da_linha(rota):
    """"Linha 9 - Esmeralda: Varginha ⇒ Osasco" vira "Linha 9-Esmeralda"; o que não for linha, None."""
    achado = re.match(r"Linha (\d+)\s*[-–]\s*([A-Za-zÀ-ú]+)", rota.get("name", ""))
    return f"Linha {achado[1]}-{achado[2]}" if achado else None


if len(sys.argv) != 2:
    sys.exit("Uso: python -I baixar_estacoes.py arquivo_de_saida.json")
resposta = perguntar(
    f'[out:json][timeout:180][bbox:{CAIXA}];rel["route"~"^(subway|train|monorail)$"]->.linhas;'
    ".linhas out body;node(r.linhas);out;way(r.linhas);out geom;"
)
nos = {e["id"]: e for e in resposta["elements"] if e["type"] == "node"}
vias = {e["id"]: e for e in resposta["elements"] if e["type"] == "way"}
trilhos, cores = {}, {}  # linha -> [ids das vias de cada sentido], linha -> [cores dos sentidos]
paradas = []  # (nome, chave, [lng, lat], linha)
for rota in (e for e in resposta["elements"] if e["type"] == "relation"):
    linha = nome_da_linha(rota["tags"])
    if not linha:
        continue
    if rota["tags"].get("colour"):
        cores.setdefault(linha, []).append(rota["tags"]["colour"].upper())
    trilhos.setdefault(linha, []).append(
        [m["ref"] for m in rota["members"] if m["type"] == "way" and not m["role"].startswith("platform") and m["ref"] in vias]
    )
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
linhas = []
for linha in sorted(trilhos, key=numero):
    sentidos = []
    for ids in trilhos[linha]:
        pedacos = [[[round(p["lon"], 5), round(p["lat"], 5)] for p in vias[i].get("geometry", [])] for i in dict.fromkeys(ids)]
        sentidos.append([p for p in pedacos if len(p) > 1])
    um_sentido = max(sentidos, key=lambda pedacos: (sum(comprimento(p) for p in pedacos), -len(pedacos)))
    tracado = [simplificar(p) for p in emendar(um_sentido)]
    todas = cores.get(linha, [])
    cor = max(sorted(set(todas)), key=todas.count) if todas else None
    if not cor or not re.fullmatch(r"#[0-9A-F]{6}", cor):
        sys.exit(f"A {linha} está sem cor no OpenStreetMap ({cor}).")
    linhas.append({"linha": linha, "cor": cor, "tracado": tracado})
documento = {
    "fonte": "© OpenStreetMap contributors (ODbL), pela Overpass API: as paradas e os trilhos das linhas de metrô, trem e monotrilho",
    "baixado_em": datetime.date.today().isoformat(),
    "estacoes": saida,
    "linhas": linhas,
}
with open(sys.argv[1], "w", encoding="utf-8", newline="\n") as arquivo:
    # Uma estação ou um trecho de trilho por linha: dá para ler e não pesa tanto quanto com recuo em tudo.
    arquivo.write("{\n")
    arquivo.write(f' "fonte": {json.dumps(documento["fonte"], ensure_ascii=False)},\n')
    arquivo.write(f' "baixado_em": {json.dumps(documento["baixado_em"])},\n')
    arquivo.write(' "estacoes": [\n  ')
    arquivo.write(",\n  ".join(json.dumps(e, ensure_ascii=False, separators=(",", ":")) for e in saida))
    arquivo.write('\n ],\n "linhas": [\n')
    arquivo.write(",\n".join(
        f'  {{"linha":{json.dumps(l["linha"], ensure_ascii=False)},"cor":"{l["cor"]}","tracado":[\n   '
        + ",\n   ".join(json.dumps(t, separators=(",", ":")) for t in l["tracado"]) + "\n  ]}"
        for l in linhas
    ))
    arquivo.write("\n ]\n}")
    arquivo.write("\n")
print(len(saida), "estações;", len(linhas), "linhas;", sum(len(t) for l in linhas for t in l["tracado"]), "pontos de trilho")
