import { DURACAO_DA_ENTRADA, DURACAO_DA_SAIDA, DURACAO_DA_VOLTA, TelaQueDesliza } from './tela-que-desliza';

describe('a tela que acompanha o dedo ao trocar de aba', () => {
  let tela: HTMLElement;
  beforeEach(() => {
    vi.useFakeTimers();
    tela = document.createElement('main');
    document.body.append(tela);
  });
  afterEach(() => {
    vi.useRealTimers();
    tela.remove();
  });

  it('anda junto com o dedo e, na ponta do menu, só um pouco', () => {
    const desliza = new TelaQueDesliza(tela, () => false);
    desliza.acompanhar(-80, true);
    expect(tela.style.transform).toBe('translateX(-80px)');
    desliza.acompanhar(80, false);
    expect(tela.style.transform).toBe('translateX(20px)');
  });

  it('sem trocar de aba, volta para o lugar e solta a tela', () => {
    const desliza = new TelaQueDesliza(tela, () => false);
    desliza.acompanhar(-60, true);
    desliza.voltar();
    expect(tela.style.transform).toBe('translateX(0px)');
    vi.advanceTimersByTime(DURACAO_DA_VOLTA);
    expect(tela.getAttribute('style') ?? '').toBe('');
  });

  it('ao trocar, uma cópia da tela sai para o lado enquanto a aba nova entra pelo outro', async () => {
    tela.innerHTML = '<p>Aba de agora</p>';
    const desliza = new TelaQueDesliza(tela, () => false);
    const navegar = vi.fn(async () => {
      tela.innerHTML = '<p>Aba nova</p>';
      return true;
    });
    desliza.acompanhar(-100, true);
    desliza.trocar(1, navegar);
    const copia = document.querySelector<HTMLElement>('.tela-que-sai');
    expect(copia?.textContent).toBe('Aba de agora');
    expect(copia?.getAttribute('aria-hidden')).toBe('true');
    expect(copia?.style.transform).toBe(`translateX(-${window.innerWidth}px)`);
    expect(tela.style.transform).toBe(`translateX(${window.innerWidth}px)`);
    await vi.advanceTimersByTimeAsync(50);
    expect(navegar).toHaveBeenCalledOnce();
    await vi.advanceTimersByTimeAsync(50);
    expect(tela.style.transform).toBe('translateX(0px)');
    expect(tela.textContent).toBe('Aba nova');
    await vi.advanceTimersByTimeAsync(Math.max(DURACAO_DA_SAIDA, DURACAO_DA_ENTRADA) + 50);
    expect(document.querySelector('.tela-que-sai')).toBeNull();
    expect(tela.getAttribute('style') ?? '').toBe('');
  });

  it('um toque no meio da troca não segura a tela nem cancela a troca', async () => {
    const desliza = new TelaQueDesliza(tela, () => false);
    const navegar = vi.fn(async () => true);
    desliza.trocar(-1, navegar);
    desliza.acompanhar(50, true);
    desliza.voltar();
    expect(tela.style.transform).toBe(`translateX(-${window.innerWidth}px)`);
    await vi.advanceTimersByTimeAsync(DURACAO_DA_SAIDA + DURACAO_DA_ENTRADA + 50);
    expect(navegar).toHaveBeenCalledOnce();
    expect(tela.getAttribute('style') ?? '').toBe('');
  });

  it('para quem pediu ao celular menos animação, a aba só troca, sem mexer na tela', () => {
    const desliza = new TelaQueDesliza(tela, () => true);
    const navegar = vi.fn(async () => true);
    desliza.acompanhar(-80, true);
    desliza.trocar(1, navegar);
    expect(navegar).toHaveBeenCalledOnce();
    expect(tela.getAttribute('style') ?? '').toBe('');
  });
});
