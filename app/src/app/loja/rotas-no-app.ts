import { RenderMode, ServerRoute } from '@angular/ssr';

/**
 * No app da loja não tem página pronta: tudo já está no celular, e a casca vazia abre qualquer tela.
 * Este arquivo entra no lugar do app.routes.server.ts no build do app.
 */
export const serverRoutes: ServerRoute[] = [{ path: '**', renderMode: RenderMode.Client }];
