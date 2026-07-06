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