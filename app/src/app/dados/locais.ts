import { Local } from './tipos';

/**
 * Os lugares: os grandes pontos do carnaval (os circuitos dos megablocos, como o Parque
 * Ibirapuera) e, para os outros blocos, a subprefeitura. Os que têm os artistas mais famosos
 * vêm primeiro.
 * Arquivo gerado por scripts/dados/gerar_dados.py: não mude à mão.
 */
export const LOCAIS: Local[] = [
  { id: 'ibirapuera', nome: 'Parque Ibirapuera', zona: 'sul' },
  { id: 'marques-de-sao-vicente', nome: 'Av. Marquês de São Vicente', zona: 'oeste' },
  { id: 'laguna', nome: 'Rua Laguna', zona: 'sul' },
  { id: 'ipiranga-sao-joao', nome: 'Av. Ipiranga, São João e República', zona: 'centro' },
  { id: 'paulo-vi', nome: 'Avenida Paulo VI', zona: 'oeste' },
  { id: 'helio-pellegrino', nome: 'Avenida Hélio Pellegrino', zona: 'sul' },
  { id: 'faria-lima', nome: 'Avenida Faria Lima', zona: 'oeste' },
  { id: 'consolacao', nome: 'Rua da Consolação e Baixo Augusta', zona: 'centro' },
  { id: 'henrique-schaumann', nome: 'Rua Henrique Schaumann', zona: 'oeste' },
  { id: 'santana-tucuruvi', nome: 'Santana/Tucuruvi', zona: 'norte' },
  { id: 'paulista', nome: 'Avenida Paulista', zona: 'centro' },
  { id: 'pinheiros', nome: 'Pinheiros', zona: 'oeste' },
  { id: 'miguel-conejo', nome: 'Avenida Miguel Conejo', zona: 'norte' },
  { id: 'jacana-tremembe', nome: 'Jaçanã/Tremembé', zona: 'norte' },
  { id: 'mooca', nome: 'Mooca', zona: 'leste' },
  { id: 'perus', nome: 'Perus', zona: 'norte' },
  { id: 'sao-miguel-paulista', nome: 'São Miguel Paulista', zona: 'leste' },
  { id: 'se', nome: 'Sé', zona: 'centro' },
];
