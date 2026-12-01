const CHAVE_STORAGE = "controlizze_simulacao_v1";

const salarioInput = document.getElementById("salario");
const btnCalcular = document.getElementById("btn-calcular");
const btnSalvar = document.getElementById("btn-salvar");
const btnReset = document.getElementById("btn-reset");
const avisoEl = document.getElementById("aviso");
const saldoBox = document.getElementById("saldo-box");
const saldoEl = document.getElementById("saldo");
const donutEl = document.getElementById("donut");
const donutTotalEl = document.getElementById("donut-total");

const linhas = Array.from(document.querySelectorAll(".categoria")).map((el) => {
  const id = el.dataset.id;
  const cor = el.dataset.cor || "#a78bfa";
  const pctInicial = Number(el.dataset.pct) || 0;
  const valorEl = el.querySelector(".cat-valor");
  const selectEl = el.querySelector(".cat-select");
  const rangeEl = el.querySelector(".cat-range");
  const pctTextoEl = el.querySelector(".cat-pct");
  const legendaEl = document.getElementById(`leg-${id}`);

  // Preenche o <select> de 0% a 100% de 5 em 5
  for (let p = 0; p <= 100; p += 5) {
    const opt = document.createElement("option");
    opt.value = String(p);
    opt.textContent = `${p}%`;
    if (p === pctInicial) opt.selected = true;
    selectEl.appendChild(opt);
  }

  rangeEl.value = String(pctInicial);
  rangeEl.style.setProperty("--cor", cor);

  return {
    id,
    cor,
    pctInicial,
    el,
    valorEl,
    selectEl,
    rangeEl,
    pctTextoEl,
    legendaEl
  };
});

function formatarBRL(valor) {
  const numero = Number.isFinite(valor) ? valor : 0;
  return numero.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL"
  });
}

// Converte "R$ 2.500,50", "2500.50" ou "2500" em número
function lerSalario() {
  const bruto = salarioInput.value.trim();
  if (!bruto) return 0;

  let limpo = bruto.replace(/[^\d.,-]/g, "");

  if (limpo.includes(",") && limpo.includes(".")) {
    limpo = limpo.replace(/\./g, "").replace(",", ".");
  } else if (limpo.includes(",")) {
    limpo = limpo.replace(",", ".");
  } else if (/^\d{1,3}(\.\d{3})+$/.test(limpo)) {
    limpo = limpo.replace(/\./g, "");
  }

  const num = Number(limpo);
  return Number.isFinite(num) && num >= 0 ? num : 0;
}

function sincronizarLinha(item, novoPct) {
  const pctClamped = Math.max(0, Math.min(100, Number(novoPct) || 0));
  item.selectEl.value = String(pctClamped);
  item.rangeEl.value = String(pctClamped);
  item.pctTextoEl.textContent = `${pctClamped}%`;
  item.rangeEl.style.setProperty("--preenchimento", `${pctClamped}%`);
}

function atualizar(mensagemInfo = "") {
  const salario = lerSalario();
  let somaPct = 0;
  let totalDistribuido = 0;
  const fatias = [];

  linhas.forEach((item) => {
    const pct = Number(item.selectEl.value) || 0;
    sincronizarLinha(item, pct);

    const valorCategoria = (salario * pct) / 100;
    item.valorEl.textContent = formatarBRL(valorCategoria);
    if (item.legendaEl) {
      item.legendaEl.textContent = formatarBRL(valorCategoria);
    }

    if (pct > 0) {
      const inicio = somaPct;
      const fim = somaPct + pct;
      fatias.push(`${item.cor} ${inicio}% ${fim}%`);
    }

    somaPct += pct;
    totalDistribuido += valorCategoria;
  });

  const saldoRestante = salario - totalDistribuido;
  saldoEl.textContent = formatarBRL(saldoRestante);
  saldoBox.classList.toggle("negativo", somaPct > 100 || saldoRestante < -0.009);

  donutTotalEl.textContent = formatarBRL(totalDistribuido);

  if (somaPct === 0) {
    donutEl.style.background = "conic-gradient(rgba(255, 255, 255, 0.12) 0 100%)";
  } else if (somaPct < 100) {
    donutEl.style.background = `conic-gradient(${fatias.join(", ")}, rgba(255, 255, 255, 0.12) ${somaPct}% 100%)`;
  } else {
    let anguloAtual = 0;
    const fatiasNormalizadas = linhas
      .map((item) => {
        const pct = Number(item.selectEl.value) || 0;
        if (pct <= 0) return null;
        const proporcao = (pct / somaPct) * 100;
        const inicio = anguloAtual;
        const fim = anguloAtual + proporcao;
        anguloAtual = fim;
        return `${item.cor} ${inicio.toFixed(2)}% ${fim.toFixed(2)}%`;
      })
      .filter(Boolean);
    donutEl.style.background = `conic-gradient(${fatiasNormalizadas.join(", ")})`;
  }

  if (somaPct > 100) {
    avisoEl.textContent = `A soma está em ${somaPct}% (passou de 100%). Ajuste as porcentagens.`;
    avisoEl.classList.add("erro");
  } else {
    avisoEl.textContent =
      mensagemInfo ||
      (somaPct < 100
        ? `Total distribuído: ${somaPct}% (${100 - somaPct}% não alocado).`
        : "Distribuição completa: 100%.");
    avisoEl.classList.remove("erro");
  }
}

linhas.forEach((item) => {
  item.selectEl.addEventListener("change", () => {
    sincronizarLinha(item, item.selectEl.value);
    atualizar();
  });

  item.rangeEl.addEventListener("input", () => {
    sincronizarLinha(item, item.rangeEl.value);
    atualizar();
  });
});

salarioInput.addEventListener("input", () => atualizar());

btnCalcular.addEventListener("click", () => {
  const valor = lerSalario();
  if (valor > 0) {
    salarioInput.value = formatarBRL(valor);
  }
  atualizar(valor > 0 ? "Divisão calculada." : "Digite um valor de salário maior que R$ 0,00.");
});

btnSalvar.addEventListener("click", () => {
  const dados = {
    salario: lerSalario(),
    porcentagens: linhas.map((item) => ({
      id: item.id,
      pct: Number(item.selectEl.value) || 0
    }))
  };
  localStorage.setItem(CHAVE_STORAGE, JSON.stringify(dados));
  atualizar("Simulação salva neste navegador.");
});

btnReset.addEventListener("click", () => {
  salarioInput.value = "";
  linhas.forEach((item) => {
    sincronizarLinha(item, item.pctInicial);
  });
  localStorage.removeItem(CHAVE_STORAGE);
  atualizar("Valores redefinidos para o padrão.");
});

function carregarSalvo() {
  try {
    const raw = localStorage.getItem(CHAVE_STORAGE);
    if (!raw) return;
    const dados = JSON.parse(raw);
    if (typeof dados.salario === "number" && dados.salario > 0) {
      salarioInput.value = formatarBRL(dados.salario);
    }
    if (Array.isArray(dados.porcentagens)) {
      dados.porcentagens.forEach((entry) => {
        const alvo = linhas.find((l) => l.id === entry.id);
        if (alvo && typeof entry.pct === "number") {
          sincronizarLinha(alvo, entry.pct);
        }
      });
    }
  } catch {
    // Ignora dados corrompidos no localStorage
  }
}

carregarSalvo();
atualizar();