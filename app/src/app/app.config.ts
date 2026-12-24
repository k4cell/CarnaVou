import { ApplicationConfig, ErrorHandler, provideBrowserGlobalErrorListeners, isDevMode } from '@angular/core';
import {
  PreloadAllModules,
  TitleStrategy,
  provideRouter,
  withComponentInputBinding,
  withInMemoryScrolling,
  withPreloading,
} from '@angular/router';

import { routes } from './app.routes';
import { REMOVE_STYLES_ON_COMPONENT_DESTROY, provideClientHydration } from '@angular/platform-browser';
import { provideServiceWorker } from '@angular/service-worker';

import { TituloEDescricao } from './divulgacao/titulo-e-descricao';
import { RegistroDeErros } from './erros/registro-de-erros';
import { LISTA_EM_PARTES } from './lista-de-blocos/lista-em-partes';

export const appConfig: ApplicationConfig = {
  providers: [
    // Os erros do app (e os que escapam para a janela) vão para o console e, no site, para o registro.
    provideBrowserGlobalErrorListeners(),
    { provide: ErrorHandler, useClass: RegistroDeErros },
    // withComponentInputBinding: os pedaços do endereço (:local, :bloco) chegam como input().
    provideRouter(
      routes,
      withComponentInputBinding(),
      // A página nova abre no topo, e voltar devolve a lista no ponto em que ela estava.
      withInMemoryScrolling({ scrollPositionRestoration: 'enabled' }),
      // Baixa as outras telas logo depois da primeira: na multidão, o toque não depende da internet.
      // O MapLibre fica de fora: ele só é baixado quando a aba Mapa abre.
      withPreloading(PreloadAllModules),
    ),
    // O título, a descrição e a prévia do link de cada página.
    { provide: TitleStrategy, useClass: TituloEDescricao },
    // Na primeira abertura, a aba Blocos monta os cartões do alto primeiro e o resto em partes.
    { provide: LISTA_EM_PARTES, useValue: true },
    // Os estilos de uma tela ficam depois que ela fecha: a cópia da aba que sai, ao trocar de aba
    // arrastando (menu/tela-que-desliza.ts), continua com eles, e voltar à tela não os põe de novo.
    { provide: REMOVE_STYLES_ON_COMPONENT_DESTROY, useValue: false },
    provideClientHydration(),
    provideServiceWorker('ngsw-worker.js', {
      enabled: !isDevMode(),
      registrationStrategy: 'registerWhenStable:30000',
    }),
  ],
};
