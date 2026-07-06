// banco.ts

import { Database } from "bun:sqlite";
import type { CupomPromocional } from "./tipos";

const db = new Database("cupons.db");

db.run(`
  CREATE TABLE IF NOT EXISTS cupons (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    codigo TEXT NOT NULL UNIQUE,
    descricao TEXT NOT NULL,
    descontoPercentual INTEGER NOT NULL,
    usos INTEGER NOT NULL DEFAULT 0,
    criadoEm TEXT NOT NULL DEFAULT (datetime('now'))
  );
`);

export function inserirCupom(
  codigo: string,
  descricao: string,
  descontoPercentual: number
): CupomPromocional {
  const stmt = db.prepare(`
    INSERT INTO cupons (codigo, descricao, descontoPercentual)
    VALUES (?, ?, ?)
    RETURNING id, codigo, descricao, descontoPercentual, usos, criadoEm
  `);

  return stmt.get(codigo, descricao, descontoPercentual) as CupomPromocional;
}

export function buscarPorCodigo(codigo: string): CupomPromocional | null {
  const stmt = db.prepare("SELECT * FROM cupons WHERE codigo = ?");
  return (stmt.get(codigo) as CupomPromocional) ?? null;
}

export function registrarUso(codigo: string): void {
  db.prepare("UPDATE cupons SET usos = usos + 1 WHERE codigo = ?").run(codigo);
}

export function listarCupons(): CupomPromocional[] {
  return db
    .prepare("SELECT * FROM cupons ORDER BY id DESC")
    .all() as CupomPromocional[];
}