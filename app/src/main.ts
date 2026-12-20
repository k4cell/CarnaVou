import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from './app/app.config';
import { App } from './app/app';

declare global {
  interface Window {
    /** O app entrou: daqui em diante, quem manda os erros é o registro do app (erros/registro-de-erros.ts). */
    appNoAr?: boolean;
    /** Do index.html: manda o relatório de um erro de antes de o app entrar. */
    avisarErroAntesDoApp?: (mensagem: unknown, pilha?: string) => void;
  }
}

bootstrapApplication(App, appConfig)
  .then(() => {
    window.appNoAr = true;
  })
  .catch((err) => {
    console.error(err);
    window.avisarErroAntesDoApp?.(err, err instanceof Error ? err.stack : undefined);
  });
