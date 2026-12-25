import { Aparelho } from '../aparelho/aparelho';
import { EstadoDaLocalizacao } from './localizacao';

const AVISOS = {
  negada:
    'O celular não deixou o CarnaVou ver onde você está. Para mudar, abra as configurações do navegador, em permissões do site.',
  negadaNoIphone:
    'O iPhone não deixou o CarnaVou ver onde você está. Para liberar sem sair do Safari, toque em aA (ou ⋯) na barra › Ajustes do Site › Localização › Permitir. Se não aparecer, vá em Ajustes › Privacidade e Segurança › Serviços de Localização › Sites do Safari.',
  negadaDentroDeOutroApp:
    'O app em que você abriu o link (Instagram, TikTok…) não deixou o CarnaVou ver onde você está. Abra o CarnaVou no Safari ou no Chrome, pelo menu ⋯ desse app, ou libere a localização dele nos ajustes do celular.',
  negadaNoAppDoIphone:
    'O iPhone não deixou o CarnaVou ver onde você está. Para liberar, vá em Ajustes › Privacidade e Segurança › Serviços de Localização › Sites do Safari e escolha "Ao Usar o App".',
  negadaNoAppDaLoja:
    'O celular não deixou o CarnaVou ver onde você está. Confira se a localização está ligada e libere o CarnaVou nas configurações do celular, em Apps › CarnaVou › Permissões.',
  negadaNoAppDaLojaNoIphone:
    'O iPhone não deixou o CarnaVou ver onde você está. Para liberar, vá em Ajustes › Privacidade e Segurança › Serviços de Localização › CarnaVou e escolha "Durante o Uso do App".',
  semSinal: 'Não consegui achar você agora. Tente de novo em um lugar aberto.',
  indisponivel: 'Este navegador não consegue dizer onde você está.',
};

/**
 * O que dizer quando não deu para achar a pessoa: o celular não deixou (com o caminho para liberar,
 * que no iPhone e no navegador de dentro de outro app é outro), não achou a posição agora ou o
 * navegador não sabe. Nos outros estados, nada.
 */
export function avisoDoProblema(estado: EstadoDaLocalizacao, aparelho: Aparelho): string | null {
  switch (estado) {
    case 'negada':
      if (aparelho.daLoja) {
        return aparelho.ehIphone ? AVISOS.negadaNoAppDaLojaNoIphone : AVISOS.negadaNoAppDaLoja;
      }
      if (aparelho.dentroDeOutroApp) {
        return AVISOS.negadaDentroDeOutroApp;
      }
      return !aparelho.ehIphone ? AVISOS.negada : aparelho.instalado ? AVISOS.negadaNoAppDoIphone : AVISOS.negadaNoIphone;
    case 'sem-sinal':
      return AVISOS.semSinal;
    case 'indisponivel':
      return AVISOS.indisponivel;
    default:
      return null;
  }
}
