import { RenderMode, ServerRoute } from '@angular/ssr';

import { BLOCOS } from './dados/blocos';
import { LOCAIS } from './dados/locais';
import { INDICE_DO_GUIA } from './guia/indice';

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
  {
    path: '**',
    renderMode: RenderMode.Prerender,
  },
];
