import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';

import { ANUNCIOS } from '../anuncios/anuncios';
import { EMAIL_DE_CONTATO, ESTILO_DAS_PAGINAS_DE_TEXTO, TEXTOS_ATUALIZADOS_EM } from './contato';

/**
 * A política de privacidade (LGPD). Tem que dizer a verdade sobre o código: se o app passar a
 * guardar ou enviar algum dado, este texto muda antes, junto com a data. A parte dos anúncios segue
 * a mesma configuração que liga os anúncios (`ANUNCIOS`).
 */
@Component({
  selector: 'app-pagina-privacidade',
  imports: [RouterLink],
  template: `
    <h2 class="titulo">Privacidade</h2>
    <p class="atualizado">Atualizada em {{ atualizadaEm }}.</p>

    <p class="resumo">
      @if (anuncios.ligados) {
        <strong>Em resumo:</strong> o CarnaVou não pede cadastro e não envia a sua localização para
        ninguém. Ele mostra anúncios do Google, que funcionam como está explicado abaixo, e conta as
        visitas, sem identificar você. O pouco que o app guarda fica só no seu celular. Quando dá erro,
        ele manda um relatório técnico, sem nada que identifique você.
      } @else {
        <strong>Em resumo:</strong> o CarnaVou não pede cadastro, não tem propaganda e não envia a sua
        localização para ninguém. Ele conta as visitas, sem cookies e sem identificar você. O pouco que
        ele guarda fica só no seu celular. Quando dá erro, ele manda um relatório técnico, sem nada que
        identifique você.
      }
    </p>

    <h3 class="secao">O que fica guardado no seu celular</h3>
    <ul>
      <li>Os blocos que você marcou com a estrela (os favoritos).</li>
      <li>As programações que você montou: o nome e os blocos de cada uma.</li>
      <li>A última lista de correções de horário e de blocos cancelados que o app baixou.</li>
      <li>Se o aviso de "pronto para usar sem internet" já apareceu.</li>
      <li>
        A data em que você tocou em "Agora não" (ou "Entendi") no convite para instalar o app, para ele
        não aparecer de novo por uma semana.
      </li>
      <li>As páginas e os pedaços do mapa que você abriu, para o app funcionar sem internet.</li>
    </ul>
    <p>
      Nada disso sai do aparelho, a não ser a programação que você mesmo mandar para alguém. Para apagar, limpe os dados do site nas configurações do navegador
      ou desinstale o app.
    </p>

    <h3 class="secao">A sua localização</h3>
    <p>
      O app só procura onde você está quando você toca em "Onde estou" (no mapa) ou em "Perto de mim"
      (no Descobrir): é uma leitura por toque. A posição fica só na memória do celular, enquanto o app
      está aberto, para mostrar você no mapa, a distância até os blocos e os blocos mais perto. Ela não
      é guardada nem enviada. O app nunca acompanha o seu caminho nem usa a localização em segundo
      plano. Se você negar, continua usando o app normalmente.
    </p>

    <h3 class="secao">Quando o app dá erro</h3>
    <p>
      Se acontecer um erro no app, ele manda para o site um relatório técnico, para a gente corrigir o
      problema: a mensagem do erro, o trecho do código onde ele aconteceu, a página que estava aberta
      (sem o que vem depois do "?" no endereço), a versão do app e o nome e a versão do navegador e do
      sistema do celular. O relatório não leva a sua localização, os seus favoritos nem o seu endereço
      de internet (IP), não identifica você e fica guardado por 3 dias, nos registros da Cloudflare.
      Cada erro vai uma vez só, e no máximo cinco por visita.
    </p>

    <h3 class="secao">O que chega até o site</h3>
    <p>
      O CarnaVou não tem banco de dados. As páginas ficam hospedadas na
      <a href="https://www.cloudflare.com/pt-br/privacypolicy/" target="_blank" rel="noopener">Cloudflare</a>,
      que, como acontece com qualquer site, recebe o endereço de internet (IP) e dados técnicos do
      navegador para entregar as páginas, conforme a política de privacidade dela. O endereço antigo do
      app, no
      <a href="https://docs.github.com/pt/site-policy/privacy-policies/github-general-privacy-statement" target="_blank" rel="noopener">GitHub Pages</a>,
      só leva para o novo, e o GitHub recebe os mesmos dados técnicos de quem abre esse endereço. O
      CarnaVou não usa esses dados.
    </p>
    <p>
      De vez em quando, o app faz um pedido bem pequeno ao próprio site, para saber se a internet está
      passando, e baixa a lista de correções. Esses pedidos não levam nenhum dado seu.
    </p>
    <h3 class="secao">O app da Google Play e da App Store</h3>
    <p>
      No app baixado da loja, as telas, os dados dos blocos e o mapa já vêm dentro dele. Ele só fala com
      o carnavou.app para baixar a lista de blocos mais nova e as correções, saber se a internet está passando e mandar o relatório
      quando dá erro. A contagem de visitas, explicada abaixo, é só do site. A lista baixada fica
      guardada no celular, para valer sem internet. Para apagar o que fica guardado, desinstale o app.
    </p>

    <h3 class="secao">A contagem de visitas</h3>
    <p>
      Para saber quantas pessoas usam o app, o site usa a contagem de visitas da Cloudflare (Cloudflare
      Web Analytics). A cada página aberta, ela registra o endereço da página, o site de onde você veio,
      o tipo de aparelho, o navegador, o país e quanto tempo a página levou para carregar (isso ajuda a
      deixar o app mais rápido). O CarnaVou só vê os totais, como o número de visitas por dia e as
      páginas mais abertas. Ela não usa cookies, não guarda nada no seu celular e não identifica você
      nem acompanha o que você faz em outros sites, conforme a
      <a href="https://www.cloudflare.com/pt-br/web-analytics/" target="_blank" rel="noopener">explicação da Cloudflare</a>.
    </p>

    @if (anuncios.ligados) {
      <h3 class="secao">Anúncios</h3>
      <p>
        O CarnaVou se paga com anúncios do Google AdSense. Eles aparecem no fim das páginas, nunca no
        mapa, e só carregam quando você rola até perto deles.
        @if (anuncios.naoPersonalizados) {
          Os anúncios não são personalizados: o Google não usa o seu histórico nem um perfil seu para
          escolhê-los. Mesmo assim, para mostrar o anúncio, contar quantas vezes ele aparece e evitar
          fraude, o Google recebe o seu endereço de internet (IP) e dados técnicos do navegador e pode
          guardar cookies no seu celular,
        } @else {
          Para escolher o anúncio, mostrar e evitar fraude, o Google recebe o seu endereço de internet
          (IP) e dados técnicos do navegador e usa cookies, que podem levar em conta o que você viu em
          outros sites,
        }
        conforme a política dele:
        <a href="https://policies.google.com/technologies/partner-sites?hl=pt-BR" target="_blank" rel="noopener"
          >como o Google usa as informações dos sites que usam os serviços dele</a
        >. O CarnaVou não recebe nenhum dado seu do Google.
      </p>
    }

    <h3 class="secao">Links para outros apps</h3>
    <p>
      Os botões Ir a pé, Metrô (Google Maps), Uber e Instagram abrem esses serviços. O CarnaVou passa
      para eles só o destino (o ponto do bloco ou do bar), e a partir dali valem as regras de privacidade
      de cada um. O botão de copiar o link só coloca o endereço da página na área de transferência do
      seu celular. O botão "Mandar no WhatsApp" abre o WhatsApp já com o nome, o dia, o horário e o
      link do bloco, para você escolher a conversa; o CarnaVou não fica sabendo para quem foi. Numa
      programação, a mensagem leva o nome que você deu, os blocos e um link que abre a mesma programação
      no celular de quem recebe. Os blocos e o nome vão depois do "#" do link, a parte que o navegador não
      manda para o site.
    </p>

    <h3 class="secao">Os seus direitos</h3>
    <p>
      A Lei Geral de Proteção de Dados (LGPD) garante a você saber o que é feito com os seus dados. Como
      o CarnaVou não guarda dados pessoais seus, não há nada do nosso lado para mostrar, corrigir ou
      apagar; o que fica no celular você apaga quando quiser. Responsável: CarnaVou. Para qualquer
      dúvida ou pedido, escreva para <a class="email" [href]="'mailto:' + email">{{ email }}</a>.
    </p>

    <h3 class="secao">Mudanças</h3>
    <p>
      Se esta política mudar, a data no alto da página muda junto. Se um dia o app passar a coletar
      algum dado, isso vai estar escrito aqui antes. Veja também os <a routerLink="/termos">Termos de uso</a>.
    </p>
  `,
  styles: ESTILO_DAS_PAGINAS_DE_TEXTO,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PaginaPrivacidade {
  protected readonly anuncios = inject(ANUNCIOS);
  protected readonly email = EMAIL_DE_CONTATO;
  protected readonly atualizadaEm = TEXTOS_ATUALIZADOS_EM;
}
