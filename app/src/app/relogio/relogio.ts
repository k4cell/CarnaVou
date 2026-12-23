import { DOCUMENT } from '@angular/common';
import { DestroyRef, Injectable, InjectionToken, inject, signal } from '@angular/core';

import { DIA_DE_DEMONSTRACAO } from '../dados/data-de-demonstracao';

const FORMATO_DA_DATA = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2}))?$/;

/** O carnaval é em São Paulo: o dia e a hora do app são sempre os de lá, seja qual for o fuso do celular. */
const FUSO_DO_CARNAVAL = 'America/Sao_Paulo';

let partesEmSaoPaulo: Intl.DateTimeFormat | undefined;

/**
 * O dia e a hora de São Paulo num instante. Volta uma data cujo dia e hora "do aparelho" (getDate,
 * getHours…) são os de São Paulo: assim o resto do app compara datas sem pensar em fuso, como se o
 * celular estivesse lá. Quem viaja com o fuso de outro lugar continua vendo o horário dos blocos.
 */
export function horaDeSaoPaulo(instante: Date): Date {
  partesEmSaoPaulo ??= new Intl.DateTimeFormat('en-US', {
    timeZone: FUSO_DO_CARNAVAL,
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    hour: 'numeric',
    minute: 'numeric',
    second: 'numeric',
    hourCycle: 'h23',
  });
  const partes = Object.fromEntries(partesEmSaoPaulo.formatToParts(instante).map(({ type, value }) => [type, Number(value)]));
  return new Date(partes['year'], partes['month'] - 1, partes['day'], partes['hour'], partes['minute'], partes['second']);
}

/**
 * Quanto o relógio do celular pode errar sem o app corrigir. Abaixo disso, a diferença é só o tempo do pedido
 * (o cabeçalho Date tem a precisão de um segundo).
 */
const ERRO_TOLERADO = 15 * 60_000;

/** O "hoje" de demonstração, quando os dados pedem um. Nulo: vale o relógio de verdade. */
export const DATA_DE_DEMONSTRACAO = new InjectionToken<Date | null>('DATA_DE_DEMONSTRACAO', {
  providedIn: 'root',
  factory: () => DIA_DE_DEMONSTRACAO,
});

/**
 * `?hoje=relogio` usa o relógio de verdade mesmo quando existe a data de demonstração (é o que o teste no
 * navegador usa para a virada do dia).
 */
export const RELOGIO_DE_VERDADE = 'relogio';

/**
 * Lê "2026-02-14" ou "2026-02-14T14:00". Sem hora, vale meio-dia.
 * Volta undefined quando o texto não é uma data de verdade (por exemplo, 2026-02-31).
 */
export function lerDataDeTeste(texto: string | null): Date | undefined {
  const partes = texto ? FORMATO_DA_DATA.exec(texto.trim()) : null;
  if (!partes) {
    return undefined;
  }
  const [, ano, mes, dia, hora = '12', minuto = '00'] = partes;
  const data = new Date(Number(ano), Number(mes) - 1, Number(dia), Number(hora), Number(minuto));

  const confere =
    data.getFullYear() === Number(ano) &&
    data.getMonth() === Number(mes) - 1 &&
    data.getDate() === Number(dia) &&
    data.getHours() === Number(hora) &&
    data.getMinutes() === Number(minuto);
  return confere ? data : undefined;
}

/**
 * Sabe que dia e hora são "agora".
 * Ordem: 1) a data do endereço, como `?hoje=2026-02-14T14:00`; 2) o "hoje" de demonstração
 * dos dados, quando existe um (menos com `?hoje=relogio`); 3) o relógio do
 * celular, na hora de São Paulo (acertado pela hora do site quando o celular está muito errado). Nos dois
 * primeiros casos "agora" fica parado e a tela avisa que é uma data de teste. A data de teste já é a hora de
 * São Paulo.
 */
@Injectable({ providedIn: 'root' })
export class Relogio {
  private readonly destruicao = inject(DestroyRef);
  private readonly documento = inject(DOCUMENT);
  private readonly demonstracao = inject(DATA_DE_DEMONSTRACAO);
  private readonly dataAtual = signal<Date | null>(null);
  private readonly dataDeTeste = signal(false);
  private iniciado = false;
  /** O que somar à hora do celular quando ela está muito errada (veja `acertarPeloSite`). */
  private correcao = 0;
  /** Acerta "agora" pelo relógio do celular. Existe quando ele está ligado. */
  private acertar: (() => void) | null = null;

  /** Nulo no servidor e antes da primeira pintura, quando ainda não dá para saber. */
  readonly agora = this.dataAtual.asReadonly();
  /** Verdadeiro quando "agora" não vem do relógio do celular. */
  readonly simulado = this.dataDeTeste.asReadonly();

  /** Roda uma vez, no navegador, olhando o endereço com que o site foi aberto. */
  iniciar(busca: string): void {
    if (this.iniciado) {
      return;
    }
    this.iniciado = true;

    const pedido = new URLSearchParams(busca).get('hoje');
    const doEndereco = lerDataDeTeste(pedido);
    if (doEndereco) {
      this.definir(doEndereco, true);
      return;
    }
    if (this.demonstracao && pedido !== RELOGIO_DE_VERDADE) {
      this.definir(new Date(this.demonstracao), true);
      return;
    }
    this.ligarORelogioDoCelular();
  }

  /** Deixa a data de teste e passa a usar o relógio do celular (o "Voltar para hoje" do aviso de teste). */
  voltarParaHoje(): void {
    if (this.dataDeTeste()) {
      this.ligarORelogioDoCelular();
    }
  }

  /**
   * A hora do site, tirada do cabeçalho Date de uma resposta, e o instante (do celular) em que ela chegou.
   * Quando o relógio do celular está errado em mais de 15 minutos, o app passa a usar a hora do site: senão o
   * "Rolando agora" e as abas Hoje e Amanhã ficariam todos errados. Não vale para a data de teste.
   */
  acertarPeloSite(horaDoSite: Date, chegouEm: number): void {
    const diferenca = horaDoSite.getTime() - chegouEm;
    if (Number.isNaN(diferenca)) {
      return;
    }
    this.correcao = Math.abs(diferenca) > ERRO_TOLERADO ? diferenca : 0;
    if (!this.dataDeTeste()) {
      this.acertar?.();
    }
  }

  private ligarORelogioDoCelular(): void {
    if (this.acertar) {
      return;
    }
    const acertar = () => this.definir(horaDeSaoPaulo(new Date(Date.now() + this.correcao)));
    this.acertar = acertar;
    acertar();
    // Atualiza a cada minuto, para o "Rolando agora" aparecer na hora certa com o site aberto.
    const intervalo = setInterval(acertar, 60_000);
    // Com o app em segundo plano, o celular segura o intervalo (às vezes por horas): a hora se acerta
    // assim que a tela volta.
    const aoVoltar = () => {
      if (this.documento.visibilityState === 'visible') {
        acertar();
      }
    };
    this.documento.addEventListener('visibilitychange', aoVoltar);
    this.destruicao.onDestroy(() => {
      clearInterval(intervalo);
      this.documento.removeEventListener('visibilitychange', aoVoltar);
    });
  }

  definir(data: Date, simulado = false): void {
    this.dataAtual.set(data);
    this.dataDeTeste.set(simulado);
  }
}
