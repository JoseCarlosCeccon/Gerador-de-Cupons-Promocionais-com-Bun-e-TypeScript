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

const porta = Number(Bun.env.PORTA ?? 3000);

const servidor = Bun.serve({
    port: porta,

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

        // GET /app.js -> serve o JavaScript do frontend
        if (metodo === "GET" && caminho === "/app.js") {
            return new Response(Bun.file("./public/app.js"), {
                headers: {
                    "Content-Type": "application/javascript; charset=utf-8",
                },
            });
        }

        return erro("Rota não encontrada", 404);
    },
});

console.log(`■ Servidor pronto em http://localhost:${servidor.port}`);
