import { expect, test, describe } from "bun:test";
import {
  gerarCodigo,
  descricaoValida,
  descontoValido,
  //codigoValido,
} from "./util";

describe("gerarCodigo", () => {
  test("gera com 6 caracteres por padrão", () => {
    expect(gerarCodigo()).toHaveLength(6);
  });

  test("gera apenas letras maiúsculas e números", () => {
    expect(gerarCodigo()).toMatch(/^[A-Z0-9]{6}$/);
  });
});

describe("descricaoValida", () => {
  test("aceita descrições com 3 ou mais caracteres", () => {
    expect(descricaoValida("Desconto em livros")).toBe(true);
  });

  test("rejeita descrições vazias", () => {
    expect(descricaoValida("")).toBe(false);
  });
});

describe("descontoValido", () => {
  test("aceita desconto inteiro entre 1 e 90", () => {
    expect(descontoValido(10)).toBe(true);
  });

  test("rejeita desconto igual a zero", () => {
    expect(descontoValido(0)).toBe(false);
  });

  test("rejeita desconto maior que 90", () => {
    expect(descontoValido(100)).toBe(false);
  });

  test("rejeita desconto decimal", () => {
    expect(descontoValido(10.5)).toBe(false);
  });
});

/*describe("codigoValido", () => {
  test("aceita letras maiúsculas e números entre 4 e 10 caracteres", () => {
    expect(codigoValido("IFES10")).toBe(true);
  });

  test("rejeita letras minúsculas", () => {
    expect(codigoValido("ifes10")).toBe(false);
  });

  test("rejeita códigos curtos", () => {
    expect(codigoValido("ABC")).toBe(false);
  });
});*/