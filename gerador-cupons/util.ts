const ALFABETO = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";

export function gerarCodigo(tamanho: number = 6): string {
  let codigo = "";

  for (let i = 0; i < tamanho; i++) {
    const indice = Math.floor(Math.random() * ALFABETO.length);
    codigo += ALFABETO[indice];
  }

  return codigo;
}

export function descricaoValida(descricao: unknown): descricao is string {
  return typeof descricao === "string" && descricao.trim().length >= 3;
}

export function descontoValido(valor: unknown): valor is number {
  return (
    typeof valor === "number" &&
    Number.isInteger(valor) &&
    valor >= 1 &&
    valor <= 90
  );
}