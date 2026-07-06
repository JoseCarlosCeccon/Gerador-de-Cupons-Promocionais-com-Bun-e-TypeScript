export interface CupomPromocional {
  id: number;
  codigo: string;              // ex.: "A1B2C3"
  descricao: string;           // ex.: "Desconto em livros de programação"
  descontoPercentual: number;  // ex.: 10
  usos: number;
  criadoEm: string;            // ISO datetime
}

export interface RespostaErro {
  erro: string;
}