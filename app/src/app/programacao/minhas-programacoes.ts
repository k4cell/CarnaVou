import { DOCUMENT } from '@angular/common';
import { Injectable, computed, inject, signal } from '@angular/core';

import { acharBlocoPeloId } from '../dados/consultas';
import { Bloco } from '../dados/tipos';
import { TAMANHO_DO_NOME } from './programacao';

const CHAVE = 'carnavou.programacoes';
const NOME_PADRAO = 'Minha programação';

export interface Programacao {
  /** Zero enquanto a programação ainda não foi salva. */
  id: number;
  nome: string;
  /** Os ids dos blocos. */
  blocos: string[];
}

const NOVA: Programacao = { id: 0, nome: '', blocos: [] };

/** As abas de dentro da tela. */
export type AbaDaProgramacao = 'alta' | 'todos' | 'minhas';

/** O que veio do aparelho, conferido: os blocos que saíram da lista não contam mais. */
function conferir(guardada: unknown): Programacao | null {
  const { id, nome, blocos } = (guardada ?? {}) as Partial<Programacao>;
  if (!Array.isArray(blocos)) {
    return null;
  }
  const ids = blocos.flatMap((bloco) => {
    const achado = typeof bloco === 'string' ? acharBlocoPeloId(bloco) : undefined;
    return achado ? [achado.id] : [];
  });
  return {
    id: typeof id === 'number' ? id : 0,
    nome: typeof nome === 'string' ? nome.slice(0, TAMANHO_DO_NOME) : '',
    blocos: [...new Set(ids)],
  };
}

/**
 * As programações de quem usa: a que está sendo montada (o bilhete) e as salvas. Ficam só neste aparelho,
 * como os favoritos, e só são lidas depois da primeira pintura (`iniciar`).
 */
@Injectable({ providedIn: 'root' })
export class MinhasProgramacoes {
  private readonly janela = inject(DOCUMENT).defaultView;
  private iniciada = false;

  private readonly noBilhete = signal<Programacao>(NOVA);
  private readonly guardadas = signal<Programacao[]>([]);

  /** A programação que está sendo montada. */
  readonly bilhete = this.noBilhete.asReadonly();
  readonly blocosDoBilhete = computed(() => blocosDa(this.noBilhete()));
  readonly salvas = this.guardadas.asReadonly();

  /** A aba e a busca da tela: ficam aqui para continuarem valendo quando a pessoa abre um bloco e volta. */
  readonly aba = signal<AbaDaProgramacao>('alta');
  readonly busca = signal('');

  iniciar(): void {
    if (this.iniciada) {
      return;
    }
    this.iniciada = true;
    try {
      const guardado = JSON.parse(this.janela?.localStorage.getItem(CHAVE) ?? '{}') as Record<string, unknown> | null;
      this.noBilhete.set(conferir(guardado?.['bilhete']) ?? NOVA);
      const salvas = guardado?.['salvas'];
      this.guardadas.set(
        (Array.isArray(salvas) ? salvas : []).flatMap((salva) => {
          const programacao = conferir(salva);
          return programacao && programacao.id > 0 && programacao.blocos.length > 0 ? [programacao] : [];
        }),
      );
    } catch {
      // Sem acesso ao que fica guardado (navegação privada, por exemplo), vale só enquanto o app está aberto.
    }
  }

  tem(id: string): boolean {
    return this.noBilhete().blocos.includes(id);
  }

  /** Põe o bloco no bilhete ou, se ele já está, tira. */
  trocar(id: string): void {
    this.mudarOBilhete((bilhete) => ({
      ...bilhete,
      blocos: bilhete.blocos.includes(id) ? bilhete.blocos.filter((outro) => outro !== id) : [...bilhete.blocos, id],
    }));
  }

  darNome(nome: string): void {
    this.mudarOBilhete((bilhete) => ({ ...bilhete, nome: nome.slice(0, TAMANHO_DO_NOME) }));
  }

  /** Esvazia o bilhete. A programação salva que estava sendo mudada continua como era. */
  limpar(): void {
    this.mudarOBilhete(() => NOVA);
  }

  /** Salva o bilhete (uma nova ou por cima da que estava sendo mudada) e o deixa vazio, para a próxima. */
  salvar(): void {
    const { id, nome, blocos } = this.noBilhete();
    if (blocos.length === 0) {
      return;
    }
    const salva = this.guardadas().some((outra) => outra.id === id);
    if (salva) {
      const comNome = nome.trim() || this.nomeLivre();
      this.guardadas.update((salvas) => salvas.map((outra) => (outra.id === id ? { id, nome: comNome, blocos } : outra)));
    } else {
      this.acrescentar(nome, blocos);
    }
    this.limpar();
  }

  /** Guarda uma programação pronta, como a que chegou por um link. */
  guardar(nome: string, blocos: string[]): void {
    this.acrescentar(nome, blocos);
    this.gravar();
  }

  /** Leva uma salva para o bilhete, para mudar. O que estava no bilhete é salvo antes, para não se perder. */
  mudar(id: number): void {
    const salva = this.guardadas().find((outra) => outra.id === id);
    if (!salva || this.noBilhete().id === id) {
      return;
    }
    this.salvar();
    this.mudarOBilhete(() => salva);
  }

  apagar(id: number): void {
    this.guardadas.update((salvas) => salvas.filter((salva) => salva.id !== id));
    if (this.noBilhete().id === id) {
      this.noBilhete.set(NOVA);
    }
    this.gravar();
  }

  private acrescentar(nome: string, blocos: string[]): void {
    const id = Math.max(0, ...this.guardadas().map((salva) => salva.id)) + 1;
    // A mais nova vem primeiro.
    this.guardadas.update((salvas) => [{ id, nome: nome.trim() || this.nomeLivre(), blocos: [...blocos] }, ...salvas]);
  }

  /** "Minha programação", "Minha programação 2"… */
  private nomeLivre(): string {
    const nomes = new Set(this.guardadas().map((salva) => salva.nome));
    let nome = NOME_PADRAO;
    for (let numero = 2; nomes.has(nome); numero++) {
      nome = `${NOME_PADRAO} ${numero}`;
    }
    return nome;
  }

  private mudarOBilhete(mudanca: (bilhete: Programacao) => Programacao): void {
    this.noBilhete.update(mudanca);
    this.gravar();
  }

  private gravar(): void {
    try {
      this.janela?.localStorage.setItem(
        CHAVE,
        JSON.stringify({ bilhete: this.noBilhete(), salvas: this.guardadas() }),
      );
    } catch {
      // Sem espaço ou sem acesso: continua valendo enquanto o app estiver aberto.
    }
  }
}

/** Os blocos de uma programação, com as correções de última hora. */
export function blocosDa(programacao: Programacao): Bloco[] {
  return programacao.blocos.flatMap((id) => acharBlocoPeloId(id) ?? []);
}
