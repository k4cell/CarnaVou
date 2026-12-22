import { TestBed } from '@angular/core/testing';

import arquivoDeCorrecoes from '../../../public/correcoes.json';
import metroETrem from '../../../public/mapa/metro-e-trem.json';
import { linksQueNaoExistem } from '../guia/links-do-guia';
import { estaNaGrandeSP } from '../mapa/limites';
import { codigoDoBloco } from '../programacao/programacao';
import { PROGRAMACOES_PRONTAS } from '../programacao/prontas';
import { BLOCOS } from './blocos';
import { FAMA_DO_MEGABLOCO, blocosDoLocal, famaDoBloco } from './consultas';
import { problemasDoArquivo } from './correcoes';
import { ESTACOES, ESTACOES_DO_BLOCO } from './estacoes-dos-blocos';
import { itinerarioDoBloco } from './itinerario';
import { LOCAIS } from './locais';
import { trajetoDoBloco } from './trajetos';

/**
 * Confere os dados que vão para o ar, de qualquer ano. Este é o único teste que olha os dados de
 * verdade (os outros usam a cópia congelada de 2026), e a publicação só segue se ele passar.
 * Roda com `ng test --no-watch --configuration dados-reais`.
 */
describe('os dados que vão para o ar', () => {
  it('o arquivo de correções está certo', () => {
    expect(problemasDoArquivo(arquivoDeCorrecoes)).toEqual([]);
  });

  it('as estações perto de cada bloco estão certas', () => {
    const ids = new Set(BLOCOS.map((bloco) => bloco.id));
    const problemas: string[] = [];
    for (const [id, perto] of Object.entries(ESTACOES_DO_BLOCO)) {
      if (!ids.has(id)) {
        problemas.push(`${id}: não é um bloco dos dados`);
      }
      if (!trajetoDoBloco(id)) {
        problemas.push(`${id}: tem estação, mas não tem ponto no mapa`);
      }
      if (perto.length === 0 || perto.length > 2) {
        problemas.push(`${id}: ${perto.length} estações`);
      }
      perto.forEach(([indice, metros], i) => {
        if (!ESTACOES[indice]) {
          problemas.push(`${id}: estação ${indice} não existe`);
        }
        if (metros < 0 || metros > 1500 || (i > 0 && metros < perto[i - 1][1])) {
          problemas.push(`${id}: distância fora da ordem ou longe demais (${metros} m)`);
        }
      });
    }
    for (const [nome, linhas] of ESTACOES) {
      if (!nome.trim() || linhas.length === 0 || linhas.some((linha) => !/^Linha \d+-\p{L}+$/u.test(linha))) {
        problemas.push(`estação com nome ou linha estranha: ${nome} (${linhas.join(', ')})`);
      }
    }
    expect(problemas).toEqual([]);
    // Quase todo bloco do centro tem metrô perto: se muitos ficarem sem, a lista das estações veio errada.
    expect(Object.keys(ESTACOES_DO_BLOCO).length).toBeGreaterThan(BLOCOS.filter((bloco) => trajetoDoBloco(bloco.id)).length / 2);
  });

  it('o mapa tem as linhas de metrô e trem, cada uma com a cor dela, e as mesmas estações da página do bloco', () => {
    const pecas = metroETrem.features as { properties: Record<string, unknown>; geometry: { type: string } }[];
    const linhas = pecas.filter((peca) => 'linha' in peca.properties);
    const estacoes = pecas.filter((peca) => 'nome' in peca.properties);
    expect(linhas.length).toBeGreaterThanOrEqual(10);
    expect(estacoes.length).toBeGreaterThan(100);
    for (const peca of pecas) {
      expect(String(peca.properties['cor'])).toMatch(/^#[0-9A-F]{6}$/);
    }
    expect(linhas.every((peca) => peca.geometry.type === 'MultiLineString')).toBe(true);
    // O lado, para as linhas que dividem o mesmo caminho ficarem uma rente à outra.
    expect(linhas.every((peca) => Number.isInteger(peca.properties['lado']))).toBe(true);
    const nomes = new Set(estacoes.map((peca) => peca.properties['nome']));
    expect(ESTACOES.map(([nome]) => nome).filter((nome) => !nomes.has(nome))).toEqual([]);
  });

  // Quando os dados de um ano novo entram, um lugar citado no guia pode sumir: aí o texto precisa mudar.
  it('os links do guia levam a lugares que existem nos dados', () => {
    expect(linksQueNaoExistem()).toEqual([]);
  });

  describe('os lugares', () => {
    it('não repetem o id', () => {
      const ids = LOCAIS.map((local) => local.id);
      expect(ids.length).toBeGreaterThan(3);
      expect(new Set(ids).size).toBe(ids.length);
    });

    it('todo lugar tem pelo menos um bloco', () => {
      const comBloco = new Set(BLOCOS.map((bloco) => bloco.localId));
      expect(LOCAIS.filter((local) => !comBloco.has(local.id))).toEqual([]);
    });

    it('vêm em ordem, dos que têm os artistas mais famosos para os menos', () => {
      const fama = LOCAIS.map((local) => blocosDoLocal(local.id).reduce((soma, bloco) => soma + famaDoBloco(bloco), 0));
      expect(fama).toEqual([...fama].sort((a, b) => b - a));
    });
  });

  describe('os blocos', () => {
    it('não repetem o id', () => {
      const ids = BLOCOS.map((bloco) => bloco.id);
      expect(ids.length).toBeGreaterThan(50);
      expect(new Set(ids).size).toBe(ids.length);
    });

    it('têm a data no id, para o endereço não mudar quando a lista for corrigida', () => {
      const semData = BLOCOS.filter((bloco) => {
        const [, mes, dia] = bloco.data.split('-');
        return !bloco.id.includes(`-${dia}-${mes}`);
      });
      expect(semData.map((bloco) => bloco.id)).toEqual([]);
    });

    it('todo bloco aponta para um lugar que existe', () => {
      const ids = new Set(LOCAIS.map((local) => local.id));
      expect(BLOCOS.filter((bloco) => !ids.has(bloco.localId)).map((bloco) => bloco.id)).toEqual([]);
    });

    it('são todos de um ano só, na época do carnaval (janeiro a março)', () => {
      expect(new Set(BLOCOS.map((bloco) => bloco.data.slice(0, 4))).size).toBe(1);
      expect(BLOCOS.filter((bloco) => !/^\d{4}-0[123]-\d{2}$/.test(bloco.data)).map((bloco) => bloco.id)).toEqual([]);
    });

    it('escrevem toda hora no formato HH:mm', () => {
      const formato = /^\d{2}:\d{2}$/;
      const comHoraErrada = BLOCOS.filter((bloco) =>
        [
          bloco.inicio,
          ...(bloco.desfile ? [bloco.desfile] : []),
          ...(bloco.fim ? [bloco.fim] : []),
          ...bloco.atracoes.flatMap((atracao) => (atracao.inicio ? [atracao.inicio] : [])),
        ].some((hora) => !formato.test(hora)),
      );
      expect(comHoraErrada.map((bloco) => bloco.id)).toEqual([]);
    });

    it('concentram, desfilam e terminam nessa ordem (ou terminam à meia-noite)', () => {
      for (const bloco of BLOCOS) {
        expect(bloco.desfile! >= bloco.inicio, bloco.id).toBe(true);
        expect(bloco.fim! > bloco.desfile! || bloco.fim === '00:00', bloco.id).toBe(true);
      }
    });

    it('têm o itinerário oficial em texto', () => {
      expect(BLOCOS.filter((bloco) => (itinerarioDoBloco(bloco.id) ?? '').length <= 2).map((bloco) => bloco.id)).toEqual([]);
    });

    it('têm artista divulgado em pelo menos alguns', () => {
      expect(BLOCOS.filter((bloco) => bloco.atracoes.length > 0).length).toBeGreaterThan(10);
    });

    it('não deixam um megabloco lá embaixo na ordem por fama', () => {
      const megablocos = BLOCOS.filter((bloco) => bloco.megabloco);
      expect(megablocos.filter((bloco) => famaDoBloco(bloco) < FAMA_DO_MEGABLOCO).map((bloco) => bloco.id)).toEqual([]);
    });

    it('as programações prontas têm blocos dos dados, do mesmo dia, em ordem de horário', () => {
      const porId = new Map(BLOCOS.map((bloco) => [bloco.id, bloco]));
      const problemas = TestBed.inject(PROGRAMACOES_PRONTAS).flatMap((pronta) => {
        const blocos = pronta.blocos.map((id) => porId.get(id));
        if (blocos.length < 2 || blocos.some((bloco) => !bloco)) {
          return [`${pronta.id}: precisa de dois blocos ou mais, todos dos dados`];
        }
        const emOrdem = blocos.every((bloco, i) => i === 0 || (bloco!.data === blocos[0]!.data && bloco!.inicio > blocos[i - 1]!.inicio));
        return emOrdem ? [] : [`${pronta.id}: os blocos têm que ser do mesmo dia, em ordem de horário`];
      });
      expect(problemas).toEqual([]);
    });

    it('têm um código só para cada bloco, no link da programação', () => {
      expect(new Set(BLOCOS.map(codigoDoBloco)).size).toBe(BLOCOS.length);
    });

    it('têm blocos em alta, para a aba Programação, todos com ponto no mapa', () => {
      const emAlta = BLOCOS.filter((bloco) => bloco.emAlta);
      expect(emAlta.length).toBeGreaterThan(5);
      expect(emAlta.filter((bloco) => !trajetoDoBloco(bloco.id)).map((bloco) => bloco.id)).toEqual([]);
    });

    it('escrevem o perfil do Instagram dos artistas só com letras, números, ponto e sublinhado', () => {
      const perfis = BLOCOS.flatMap((bloco) => bloco.atracoes.map((atracao) => atracao.perfil ?? ''));
      expect(perfis.filter((perfil) => perfil !== '' && !/^[A-Za-z0-9._]{1,30}$/.test(perfil))).toEqual([]);
    });
  });

  describe('os pontos e as linhas', () => {
    const comPonto = BLOCOS.filter((bloco) => trajetoDoBloco(bloco.id));

    it('põem a grande maioria dos blocos no mapa', () => {
      expect(comPonto.length / BLOCOS.length).toBeGreaterThan(0.8);
    });

    it('ficam todos na Grande São Paulo', () => {
      for (const bloco of comPonto) {
        const trajeto = trajetoDoBloco(bloco.id)!;
        for (const [lng, lat] of [trajeto.inicio, ...(trajeto.linha ?? [])]) {
          expect(estaNaGrandeSP(lat, lng), bloco.id).toBe(true);
        }
      }
    });

    it('começam a linha no ponto da concentração', () => {
      for (const bloco of comPonto) {
        const { inicio, linha } = trajetoDoBloco(bloco.id)!;
        if (linha) {
          expect(linha[0], bloco.id).toEqual(inicio);
          expect(linha.length, bloco.id).toBeGreaterThanOrEqual(2);
        }
      }
    });

    it('todo bloco no mapa tem o número do ponto de saída, que junta os blocos do mesmo lugar', () => {
      expect(comPonto.filter((bloco) => bloco.ponto === undefined).map((bloco) => bloco.id)).toEqual([]);
    });
  });
});
