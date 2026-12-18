import { Fonte } from './texto';

/** As fontes que mais de um artigo do guia usa. Cada artigo lista, no fim, as que usou. */
export const FONTES = {
  inscricoes2027: {
    nome: 'Prefeitura de São Paulo: inscrições, datas e regras do carnaval de rua 2027 (01/09/2026)',
    endereco:
      'https://prefeitura.sp.gov.br/web/mooca/w/prefeitura-abre-inscri%C3%A7%C3%B5es-para-o-carnaval-de-rua-2027-nesta-ter%C3%A7a-1%C2%BA-',
  },
  inscritos2027: {
    nome: 'Prefeitura de São Paulo: 741 blocos inscritos para 2027 (02/10/2026)',
    endereco:
      'https://prefeitura.sp.gov.br/web/sampa-news/w/carnaval-2027-prefeitura-antecipa-organiza%C3%A7%C3%A3o-e-741-blocos-est%C3%A3o-inscritos-para-desfilarem-nas-ruas-da-cidade-17-6-a-mais-do-que-na-%C3%BAltima-edi%C3%A7%C3%A3o',
  },
  estrutura2026: {
    nome: 'Prefeitura de São Paulo: a estrutura do carnaval de rua 2026 (30/01/2026)',
    endereco:
      'https://prefeitura.sp.gov.br/w/com-recorde-de-blocos-e-previs%C3%A3o-de-16-5-milh%C3%B5es-de-foli%C3%B5es-prefeitura-prepara-maior-carnaval-do-pa%C3%ADs',
  },
  ivete2026: {
    nome: 'Prefeitura de São Paulo: 1,2 milhão de pessoas com Ivete no Ibirapuera (07/02/2026)',
    endereco:
      'https://prefeitura.sp.gov.br/w/s%C3%A3o-paulo-abre-maior-carnaval-de-rua-do-pa%C3%ADs-com-multid%C3%A3o-ao-som-de-ivete',
  },
  ibirapuera2026: {
    nome: 'Prefeitura de São Paulo: os megablocos do Ibirapuera no fim de semana de carnaval (15/02/2026)',
    endereco:
      'https://prefeitura.sp.gov.br/w/foli%C3%B5es-elogiam-infraestrutura-de-megablocos-no-ibirapuera-circuito-teve-neste-fim-de-semana-tel%C3%B3-pocah-gloria-groove-lauana-prado',
  },
  estacoes2026: {
    nome: 'Diário do Transporte: trens e metrô para chegar aos principais blocos (09/02/2026)',
    endereco:
      'https://diariodotransporte.com.br/2026/02/09/trens-e-metro-sao-melhores-opcoes-para-chegar-aos-principais-blocos-rua-em-sao-paulo-neste-carnaval-confira/',
  },
  madrugada2026: {
    nome: 'Metrópoles: Metrô e CPTM 24 horas no carnaval (10/02/2026)',
    endereco: 'https://www.metropoles.com/sao-paulo/carnaval-metro-cptm-24h-sp',
  },
  proibidos2026: {
    nome: 'BNews São Paulo: o que pode e o que não pode levar aos blocos, segundo a SPTuris (14/02/2026)',
    endereco:
      'https://www.bnewssaopaulo.com.br/noticias/entretenimento/vai-para-os-blocos-em-sp-veja-lista-do-que-pode-e-nao-pode-levar.html',
  },
  banheiros2026: {
    nome: 'IstoÉ (Estadão Conteúdo): falta de banheiro vira queixa em SP (15/02/2026)',
    endereco: 'https://istoe.com.br/falta-de-banheiro-vira-queixa-em-sp-blocos-contratam-sanitario-para-evitar-xixi-na-rua',
  },
  celularSeguro: {
    nome: 'Ministério da Justiça e Segurança Pública: Celular Seguro',
    endereco: 'https://www.gov.br/mj/pt-br/acesso-a-informacao/acoes-e-programas/celular-seguro',
  },
  celularSeguroTeste: {
    nome: 'InfoMoney: instale o Celular Seguro, mas não teste o alerta (10/02/2024)',
    endereco:
      'https://www.infomoney.com.br/consumo/vai-ao-bloco-de-carnaval-instale-o-celular-seguro-mas-nem-pense-em-testar-o-app-saiba-motivo/',
  },
  importunacao: {
    nome: 'Lei nº 13.718/2018, que tornou crime a importunação sexual',
    endereco: 'https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13718.htm',
  },
  megablocos2026: {
    nome: 'SBT News: guia dos megablocos 2026 (07/02/2026)',
    endereco:
      'https://sbtnews.sbt.com.br/noticia/cultura/guia-dos-megablocos-2026-confira-a-agenda-dos-gigantes-em-sp-rj-e-bh-de-07-a-28-de-fevereiro',
  },
} satisfies Record<string, Fonte>;
