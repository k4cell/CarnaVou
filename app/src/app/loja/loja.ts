import type { EnvironmentProviders, Provider } from '@angular/core';

/**
 * Se este é o app da loja (Google Play e App Store) ou o site. No build do app (a configuração `loja`
 * do angular.json), este arquivo é trocado pelo loja-no-app.ts, que usa os recursos do celular pelo
 * Capacitor. Assim o site não leva nada do Capacitor.
 */
export const NA_LOJA: boolean = false;

/** O que o app da loja faz de outro jeito. No site, nada. */
export const PROVEDORES_DA_LOJA: (Provider | EnvironmentProviders)[] = [];
