import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { Router } from '@angular/router';

import { diaIso, horaIso } from '../dados/agenda';
import { BLOCOS } from '../dados/blocos';
import { dataPorExtenso, formatarHora } from '../dados/formato';
import { Relogio } from '../relogio/relogio';

/** O ano dos blocos, tirado dos próprios dados. */
const ANO_DOS_DADOS = BLOCOS[0]?.data.slice(0, 4) ?? '';

/**
 * O aviso de que "hoje" não vem do relógio do celular (o `?hoje=` do endereço ou a data de demonstração):
 * "Carnaval 2027 como se hoje fosse sáb, 6/2, 14h", numa linha fina no cabeçalho, em todas as páginas. Com
 * o relógio de verdade, não aparece.
 */
@Component({
  selector: 'app-aviso-de-teste',
  template: `@if (dataDeTeste(); as data) {<p class="aviso">
    <span class="texto"><span class="selo-do-ano">Carnaval {{ ano }}</span><span class="data"> como se hoje fosse {{ data }}</span></span>
    <!-- Para quem chegou por um link de teste sem saber: volta para a data de verdade, sem recarregar. -->
    <button type="button" class="voltar-para-hoje" (click)="voltarParaHoje()">Voltar para hoje</button>
  </p>}`,
  styles: `
    .aviso {
      display: flex;
      gap: 8px;
      align-items: center;
      margin: 0;
      font-size: var(--letra-pequena);
      line-height: 24px;
    }

    .texto {
      flex: 1;
      min-width: 0;
      overflow: hidden;
      white-space: nowrap;
      text-overflow: ellipsis;
    }

    .voltar-para-hoje {
      flex: none;
      min-height: 24px;
      padding: 0;
      border: 0;
      background: none;
      color: inherit;
      font: inherit;
      font-weight: 700;
      text-decoration: underline;
      cursor: pointer;
    }

    // Amarelo só como fundo, com texto escuro.
    .selo-do-ano {
      margin-right: 4px;
      padding: 1px 6px;
      border-radius: var(--canto-pequeno);
      background: var(--amarelo);
      color: var(--texto);
      font-size: var(--letra-miuda);
      font-weight: 800;
      text-transform: uppercase;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AvisoDeTeste {
  private readonly relogio = inject(Relogio);
  private readonly router = inject(Router);

  protected readonly ano = ANO_DOS_DADOS;

  /**
   * "sáb, 7/2, 12h": só aparece quando a data não vem do relógio do celular. O ano fica à vista no
   * selo, para ninguém achar que é o carnaval que vem.
   */
  protected readonly dataDeTeste = computed(() => {
    const agora = this.relogio.agora();
    if (!agora || !this.relogio.simulado()) {
      return '';
    }
    const semana = dataPorExtenso(diaIso(agora)).split(',')[0].slice(0, 3).toLowerCase();
    return `${semana}, ${agora.getDate()}/${agora.getMonth() + 1}, ${formatarHora(horaIso(agora))}`;
  });

  /** Passa a usar o relógio do celular e tira o `?hoje=` do endereço, para ele não ir junto num link. */
  protected voltarParaHoje(): void {
    this.relogio.voltarParaHoje();
    void this.router.navigate([], { queryParams: { hoje: null }, queryParamsHandling: 'merge', replaceUrl: true });
  }
}
