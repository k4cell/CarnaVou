import { RenderMode, ServerRoute } from '@angular/ssr';

import { BLOCOS } from './dados/blocos';
import { LOCAIS } from './dados/locais';
import { DIA_DE_DEMONSTRACAO } from './dados/data-de-demonstracao';
import { INDICE_DO_GUIA } from './guia/indice';
import { fatiasDaPrevia } from './previa/fatias';
import { horaDeSaoPaulo } from './relogio/relogio';

// Cada lugar, cada bloco e cada artigo do guia vira uma página pronta, para o link abrir rápido e a
// prévia sair certa.
export const serverRoutes: ServerRoute[] = [
  {
    path: 'local/:local',
    renderMode: RenderMode.Prerender,
    getPrerenderParams: async () => LOCAIS.map((local) => ({ local: local.id })),
  },
  {
    path: 'local/:local/:bloco',
    renderMode: RenderMode.Prerender,
    getPrerenderParams: async () =>
      BLOCOS.map((bloco) => ({ local: bloco.localId, bloco: bloco.id })),
  },
  {
    path: 'guia/:artigo',
    renderMode: RenderMode.Prerender,
    getPrerenderParams: async () => INDICE_DO_GUIA.map((artigo) => ({ artigo: artigo.id })),
  },
  // As fatias da prévia pronta da aba Blocos, de hoje até o fim do carnaval (veja previa/fatias.ts).
  // O script scripts/publicar/previa-da-lista.mjs tira delas a lista e apaga essas páginas. Com uma
  // data de demonstração, o app não usa o relógio, então não tem prévia.
  {
    path: 'previa/:momento',
    renderMode: RenderMode.Prerender,
    getPrerenderParams: async () =>
      DIA_DE_DEMONSTRACAO ? [] : fatiasDaPrevia(horaDeSaoPaulo(new Date())).map((momento) => ({ momento })),
  },
  {
    path: '**',
    renderMode: RenderMode.Prerender,
  },
];
