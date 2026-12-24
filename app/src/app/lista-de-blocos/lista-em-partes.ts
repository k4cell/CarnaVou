import { Injectable, InjectionToken, inject } from '@angular/core';

/**
 * Na primeira abertura do app, a aba Blocos monta primeiro os cartões do alto e o resto logo depois, em
 * partes: num celular fraco, montar a lista inteira de uma vez segura a tela por mais de um segundo. Só
 * o app liga (app.config.ts); nos testes, a lista vem inteira.
 */
export const LISTA_EM_PARTES = new InjectionToken<boolean>('LISTA_EM_PARTES', { factory: () => false });

/** Lembra se a lista em partes já foi usada: ela vale só na primeira vez que a aba Blocos abre. */
@Injectable({ providedIn: 'root' })
export class ListaEmPartes {
  private readonly ligada = inject(LISTA_EM_PARTES);
  private usada = false;

  /** Verdadeiro só na primeira vez (ao voltar para a aba, a lista vem inteira, no mesmo ponto). */
  usarAgora(): boolean {
    if (!this.ligada || this.usada) {
      return false;
    }
    this.usada = true;
    return true;
  }
}
