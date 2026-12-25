import { isPlatformBrowser } from '@angular/common';
import { DestroyRef, EnvironmentProviders, PLATFORM_ID, Provider, inject, provideAppInitializer } from '@angular/core';
import { Router } from '@angular/router';
import { App } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { Geolocation } from '@capacitor/geolocation';
import { Share } from '@capacitor/share';

import { APARELHO } from '../aparelho/aparelho';
import { TESTAR_INTERNET, pedirUmArquivoPequeno } from '../conexao/conexao';
import { COMPARTILHAR } from '../copiar-link/copiar-link';
import { BAIXAR_CORRECOES, baixarDoSite } from '../correcoes/correcoes';
import { ENDERECO_DO_SITE } from '../divulgacao/endereco-do-site';
import { ENVIAR_RELATORIO } from '../erros/registro-de-erros';
import { CONSULTAR_PERMISSAO, GEOLOCALIZACAO, PermissaoDoCelular } from '../localizacao/localizacao';
import { Relogio } from '../relogio/relogio';
import { caminhoDoLink } from './caminho-do-link';
import { manterOsDadosEmDia, usarOsDadosGuardados } from './dados-do-site';

/**
 * O app da loja: as telas, os dados e o mapa vão dentro do pacote, e só a lista de blocos mais nova, as
 * correções, o teste da internet e os relatórios de erro vão até o carnavou.app. Este arquivo entra no lugar do loja.ts no
 * build do app.
 */
export const NA_LOJA: boolean = true;

/** A pessoa não deixou, ou a localização do celular está desligada ou bloqueada. */
const NAO_DEIXOU = /OS-PLUG-GLOC-000[378]|OS-PLUG-GLOC-0009/;

/** A localização do celular, com o mesmo formato da do navegador. */
const geolocalizacaoDoCelular: Pick<globalThis.Geolocation, 'getCurrentPosition'> = {
  getCurrentPosition(aoAchar, aoFalhar, opcoes) {
    Geolocation.getCurrentPosition(opcoes).then(
      (posicao) => aoAchar(posicao as unknown as GeolocationPosition),
      (erro: { code?: string; message?: string }) =>
        aoFalhar?.({
          code: NAO_DEIXOU.test(erro?.code ?? '') ? 1 : 2,
          message: erro?.message ?? '',
        } as GeolocationPositionError),
    );
  },
};

async function permissaoDoCelular(): Promise<PermissaoDoCelular | null> {
  try {
    const { location, coarseLocation } = await Geolocation.checkPermissions();
    if (location === 'granted' || coarseLocation === 'granted') {
      return 'granted';
    }
    return location === 'denied' ? 'denied' : 'prompt';
  } catch {
    return null;
  }
}

async function compartilharPeloCelular({ title, text, url }: ShareData): Promise<void> {
  try {
    await Share.share({ title, text, url });
  } catch (erro) {
    // Fechar o menu sem escolher: o mesmo erro que o navegador dá.
    if (/cancel/i.test((erro as Error)?.message ?? '')) {
      throw new DOMException('Fechou o menu', 'AbortError');
    }
    throw erro;
  }
}

/** Os dados do site, o botão de voltar do Android e os links do carnavou.app que abrem o app. */
function ligarAoCelular(): void {
  // O build também abre o app fora do celular, para montar a casca.
  if (!isPlatformBrowser(inject(PLATFORM_ID))) {
    return;
  }
  usarOsDadosGuardados();
  inject(DestroyRef).onDestroy(manterOsDadosEmDia(() => document.location.reload()));
  const router = inject(Router);
  void App.addListener('backButton', ({ canGoBack }) => {
    if (canGoBack) {
      history.back();
    } else {
      void App.minimizeApp();
    }
  });
  void App.addListener('appUrlOpen', ({ url }) => {
    const caminho = caminhoDoLink(url);
    if (caminho) {
      void router.navigateByUrl(caminho);
    }
  });
}

export const PROVEDORES_DA_LOJA: (Provider | EnvironmentProviders)[] = [
  provideAppInitializer(ligarAoCelular),
  {
    provide: APARELHO,
    useFactory: () => ({
      instalado: true,
      ehIphone: Capacitor.getPlatform() === 'ios',
      dentroDeOutroApp: false,
      daLoja: true,
    }),
  },
  { provide: GEOLOCALIZACAO, useValue: geolocalizacaoDoCelular },
  { provide: CONSULTAR_PERMISSAO, useValue: permissaoDoCelular },
  { provide: COMPARTILHAR, useValue: compartilharPeloCelular },
  { provide: TESTAR_INTERNET, useValue: () => pedirUmArquivoPequeno(ENDERECO_DO_SITE) },
  {
    provide: BAIXAR_CORRECOES,
    useFactory: () => {
      const relogio = inject(Relogio);
      return () =>
        baixarDoSite((horaDoSite, chegouEm) => relogio.acertarPeloSite(horaDoSite, chegouEm), ENDERECO_DO_SITE);
    },
  },
  {
    provide: ENVIAR_RELATORIO,
    useValue: (relatorio: unknown) => {
      navigator.sendBeacon(`${ENDERECO_DO_SITE}erros`, JSON.stringify(relatorio));
    },
  },
];
