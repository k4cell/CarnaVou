import { BLOCOS } from '../dados/blocos';
import { acharBlocoPeloId } from '../dados/consultas';
import { ITINERARIOS, ITINERARIO_DO_BLOCO } from '../dados/itinerarios';
import { itinerarioDoBloco } from '../dados/itinerario';
import { CORES_DAS_LINHAS, ESTACOES, ESTACOES_DO_BLOCO } from '../dados/estacoes-dos-blocos';
import { LOCAIS } from '../dados/locais';
import { LUGARES_DO_AFTER } from '../dados/lugares-do-after';
import { TRAJETOS, TRAJETO_DO_BLOCO } from '../dados/pontos-dos-blocos';
import { PRONTAS_DO_ANO } from '../programacao/prontas-do-ano';
import { baixarOsDados, lerDados, manterOsDadosEmDia, usarOsDadosGuardados } from './dados-do-site';

const NOVO = { ...BLOCOS[0], id: 'bloco-novo-08-02', nome: 'Bloco Novo' };
const ITINERARIO_NOVO = 'R. Nova, R. do Bloco';

function arquivo(mudancas: object = {}): string {
  return JSON.stringify({
    formato: 1,
    atualizadoEm: '2027-01-20T12:00:00.000Z',
    BLOCOS: [NOVO],
    LOCAIS,
    ITINERARIOS: [ITINERARIO_NOVO],
    ITINERARIO_DO_BLOCO: { [NOVO.id]: 0 },
    TRAJETOS: [],
    TRAJETO_DO_BLOCO: {},
    ESTACOES: [],
    ESTACOES_DO_BLOCO: {},
    CORES_DAS_LINHAS: {},
    LUGARES_DO_AFTER: [],
    PRONTAS_DO_ANO: [],
    ...mudancas,
  });
}

describe('os dados do site no app da loja', () => {
  const pacote = document.createElement('meta');
  pacote.name = 'dados-de';
  const responder = (texto: string) => vi.stubGlobal('fetch', vi.fn(async () => new Response(texto)));

  beforeEach(() => {
    localStorage.clear();
    pacote.content = '2026-12-24T12:00:00.000Z';
    document.head.append(pacote);
  });
  afterEach(() => {
    // Os outros testes usam o mesmo localStorage: a lista daqui não pode ficar lá.
    localStorage.clear();
    pacote.remove();
    vi.unstubAllGlobals();
  });

  it('não aceita arquivo cortado, de outro formato ou com bloco sem lugar', () => {
    expect(lerDados(arquivo())).not.toBeNull();
    expect(lerDados(arquivo().slice(0, 200))).toBeNull();
    expect(lerDados(arquivo({ formato: 2 }))).toBeNull();
    expect(lerDados(arquivo({ BLOCOS: [] }))).toBeNull();
    expect(lerDados(arquivo({ TRAJETO_DO_BLOCO: undefined }))).toBeNull();
    expect(lerDados(arquivo({ BLOCOS: [{ ...NOVO, localId: 'nao-existe' }] }))).toBeNull();
    expect(lerDados(null)).toBeNull();
  });

  it('guarda os dados novos uma vez só', async () => {
    responder(arquivo());
    expect(await baixarOsDados()).toBe(true);
    expect(await baixarOsDados()).toBe(false);
  });

  it('não troca pelos dados do site quando os do pacote são os mais novos', async () => {
    pacote.content = '2027-01-25T12:00:00.000Z';
    responder(arquivo());
    expect(await baixarOsDados()).toBe(false);
  });

  it('não atrapalha quem está usando: depois de um toque, espera a pessoa sair do app', async () => {
    responder(arquivo());
    const recarregar = vi.fn();
    const parar = manterOsDadosEmDia(recarregar);
    dispatchEvent(new Event('pointerdown'));
    await vi.waitFor(() => expect(localStorage.length).toBe(1));
    await new Promise((pronto) => setTimeout(pronto));
    expect(recarregar).not.toHaveBeenCalled();
    const tela = vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden');
    document.dispatchEvent(new Event('visibilitychange'));
    expect(recarregar).toHaveBeenCalledOnce();
    tela.mockRestore();
    parar();
  });

  it('ao abrir, os blocos guardados entram no lugar dos do pacote', ({ onTestFinished }) => {
    // Os outros testes usam estas mesmas listas: no fim, tudo volta a ser como era.
    const doPacote = BLOCOS[0].id;
    const listas = [BLOCOS, LOCAIS, ITINERARIOS, TRAJETOS, ESTACOES, LUGARES_DO_AFTER, PRONTAS_DO_ANO] as unknown[][];
    const tabelas = [ITINERARIO_DO_BLOCO, TRAJETO_DO_BLOCO, ESTACOES_DO_BLOCO, CORES_DAS_LINHAS] as object[];
    const copias = listas.map((lista) => [...lista]);
    const copiasDasTabelas = tabelas.map((tabela) => ({ ...tabela }));
    onTestFinished(() => {
      listas.forEach((lista, i) => lista.splice(0, lista.length, ...copias[i]));
      tabelas.forEach((tabela, i) => Object.assign(tabela, copiasDasTabelas[i]));
      delete (ITINERARIO_DO_BLOCO as Record<string, number>)[NOVO.id];
    });
    localStorage.setItem('carnavou.dados-do-site', arquivo());
    usarOsDadosGuardados();
    expect(BLOCOS).toHaveLength(1);
    expect(acharBlocoPeloId(NOVO.id)?.nome).toBe('Bloco Novo');
    expect(itinerarioDoBloco(NOVO.id)).toBe(ITINERARIO_NOVO);
    expect(itinerarioDoBloco(doPacote)).toBeUndefined();
  });
});
