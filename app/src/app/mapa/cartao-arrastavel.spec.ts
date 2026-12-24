import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { CartaoArrastavel, TamanhoDoCartao } from './cartao-arrastavel';

@Component({
  imports: [CartaoArrastavel],
  template: `
    <app-cartao-arrastavel [(tamanho)]="tamanho" [podeAbrir]="podeAbrir()" (fechar)="fechou = fechou + 1">
      <p class="miolo">O que vai dentro</p>
    </app-cartao-arrastavel>
  `,
})
class TelaComCartao {
  readonly tamanho = signal<TamanhoDoCartao>('pequeno');
  readonly podeAbrir = signal(true);
  fechou = 0;
}

describe('CartaoArrastavel', () => {
  async function montar(podeAbrir = true) {
    const fixture = TestBed.createComponent(TelaComCartao);
    fixture.componentInstance.podeAbrir.set(podeAbrir);
    await fixture.whenStable();
    const tela = fixture.nativeElement as HTMLElement;
    const cartao = () => tela.querySelector<HTMLElement>('app-cartao-arrastavel')!;
    const alca = () => cartao().querySelector<HTMLButtonElement>('.alca');
    const xis = () => cartao().querySelector<HTMLButtonElement>('.fechar')!;
    const tocar = async (botao: HTMLButtonElement) => {
      botao.click();
      await fixture.whenStable();
    };
    /** Puxa a alça de `de` até `ate` (em pixels, de cima para baixo) e solta; o celular manda o clique depois. */
    const puxar = async (de: number, ate: number) => {
      const botao = alca()!;
      botao.dispatchEvent(new PointerEvent('pointerdown', { clientY: de, pointerId: 1 }));
      botao.dispatchEvent(new PointerEvent('pointermove', { clientY: ate, pointerId: 1 }));
      botao.dispatchEvent(new PointerEvent('pointerup', { clientY: ate, pointerId: 1 }));
      botao.click();
      await fixture.whenStable();
    };
    return { fixture, tela: fixture.componentInstance, cartao, alca, xis, tocar, puxar };
  }

  it('mostra o que vem de quem usa, com a alça e o ×', async () => {
    const { cartao, alca, xis } = await montar();
    expect(cartao().querySelector('.miolo')?.textContent).toBe('O que vai dentro');
    expect(cartao().getAttribute('role')).toBe('region');
    expect(alca()?.getAttribute('aria-expanded')).toBe('false');
    expect(xis().getAttribute('aria-label')).toBe('Minimizar');
  });

  it('cresce e encolhe tocando na alça, que diz o que faz para o leitor de tela', async () => {
    const { tela, cartao, alca, tocar } = await montar();
    expect(alca()?.getAttribute('aria-label')).toBe('Mostrar mais');
    await tocar(alca()!);
    expect(tela.tamanho()).toBe('aberto');
    expect(cartao().classList.contains('aberto')).toBe(true);
    expect(alca()?.getAttribute('aria-expanded')).toBe('true');
    expect(alca()?.getAttribute('aria-label')).toBe('Mostrar menos');
    await tocar(alca()!);
    expect(tela.tamanho()).toBe('pequeno');
  });

  it('o × minimiza e, minimizado, fecha; a alça volta o cartão minimizado ao tamanho de quando abre', async () => {
    const { tela, cartao, alca, xis, tocar } = await montar();
    await tocar(xis());
    expect(tela.tamanho()).toBe('minimizado');
    expect(cartao().classList.contains('minimizado')).toBe(true);
    expect(xis().getAttribute('aria-label')).toBe('Fechar');
    await tocar(alca()!);
    expect(tela.tamanho()).toBe('pequeno');
    await tocar(xis());
    expect(tela.fechou).toBe(0);
    await tocar(xis());
    expect(tela.fechou).toBe(1);
  });

  it('cresce puxando a alça para cima; para baixo, encolhe, minimiza e, já minimizado, fecha', async () => {
    const { tela, puxar } = await montar();
    await puxar(500, 400);
    expect(tela.tamanho()).toBe('aberto');
    await puxar(400, 500);
    expect(tela.tamanho()).toBe('pequeno');
    await puxar(400, 500);
    expect(tela.tamanho()).toBe('minimizado');
    await puxar(500, 400);
    expect(tela.tamanho()).toBe('pequeno');
    await puxar(400, 500);
    await puxar(400, 500);
    expect(tela.fechou).toBe(1);
  });

  it('acompanha o dedo enquanto puxa: para baixo, inteiro; para cima, só um pouco', async () => {
    const { fixture, cartao, alca } = await montar();
    alca()!.dispatchEvent(new PointerEvent('pointerdown', { clientY: 500, pointerId: 1 }));
    alca()!.dispatchEvent(new PointerEvent('pointermove', { clientY: 560, pointerId: 1 }));
    await fixture.whenStable();
    expect(cartao().style.transform).toBe('translateY(60px)');
    expect(cartao().classList.contains('arrastando')).toBe(true);
    alca()!.dispatchEvent(new PointerEvent('pointermove', { clientY: 440, pointerId: 1 }));
    await fixture.whenStable();
    expect(cartao().style.transform).toBe('translateY(-20px)');
    alca()!.dispatchEvent(new PointerEvent('pointercancel', { pointerId: 1 }));
    await fixture.whenStable();
    expect(cartao().style.transform).toBe('');
    expect(cartao().classList.contains('arrastando')).toBe(false);
  });

  it('uma tremida do dedo conta como toque, e não como arrasto', async () => {
    const { tela, puxar } = await montar();
    await puxar(500, 495);
    expect(tela.tamanho()).toBe('aberto');
  });

  it('sem nada a mais para mostrar, a alça só aparece minimizado, para voltar', async () => {
    const { tela, alca, xis, tocar, puxar } = await montar(false);
    expect(alca()).toBeNull();
    await tocar(xis());
    expect(alca()?.getAttribute('aria-label')).toBe('Mostrar mais');
    await puxar(500, 400);
    expect(tela.tamanho()).toBe('pequeno');
    expect(alca()).toBeNull();
  });
});
