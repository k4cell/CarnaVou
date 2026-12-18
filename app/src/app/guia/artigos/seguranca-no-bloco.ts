import { FONTES } from '../fontes';
import { ConteudoDoArtigo, lista, paragrafo, titulo } from '../texto';

export const SEGURANCA_NO_BLOCO: ConteudoDoArtigo = {
  atualizadoEm: '17 de dezembro de 2026',
  partes: [
    paragrafo(
      'Bloco é para ser só alegria, e um pouco de preparo ajuda a voltar para casa só com o cansaço e a purpurina. Em 2026, a operação de segurança do carnaval de São Paulo teve mais de 58 mil profissionais, entre Guarda Civil Metropolitana, Polícia Militar e segurança privada, e mais de 40 mil câmeras na cidade. Mesmo assim, a multidão é o lugar mais fácil para perder o celular, passar mal no sol ou se separar de quem está com você.',
    ),

    titulo('Proteja o celular antes de sair'),
    lista(
      '**Cadastre o celular no Celular Seguro**, do Ministério da Justiça. Com a conta gov.br, você registra o aparelho pelo aplicativo ou pelo site e pode indicar pessoas de confiança. Se o celular for roubado, furtado ou perdido, você ou uma delas emite um alerta, e o aparelho e os serviços ligados a ele, como os bancos, são bloqueados.',
      '**Não teste o alerta.** O botão de emergência do Celular Seguro bloqueia o celular de verdade: use só se ele sumir.',
      '**Diminua o limite do Pix e das transferências** no aplicativo do banco antes da festa. Se o celular for levado desbloqueado, o prejuízo fica menor.',
      '**Ponha senha na tela e ative o localizar aparelho** (do Google, no Android, ou da Apple, no iPhone).',
      '**Anote num papel** o telefone de alguém de confiança e guarde junto com o documento.',
      '**Se tiver um celular mais simples, leve ele** e deixe o principal em casa.',
    ),

    titulo('No bloco'),
    lista(
      'Leve o celular no bolso da frente ou numa doleira por dentro da roupa, nunca no bolso de trás.',
      'Evite usar o celular no meio da multidão, principalmente perto do trio e na saída, quando todo mundo se aperta. Para tirar foto ou ver o mapa, vá para a beirada.',
      'Desconfie de esbarrões e de grupos que cercam alguém: é o jeito mais comum de levar um celular.',
      'Se houver briga ou tumulto, não se aproxime: saia para o lado e procure um policial ou agente de segurança.',
    ),

    titulo('Se o celular sumir'),
    paragrafo(
      'Do celular de um amigo, emita o alerta no Celular Seguro e use o localizar aparelho para bloquear e apagar o seu. Avise o banco e a operadora. Depois, registre o boletim de ocorrência: em São Paulo dá para fazer pela internet, na Delegacia Eletrônica da Polícia Civil. Ajuda ter anotado o IMEI, o número que identifica o aparelho: ele aparece na caixa do celular e quando você disca *#06#.',
    ),

    titulo('Sol, calor e bebida'),
    paragrafo(
      'O carnaval de rua de São Paulo é de dia, em pleno verão, e muitos blocos passam horas parados sob o sol. O corpo perde água rápido, e o álcool acelera isso. Coma bem antes de sair, beba água entre uma bebida e outra, use protetor solar e boné e procure a sombra nas paradas.',
    ),
    paragrafo(
      'Em 2026, a Prefeitura montou 80 postos médicos nos circuitos, com 960 profissionais de saúde, e a Sabesp distribuiu água nos blocos. Se alguém passar mal, leve a pessoa para a sombra, procure o posto médico ou um agente de segurança e, se for grave, ligue 192, o SAMU. Tontura, dor de cabeça forte, confusão e pele quente e seca são sinais de que o calor passou do limite.',
    ),

    titulo('Crianças'),
    lista(
      'Escreva o seu nome e o seu telefone numa pulseira, numa etiqueta presa na roupa ou com caneta no braço da criança.',
      'Tire uma foto dela antes de sair: se ela se perder, você mostra a roupa exata para os policiais.',
      'Combine um ponto de encontro fácil de achar e ensine a criança a procurar um policial ou agente de segurança se se perder.',
      'Prefira blocos menores, de bairro, e fique na beirada, longe do trio e do aperto.',
    ),

    titulo('Não é não'),
    paragrafo(
      'Beijo, toque ou abordagem sem consentimento é assédio. Desde 2018, a importunação sexual é crime no Brasil, com pena de prisão. Se acontecer com você ou com alguém perto, procure um policial ou agente de segurança e ligue 190. Fantasia não é convite, e estar bêbado não é consentimento.',
    ),

    titulo('Telefones úteis'),
    lista(
      '**190:** Polícia Militar.',
      '**192:** SAMU, para emergência de saúde.',
      '**193:** Corpo de Bombeiros.',
      '**180:** Central de Atendimento à Mulher, para casos de violência contra a mulher.',
    ),
  ],
  fontes: [FONTES.estrutura2026, FONTES.celularSeguro, FONTES.celularSeguroTeste, FONTES.importunacao],
};
