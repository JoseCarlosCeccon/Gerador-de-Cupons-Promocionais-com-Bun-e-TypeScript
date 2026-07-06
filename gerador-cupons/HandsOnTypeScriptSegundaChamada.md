# Desenvolvimento Web

## Curso de Sistemas de Informação :: Ifes

### Atividade Prática — TypeScript + Bun

**Carga horária:** 1h 40min
**Modalidade:** prática em laboratório
**Tema:** Gerador de Cupons Promocionais com Bun e TypeScript

---

# Atividade Prática

## Construindo um Gerador de Cupons Promocionais com Bun e TypeScript

**Duração:** 1h 40min
**Modalidade:** Individual
**Stack:** Bun · TypeScript · SQLite embutido · HTML/JS
**Pré-requisitos:** Bun ≥ 1.1, editor de código, navegador, terminal
**Entrega:** Arquivo ZIP com código-fonte (sem pasta node_modules)

---

## Contextualização

Cupons promocionais são recursos muito usados em lojas virtuais, sistemas de eventos, plataformas de cursos, restaurantes, aplicativos de delivery e campanhas de marketing. Um cupom normalmente possui um **código único**, uma **descrição**, um **percentual de desconto**, uma **data de criação** e uma **quantidade de usos**.

Nesta atividade, vocês irão construir um gerador funcional de cupons promocionais usando **Bun**, **TypeScript**, **SQLite** e uma interface HTML simples. O sistema permitirá criar cupons, listar os cupons cadastrados e acessar um cupom pelo seu código, registrando automaticamente seu uso.

A atividade trabalha conceitos fundamentais de desenvolvimento backend moderno: rotas HTTP, persistência em banco de dados, geração de identificadores únicos, validação de entradas, respostas JSON, tipagem estática e integração com frontend.

---

## Objetivos de Aprendizagem

Ao final desta atividade, você deverá ser capaz de:

* Configurar um projeto TypeScript do zero usando o runtime Bun.
* Implementar um servidor HTTP com `Bun.serve()` e roteamento manual.
* Persistir dados em SQLite usando a API nativa `bun:sqlite`.
* Aplicar tipagem estática com TypeScript em modelos de dados e respostas HTTP.
* Validar entradas, tratar erros e retornar respostas JSON apropriadas.
* Construir um frontend HTML simples que consome a sua própria API.
* Organizar o código em arquivos separados por responsabilidade.

---

# Preparação do Ambiente

Antes de começar, verifique se o Bun está instalado executando:

```bash
bun --version
```

Caso ainda não tenha o Bun instalado:

```bash
# Linux / macOS
curl -fsSL https://bun.sh/install | bash
```

```powershell
# Windows PowerShell
powershell -c "irm bun.sh/install.ps1 | iex"
```

Depois, verifique novamente:

```bash
bun --version
```

**Dica:** o Bun executa arquivos `.ts` diretamente, sem etapa manual de transpilação. Não é necessário instalar TypeScript, `ts-node`, Express, Nodemon ou bibliotecas externas para SQLite.

---

# Parte 1 — Inicializando o Projeto

## Tempo sugerido: 15 min

---

## Passo 1.1 — Criar o projeto

Abra o terminal do Windows, crie a pasta do projeto, inicialize com o Bun e abra o projeto com o VSCode:

```bash
mkdir gerador-cupons
cd gerador-cupons
bun init -y
code .
```

O comando `bun init -y` cria automaticamente arquivos como:

* `package.json`
* `tsconfig.json`
* `index.ts`
* `.gitignore`

Apague o conteúdo de `index.ts`. Vamos escrever o código do zero.

---

## Passo 1.2 — Primeiro servidor HTTP

Edite o arquivo `index.ts` com o servidor mais simples possível:

```ts
// index.ts

const servidor = Bun.serve({
  port: 3000,

  fetch(req: Request): Response {
    return new Response("Olá, Bun + TypeScript!");
  },
});

console.log(`Servidor rodando em http://localhost:${servidor.port}`);
```

Execute em modo de desenvolvimento:

```bash
bun --hot index.ts
```

Abra no navegador:

```text
http://localhost:3000
```

Você deverá ver a mensagem:

```text
Olá, Bun + TypeScript!
```

Altere a mensagem, salve o arquivo e recarregue a página. Observe que o servidor atualiza automaticamente por causa da flag `--hot`.

---

## Reflexão

Compare a quantidade de código com uma aplicação equivalente usando Node.js + Express. Quantas dependências você economizou usando o Bun?

---

# Parte 2 — Banco de Dados com SQLite

## Tempo sugerido: 15 min

O Bun traz suporte nativo ao SQLite por meio do módulo `bun:sqlite`. Vamos criar um arquivo separado para isolar a camada de dados.

---

## Passo 2.1 — Tipos do domínio

Crie o arquivo `tipos.ts`:

```ts
// tipos.ts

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
```

---

## Passo 2.2 — Camada de banco de dados

Crie o arquivo `banco.ts`:

```ts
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
```

---

## Atenção

Repare no uso de **prepared statements** com `?`.

Eles são essenciais para evitar SQL Injection. Concatenar strings com dados recebidos do usuário dentro de comandos SQL é uma falha grave de segurança.

---

# Parte 3 — Construindo a API HTTP

## Tempo sugerido: 20 min

---

## Passo 3.1 — Funções auxiliares

Crie o arquivo `util.ts`:

```ts
// util.ts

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
```

As regras usadas serão:

* A descrição deve ter pelo menos 3 caracteres.
* O desconto deve ser um número inteiro entre 1 e 90.
* O código do cupom será gerado automaticamente com letras maiúsculas e números.

---

## Passo 3.2 — Reescrevendo o servidor principal

Substitua o conteúdo de `index.ts` pelo código abaixo:

```ts
// index.ts

import {
  inserirCupom,
  buscarPorCodigo,
  registrarUso,
  listarCupons,
} from "./banco";

import {
  gerarCodigo,
  descricaoValida,
  descontoValido,
} from "./util";

import type {
  CupomPromocional,
  RespostaErro,
} from "./tipos";

function json(dados: unknown, status: number = 200): Response {
  return new Response(JSON.stringify(dados, null, 2), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
    },
  });
}

function erro(mensagem: string, status: number): Response {
  const resp: RespostaErro = { erro: mensagem };
  return json(resp, status);
}

function paginaCupom(cupom: CupomPromocional): Response {
  const html = `
<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <title>Cupom ${cupom.codigo}</title>
  <style>
    body {
      font-family: system-ui;
      max-width: 600px;
      margin: 40px auto;
      padding: 0 20px;
      background: #f8fafc;
    }

    .cupom {
      background: white;
      border: 2px dashed #0d4f3c;
      border-radius: 12px;
      padding: 24px;
      text-align: center;
      box-shadow: 0 4px 12px rgba(0,0,0,0.08);
    }

    .codigo {
      font-size: 36px;
      font-weight: bold;
      color: #0d4f3c;
      letter-spacing: 2px;
    }

    .desconto {
      font-size: 28px;
      color: #c2410c;
      margin: 16px 0;
    }

    .info {
      color: #475569;
      margin-top: 12px;
    }

    a {
      color: #0d4f3c;
    }
  </style>
</head>
<body>
  <div class="cupom">
    <h1>Cupom Promocional</h1>
    <div class="codigo">${cupom.codigo}</div>
    <div class="desconto">${cupom.descontoPercentual}% de desconto</div>
    <p>${cupom.descricao}</p>
    <p class="info">Usos registrados: ${cupom.usos}</p>
    <p class="info">Criado em: ${cupom.criadoEm}</p>
    <p><a href="/">Voltar para a página inicial</a></p>
  </div>
</body>
</html>
`;

  return new Response(html, {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
    },
  });
}

const servidor = Bun.serve({
  port: 3000,

  async fetch(req: Request): Promise<Response> {
    const url = new URL(req.url);
    const caminho = url.pathname;
    const metodo = req.method;

    // POST /api/cupons -> cria novo cupom
    if (metodo === "POST" && caminho === "/api/cupons") {
      const corpo = await req.json() as {
        descricao?: string;
        descontoPercentual?: number;
      };

      if (!descricaoValida(corpo.descricao)) {
        return erro("Descrição inválida. Informe pelo menos 3 caracteres.", 400);
      }

      if (!descontoValido(corpo.descontoPercentual)) {
        return erro("Desconto inválido. Informe um número inteiro entre 1 e 90.", 400);
      }

      const codigo = gerarCodigo();

      const registro = inserirCupom(
        codigo,
        corpo.descricao.trim(),
        corpo.descontoPercentual
      );

      return json(registro, 201);
    }

    // GET /api/cupons -> lista todos os cupons
    if (metodo === "GET" && caminho === "/api/cupons") {
      return json(listarCupons());
    }

    // GET /:codigo -> exibe o cupom e registra um uso
    if (metodo === "GET" && /^\/[A-Z0-9]{4,10}$/.test(caminho)) {
      const codigo = caminho.slice(1);

      const registro = buscarPorCodigo(codigo);

      if (!registro) {
        return erro("Cupom não encontrado", 404);
      }

      registrarUso(codigo);

      const cupomAtualizado: CupomPromocional = {
        ...registro,
        usos: registro.usos + 1,
      };

      return paginaCupom(cupomAtualizado);
    }

    // GET / -> serve o frontend
    if (metodo === "GET" && caminho === "/") {
      return new Response(Bun.file("./public/index.html"));
    }

    return erro("Rota não encontrada", 404);
  },
});

console.log(`■ Servidor pronto em http://localhost:${servidor.port}`);
```

---

## Passo 3.3 — Testando com curl

Com o servidor rodando:

```bash
bun --hot index.ts
```

Abra um novo terminal do tipo **Git Bash** e teste (não funciona no terminal PowerShell):

```bash
# Criar um cupom
curl -X POST http://localhost:3000/api/cupons \
  -H "Content-Type: application/json" \
  -d '{"descricao": "Desconto em livros de auto-ajuda", "descontoPercentual": 15}'
```

A resposta deverá ser parecida com:

```json
{
  "id": 1,
  "codigo": "A1B2C3",
  "descricao": "Desconto em livros de auto-ajuda",
  "descontoPercentual": 15,
  "usos": 0,
  "criadoEm": "2026-07-06 10:30:00"
}
```

Agora liste os cupons cadastrados:

```bash
curl http://localhost:3000/api/cupons
```

Por fim, acesse o cupom pelo código retornado:

```bash
curl http://localhost:3000/A1B2C3
```

No navegador, você também pode acessar:

```text
http://localhost:3000/A1B2C3
```

Sempre que esse endereço for acessado, o sistema deverá registrar mais um uso para o cupom.

---

# Parte 4 — Frontend Simples

## Tempo sugerido: 15 min

Vamos criar uma página HTML que consome a API.

Crie a pasta `public/`:

```bash
mkdir public
```

Dentro dela, crie o arquivo `index.html`:

```html
<!-- public/index.html -->

<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <title>Gerador de Cupons</title>

  <style>
    body {
      font-family: system-ui;
      max-width: 700px;
      margin: 40px auto;
      padding: 0 20px;
      background: #f8fafc;
    }

    h1 {
      color: #0d4f3c;
    }

    .formulario {
      display: grid;
      gap: 10px;
      margin-bottom: 20px;
      background: white;
      padding: 20px;
      border-radius: 8px;
      border-left: 4px solid #1a8870;
    }

    input, button {
      font-size: 16px;
      padding: 10px;
    }

    button {
      background: #0d4f3c;
      color: white;
      border: none;
      cursor: pointer;
      border-radius: 4px;
    }

    button:hover {
      background: #0b3f30;
    }

    .resultado {
      margin-top: 20px;
      padding: 12px;
      background: #eef6f3;
      border-left: 4px solid #1a8870;
    }

    table {
      width: 100%;
      border-collapse: collapse;
      margin-top: 30px;
      background: white;
    }

    th, td {
      padding: 8px;
      border-bottom: 1px solid #ddd;
      text-align: left;
    }

    th {
      background: #0d4f3c;
      color: white;
    }

    a {
      color: #0d4f3c;
      font-weight: bold;
    }
  </style>
</head>

<body>
  <h1>■ Gerador de Cupons Promocionais</h1>

  <div class="formulario">
    <input
      id="descricao"
      type="text"
      placeholder="Descrição do cupom. Ex.: Desconto em livros de programação"
    >

    <input
      id="desconto"
      type="number"
      min="1"
      max="90"
      placeholder="Percentual de desconto. Ex.: 15"
    >

    <button id="btn">Gerar Cupom</button>
  </div>

  <div id="resultado"></div>

  <h2>Cupons cadastrados</h2>

  <table id="tabela">
    <thead>
      <tr>
        <th>Código</th>
        <th>Descrição</th>
        <th>Desconto</th>
        <th>Usos</th>
      </tr>
    </thead>

    <tbody></tbody>
  </table>

  <script src="app.js"></script>
</body>
</html>
```

Agora crie o arquivo `public/app.js`:

```js
// public/app.js

const btn = document.getElementById("btn");
const inputDescricao = document.getElementById("descricao");
const inputDesconto = document.getElementById("desconto");
const resultado = document.getElementById("resultado");
const tbody = document.querySelector("#tabela tbody");

function escaparHtml(texto) {
  const div = document.createElement("div");
  div.textContent = texto;
  return div.innerHTML;
}

async function carregarLista() {
  const resp = await fetch("/api/cupons");
  const lista = await resp.json();

  tbody.innerHTML = lista.map(c => `
    <tr>
      <td>
        <a href="/${c.codigo}" target="_blank">${c.codigo}</a>
      </td>
      <td>${escaparHtml(c.descricao)}</td>
      <td>${c.descontoPercentual}%</td>
      <td>${c.usos}</td>
    </tr>
  `).join("");
}

btn.addEventListener("click", async () => {
  const descricao = inputDescricao.value;
  const descontoPercentual = Number(inputDesconto.value);

  const resp = await fetch("/api/cupons", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      descricao,
      descontoPercentual,
    }),
  });

  const dados = await resp.json();

  if (!resp.ok) {
    resultado.innerHTML = `
      <div class="resultado">
        ■ ${dados.erro}
      </div>
    `;
    return;
  }

  const link = `${location.origin}/${dados.codigo}`;

  resultado.innerHTML = `
    <div class="resultado">
      ■ Cupom gerado:
      <a href="${link}" target="_blank">${dados.codigo}</a>
      —
      ${dados.descontoPercentual}% de desconto
    </div>
  `;

  inputDescricao.value = "";
  inputDesconto.value = "";

  carregarLista();
});

carregarLista();
```

---

## Passo 4.1 — Servindo o arquivo `app.js`

No arquivo `index.ts`, adicione esta rota **antes** do `return erro("Rota não encontrada", 404);`:

```ts
// GET /app.js -> serve o JavaScript do frontend
if (metodo === "GET" && caminho === "/app.js") {
  return new Response(Bun.file("./public/app.js"), {
    headers: {
      "Content-Type": "application/javascript; charset=utf-8",
    },
  });
}
```

O trecho final do roteador ficará assim:

```ts
// GET / -> serve o frontend
if (metodo === "GET" && caminho === "/") {
  return new Response(Bun.file("./public/index.html"));
}

// GET /app.js -> serve o JavaScript do frontend
if (metodo === "GET" && caminho === "/app.js") {
  return new Response(Bun.file("./public/app.js"), {
    headers: {
      "Content-Type": "application/javascript; charset=utf-8",
    },
  });
}

return erro("Rota não encontrada", 404);
```

---

## Checkpoint

Acesse:

```text
http://localhost:3000
```

Você deve conseguir:

* Informar a descrição do cupom.
* Informar o percentual de desconto.
* Gerar um código automaticamente.
* Ver a lista de cupons atualizar.
* Clicar no código do cupom.
* Abrir a página pública do cupom.
* Ver o contador de usos aumentar.

Mostre o resultado ao professor antes de prosseguir para os desafios.

---

# Parte 5 — Desafios de Extensão

## Tempo sugerido: 20 min

Escolha pelo menos **dois** dos desafios abaixo e implemente. Eles compõem parte da nota da atividade.

Neste código-base, os desafios **A — Códigos personalizados** e **D — Testes automatizados** estão implementados.

---

## Desafio A — Códigos personalizados

Permita que o usuário informe opcionalmente um `codigo` no corpo da requisição `POST /api/cupons`.

Exemplo:

```json
{
  "codigo": "IFES10",
  "descricao": "Desconto especial para alunos do Ifes",
  "descontoPercentual": 10
}
```

Regras:

* O código deve conter apenas letras maiúsculas e números.
* O código deve ter entre 4 e 10 caracteres.
* Se o código já existir, retorne `409 Conflict`.
* Se o código não for informado, gere automaticamente como antes.

Sugestão de função em `util.ts`:

```ts
export function codigoValido(codigo: unknown): codigo is string {
  return typeof codigo === "string" && /^[A-Z0-9]{4,10}$/.test(codigo);
}
```

Depois, atualize o `index.ts`.

Primeiro, importe `codigoValido` junto com as demais funções de `util.ts`:

```ts
import {
  gerarCodigo,
  descricaoValida,
  descontoValido,
  codigoValido,
} from "./util";
```

Antes da função `paginaCupom`, crie uma função auxiliar para evitar colisão entre códigos gerados automaticamente:

```ts
function gerarCodigoUnico(): string {
  let codigo = gerarCodigo();

  while (buscarPorCodigo(codigo)) {
    codigo = gerarCodigo();
  }

  return codigo;
}
```

Na rota `POST /api/cupons`, altere o tipo do corpo da requisição para aceitar `codigo` opcional:

```ts
const corpo = await req.json() as {
  codigo?: string;
  descricao?: string;
  descontoPercentual?: number;
};
```

Ainda dentro da rota `POST /api/cupons`, valide o código antes das validações de descrição e desconto:

```ts
if (corpo.codigo !== undefined && !codigoValido(corpo.codigo)) {
  return erro(
    "Código inválido. Use apenas letras maiúsculas e números, entre 4 e 10 caracteres.",
    400
  );
}
```

Por fim, substitua a linha que gerava o código automaticamente:

```ts
const codigo = gerarCodigo();
```

por este bloco:

```ts
const codigo = corpo.codigo ?? gerarCodigoUnico();

if (buscarPorCodigo(codigo)) {
  return erro("Código já cadastrado", 409);
}
```

Teste criando um cupom com código personalizado:

```bash
curl -X POST http://localhost:3000/api/cupons \
  -H "Content-Type: application/json" \
  -d '{"codigo": "IFES10", "descricao": "Desconto especial para alunos do Ifes", "descontoPercentual": 10}'
```

Repita o mesmo comando. Na segunda tentativa, a API deve responder com status `409 Conflict`.

---

## Desafio B — Página de estatísticas

Crie a rota:

```text
GET /stats/:codigo
```

Ela deve retornar uma página HTML com:

* Código do cupom.
* Descrição.
* Percentual de desconto.
* Data de criação.
* Quantidade de usos.
* QR Code apontando para a página pública do cupom.

Você pode usar a API pública:

```text
https://api.qrserver.com/v1/create-qr-code/?size=160x160&data=URL_DO_CUPOM
```

Exemplo de imagem HTML:

```html
<img src="https://api.qrserver.com/v1/create-qr-code/?size=160x160&data=http://localhost:3000/IFES10">
```

---

## Desafio C — Expiração de cupons

Adicione uma coluna opcional `expiraEm` na tabela `cupons`.

Quando preenchida, o sistema deve verificar se o cupom está expirado.

Regras:

* Se o cupom não tiver data de expiração, ele continua válido.
* Se o cupom estiver expirado, a rota `GET /:codigo` deve retornar `410 Gone`.
* O cupom expirado não deve ter o contador de usos incrementado.

Exemplo de resposta:

```json
{
  "erro": "Cupom expirado"
}
```

---

## Desafio D — Testes automatizados

Use o test runner embutido do Bun para cobrir funções de `util.ts`.

Crie o arquivo `util.test.ts`:

```ts
// util.test.ts

import { expect, test, describe } from "bun:test";
import {
  gerarCodigo,
  descricaoValida,
  descontoValido,
  codigoValido,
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

describe("codigoValido", () => {
  test("aceita letras maiúsculas e números entre 4 e 10 caracteres", () => {
    expect(codigoValido("IFES10")).toBe(true);
  });

  test("rejeita letras minúsculas", () => {
    expect(codigoValido("ifes10")).toBe(false);
  });

  test("rejeita códigos curtos", () => {
    expect(codigoValido("ABC")).toBe(false);
  });
});
```

Execute com:

```bash
bun test
```

---

## Desafio E — Variáveis de ambiente

Crie um arquivo `.env`:

```env
PORTA=3000
```

Altere o servidor para ler a porta usando `Bun.env.PORTA`.

Exemplo:

```ts
const porta = Number(Bun.env.PORTA ?? 3000);

const servidor = Bun.serve({
  port: porta,

  async fetch(req: Request): Promise<Response> {
    // rotas
  },
});
```

Documente no `README.md` como alterar a porta da aplicação.

---

# Critérios de Avaliação

| Critério                                                            | Peso |
| ------------------------------------------------------------------- | ---: |
| Servidor funcional com todas as rotas obrigatórias das Partes 1 a 3 |  30% |
| Persistência correta em SQLite e uso de prepared statements         |  20% |
| Frontend integrado e funcional da Parte 4                           |  20% |
| Implementação de pelo menos 2 desafios da Parte 5                   |  20% |
| Organização do código, README e arquivo ZIP                         |  10% |

---

# Rotas Obrigatórias

A aplicação deve implementar, no mínimo:

| Método | Rota          | Descrição                          |
| ------ | ------------- | ---------------------------------- |
| `POST` | `/api/cupons` | Cadastra um novo cupom promocional |
| `GET`  | `/api/cupons` | Lista todos os cupons cadastrados  |
| `GET`  | `/:codigo`    | Exibe o cupom e registra um uso    |
| `GET`  | `/`           | Exibe o frontend                   |
| `GET`  | `/app.js`     | Serve o JavaScript do frontend     |

---

# Entrega

Envie no AVA um arquivo ZIP contendo a pasta completa da aplicação desenvolvida, **sem a pasta node_modules**.

---

# Sugestão de Estrutura Final do Projeto

```text
gerador-cupons/
├── banco.ts
├── index.ts
├── tipos.ts
├── util.ts
├── util.test.ts
├── cupons.db
├── package.json
├── tsconfig.json
├── README.md
└── public/
    ├── index.html
    └── app.js
```

O arquivo `cupons.db` será criado automaticamente quando a aplicação rodar pela primeira vez.

---

# Bons estudos!

Lembrem-se: dúvidas pontuais durante a aula valem mais do que horas depois travados em casa. Chamem o professor.
