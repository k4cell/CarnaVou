import { PLATFORM_ID, inject } from '@angular/core';
import { isPlatformServer } from '@angular/common';
import { CanMatchFn, ResolveFn } from '@angular/router';

import { Relogio } from '../relogio/relogio';
import { momentoDaFatia } from './fatias';

/** A rota de uma fatia só existe na montagem do site: no navegador, o endereço cai no início. */
export const soNaMontagem: CanMatchFn = () => isPlatformServer(inject(PLATFORM_ID));

/** Acerta o relógio no momento da fatia, para a aba Blocos se montar como naquela hora. */
export const relogioNaFatia: ResolveFn<boolean> = (rota) => {
  const momento = momentoDaFatia(rota.paramMap.get('momento'));
  if (momento) {
    inject(Relogio).definir(momento);
  }
  return true;
};
