import { DOCUMENT } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, computed, effect, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';

import { Anuncio } from '../anuncios/anuncio';
import { CopiarLink } from '../copiar-link/copiar-link';
import { DadosAtualizados } from '../correcoes/dados-atualizados';
import { TipoDoSelo, desfileQueJaSaiu, diaIso, diaSeguinte, momentoDoBloco } from '../dados/agenda';
import { acharBloco, acharLocal } from '../dados/consultas';
import { faixaDoBloco } from '../dados/cores-dos-cartoes';
import { faixaDoLocal } from '../dados/cores';
import { estacoesPertoDoBloco } from '../dados/estacoes';
import { formatarHora, linhasDoHorario, partesDaData } from '../dados/formato';
import { itinerarioDoBloco } from '../dados/itinerario';
import { Atracao } from '../dados/tipos';
import { trajetoDoBloco } from '../dados/trajetos';
import { dadosDoEvento, textoDoScript } from '../divulgacao/dados-do-evento';
import { textoParaCompartilhar } from '../divulgacao/descricoes';
import { enderecoCompleto } from '../divulgacao/endereco-do-site';
import { LogoDoWhatsApp } from '../divulgacao/logo-do-whatsapp';
import { tempoAPe, textoDaDistancia } from '../localizacao/distancia';
import { Relogio } from '../relogio/relogio';
import { marcaDaLinha } from './marca-da-linha';

/** Um artista na linha do horário: o perfil no Instagram, se a gente souber, e o que vem depois ("A, B e C"). */
interface ArtistaNaLinha {
  nome: string;
  instagram: string | null;
  depois: string;
}

/** "A, B e C", com o Instagram de cada um. */
function juntarNomes(atracoes: Atracao[]): ArtistaNaLinha[] {
  return atracoes.map((atracao, i) => ({
    nome: atracao.nome,
    instagram: atracao.perfil ? `https://www.instagram.com/${atracao.perfil}/` : null,
    depois: i === atracoes.length - 1 ? '' : i === atracoes.length - 2 ? ' e ' : ', ',
  }));
}

/**
 * As atrações juntas por horário, com os nomes lado a lado: "11h30 · Zé Vaqueiro, Nattan e Xand
 * Avião". Quem não tem hora divulgada vem primeiro, sem hora; depois, do mais cedo para o mais
 * tarde. Dentro de cada horário fica a ordem dos dados (do mais famoso para o menos). A fonte não
 * diz a ordem de quem canta na mesma hora, então ela não é inventada.
 */
function atracoesPorHorario(atracoes: Atracao[]): { hora: string; nomes: ArtistaNaLinha[] }[] {
  const porHora = new Map<string, Atracao[]>();
  for (const atracao of atracoes) {
    const hora = atracao.inicio ?? '';
    porHora.set(hora, [...(porHora.get(hora) ?? []), atracao]);
  }
  return [...porHora]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([hora, nomes]) => ({ hora: hora ? formatarHora(hora) : '', nomes: juntarNomes(nomes) }));
}

@Component({
  selector: 'app-pagina-bloco',
  imports: [Anuncio, CopiarLink, DadosAtualizados, LogoDoWhatsApp, RouterLink],
  templateUrl: './pagina-bloco.html',
  styleUrl: './pagina-bloco.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  // A página inteira leva a cor do bloco (a do cartão dele na aba Blocos), e as atrações herdam essa cor na faixa.
  host: { '[attr.data-faixa]': 'faixa()' },
})
export class PaginaBloco {
  /** Vêm do endereço: /local/:local/:bloco */
  readonly local = input.required<string>();
  readonly bloco = input.required<string>();

  protected readonly faixa = computed(() => {
    const bloco = this.achado();
    return bloco ? faixaDoBloco(bloco) : faixaDoLocal(this.local());
  });

  protected readonly lugar = computed(() => acharLocal(this.local()));
  protected readonly achado = computed(() => acharBloco(this.local(), this.bloco()));

  private readonly relogio = inject(Relogio);

  /**
   * O app só mostra o presente e o futuro: nenhuma lista leva a um bloco de um dia que já passou.
   * Quem chega por um link antigo vê o aviso.
   */
  protected readonly jaPassou = computed(() => {
    const agora = this.relogio.agora();
    const bloco = this.achado();
    return !!agora && !!bloco && bloco.data < diaIso(agora);
  });

  /**
   * Em que pé o bloco está, como nos cartões das listas: rolando (o aviso vermelho ao lado do nome e o
   * horário em verde), ainda vai começar hoje (amarelo) ou já acabou hoje (cinza). Num outro dia, num
   * bloco cancelado ou antes de saber a hora, fica sem.
   */
  protected readonly situacao = computed<TipoDoSelo | null>(() => {
    const bloco = this.achado();
    const agora = this.relogio.agora();
    if (!bloco || !agora || bloco.cancelado || bloco.data !== diaIso(agora)) {
      return null;
    }
    const momento = momentoDoBloco(bloco, agora);
    return momento === 'rolando' ? 'agora' : momento === 'antes' ? 'em-breve' : 'acabou';
  });

  /** A hora do desfile, quando o bloco está rolando e o desfile já saiu (veja `desfileQueJaSaiu`). */
  protected readonly desfileSaiu = computed(() => {
    const bloco = this.achado();
    return bloco ? desfileQueJaSaiu(bloco, this.relogio.agora()) : null;
  });

  /**
   * O dia, em destaque ("Hoje", "Amanhã" ou a data curta, "Sáb, 14/2"), e as linhas do horário embaixo
   * (veja `linhasDoHorario`).
   */
  protected readonly horario = computed(() => {
    const bloco = this.achado();
    if (!bloco) {
      return undefined;
    }
    const agora = this.relogio.agora();
    const { semana } = partesDaData(bloco.data);
    const [, mes, dia] = bloco.data.split('-').map(Number);
    const dataDoBloco =
      agora && bloco.data === diaIso(agora)
        ? 'Hoje'
        : agora && bloco.data === diaIso(diaSeguinte(agora))
          ? 'Amanhã'
          : `${semana.charAt(0).toUpperCase()}${semana.slice(1)}, ${dia}/${mes}`;
    // O bloco cancelado não começou nem acabou: fica o horário que ele teria.
    const momento = bloco.cancelado ? 'antes' : momentoDoBloco(bloco, agora);
    return { dia: dataDoBloco, linhas: linhasDoHorario(bloco, momento) };
  });

  protected readonly resumo = computed(() => {
    const bloco = this.achado();
    if (!bloco) {
      return undefined;
    }
    const aproximado = !!trajetoDoBloco(bloco.id)?.aproximado;
    // Quando o ponto da concentração é aproximado, a distância também é.
    const cerca = aproximado ? 'cerca de ' : '';
    return {
      aproximado,
      atracoes: atracoesPorHorario(bloco.atracoes),
      estacoes: estacoesPertoDoBloco(bloco.id).map((estacao) => ({
        nome: estacao.nome,
        linhas: estacao.linhas.map((linha) => ({ nome: linha.nome, marca: marcaDaLinha(linha.nome, linha.cor) })),
        distancia: `${cerca}${textoDaDistancia(estacao.metros)}, ${tempoAPe(estacao.metros)}`,
      })),
    };
  });

  /**
   * Os artistas do bloco que têm o perfil do Instagram nos dados, do mais famoso para o menos: é lá
   * que costumam sair as novidades de quem toca. Só o link, sem copiar nada de lá.
   */
  constructor() {
    // Os dados do bloco como evento, para o Google: já saem no HTML da página pronta e acompanham as
    // correções (um bloco cancelado vira evento cancelado). Saem do HTML quando a página fecha.
    const documento = inject(DOCUMENT);
    // Na página pronta, o script já vem no HTML: o navegador reaproveita, sem duplicar.
    const script =
      documento.head.querySelector<HTMLScriptElement>('script#dados-do-evento') ?? documento.createElement('script');
    script.type = 'application/ld+json';
    script.id = 'dados-do-evento';
    effect(() => {
      const bloco = this.achado();
      if (!bloco) {
        script.remove();
        return;
      }
      script.textContent = textoDoScript(
        dadosDoEvento(bloco, this.lugar(), itinerarioDoBloco(bloco.id), trajetoDoBloco(bloco.id)),
      );
      if (!script.isConnected) {
        documento.head.appendChild(script);
      }
    });
    inject(DestroyRef).onDestroy(() => script.remove());
  }

  /** O texto que vai junto do link no WhatsApp e no menu de compartilhar. */
  protected readonly paraCompartilhar = computed(() => {
    const bloco = this.achado();
    return bloco ? textoParaCompartilhar(bloco, this.lugar()) : '';
  });

  /**
   * Abre o WhatsApp com o texto e o endereço oficial do bloco, para a pessoa escolher a conversa. É o
   * jeito que o rolê se combina no grupo.
   */
  protected readonly linkDoWhatsApp = computed(() => {
    const bloco = this.achado();
    if (!bloco) {
      return '';
    }
    const endereco = enderecoCompleto(`/local/${bloco.localId}/${bloco.id}`);
    return `https://wa.me/?text=${encodeURIComponent(`${this.paraCompartilhar()}\n${endereco}`)}`;
  });
}
