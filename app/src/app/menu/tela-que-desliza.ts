/*
 * A tela (o <main>) acompanha o dedo ao arrastar entre as abas e, ao trocar, sai para o lado enquanto a
 * aba nova entra pelo outro, como virar a página: sem isso, a tela só trocava de repente, e às vezes a
 * pessoa nem percebia que a aba tinha mudado. Quem sai é uma cópia da tela (a `.tela-que-sai`, em
 * styles.scss), para a aba nova ser montada ao mesmo tempo, fora da tela. Tudo anda com `transform`, que o
 * celular anima sem esperar o JavaScript: não engasga enquanto a aba nova é montada.
 */

/** Quanto tempo a tela leva para sair, para entrar e para voltar ao lugar, em milissegundos. */
export const DURACAO_DA_SAIDA = 220;
export const DURACAO_DA_ENTRADA = 220;
export const DURACAO_DA_VOLTA = 200;
/** Na ponta do menu, sem aba daquele lado, a tela anda só um pouco, para mostrar que não tem mais nada. */
const RESISTENCIA_NA_PONTA = 0.25;

export class TelaQueDesliza {
  private espera: ReturnType<typeof setTimeout> | undefined;
  /** No meio de uma troca, um toque novo não segura a tela no caminho. */
  private trocando = false;

  constructor(
    private readonly tela: HTMLElement,
    /** Quem pediu ao celular para reduzir as animações: a aba só troca, como antes. */
    private readonly semAnimacao: () => boolean,
  ) {}

  /** Durante o arrasto: a tela vai junto com o dedo. */
  acompanhar(deslocamento: number, temAbaDoLado: boolean): void {
    if (this.semAnimacao() || this.trocando) {
      return;
    }
    clearTimeout(this.espera);
    mover(this.tela, temAbaDoLado ? deslocamento : deslocamento * RESISTENCIA_NA_PONTA, 0);
  }

  /** Não trocou de aba: a tela volta para o lugar. */
  voltar(): void {
    if (this.trocando || !this.tela.style.transform) {
      return;
    }
    mover(this.tela, 0, DURACAO_DA_VOLTA);
    this.depois(DURACAO_DA_VOLTA, () => this.soltar());
  }

  /** Trocou de aba (1: a da direita; -1: a da esquerda): a tela sai para o lado e a nova entra pelo outro. */
  trocar(lado: 1 | -1, navegar: () => Promise<unknown>): void {
    if (this.semAnimacao() || this.trocando) {
      void navegar();
      return;
    }
    this.trocando = true;
    clearTimeout(this.espera);
    const janela = this.tela.ownerDocument.defaultView;
    const largura = janela?.innerWidth ?? 0;
    // A cópia fica no lugar da tela, que vai para fora, do outro lado, esperar a aba nova.
    const copia = this.copiar();
    mover(this.tela, lado * largura, 0);
    void copia.offsetWidth;
    mover(copia, -lado * largura, DURACAO_DA_SAIDA);
    setTimeout(() => copia.remove(), DURACAO_DA_SAIDA + 50);
    // A aba nova só começa a ser montada com a cópia já andando, que aí não para enquanto ela é montada.
    void depoisDePintar(janela)
      .then(() => navegar())
      .catch(() => undefined)
      .then(() => depoisDePintar(janela))
      .then(() => {
        mover(this.tela, 0, DURACAO_DA_ENTRADA);
        this.depois(DURACAO_DA_ENTRADA, () => this.soltar());
      });
  }

  /**
   * Uma cópia parada da tela, como ela está agora (na mesma rolagem, com o que gruda no alto no lugar):
   * uma moldura do tamanho da tela, rolada como a página, com a cópia do <main> dentro.
   */
  private copiar(): HTMLElement {
    const documento = this.tela.ownerDocument;
    const moldura = documento.createElement('div');
    moldura.className = 'tela-que-sai';
    moldura.setAttribute('aria-hidden', 'true');
    moldura.inert = true;
    const copia = this.tela.cloneNode(true) as HTMLElement;
    copia.removeAttribute('style');
    copia.style.marginTop = `${this.tela.offsetTop}px`;
    moldura.append(copia);
    moldura.style.transform = this.tela.style.transform;
    documento.body.append(moldura);
    moldura.scrollTop = documento.defaultView?.scrollY ?? 0;
    return moldura;
  }

  private depois(duracao: number, fazer: () => void): void {
    clearTimeout(this.espera);
    this.espera = setTimeout(fazer, duracao);
  }

  private soltar(): void {
    this.trocando = false;
    this.tela.style.removeProperty('transition');
    this.tela.style.removeProperty('transform');
  }
}

function mover(elemento: HTMLElement, deslocamento: number, duracao: number): void {
  elemento.style.transition = duracao ? `transform ${duracao}ms ease-out` : 'none';
  elemento.style.transform = `translateX(${Math.round(deslocamento)}px)`;
}

/** Espera o navegador pintar a aba nova (o Angular a monta logo depois da navegação). */
function depoisDePintar(janela: Window | null): Promise<void> {
  return new Promise((pronto) => {
    if (!janela?.requestAnimationFrame) {
      setTimeout(pronto);
      return;
    }
    janela.requestAnimationFrame(() => setTimeout(pronto));
  });
}
