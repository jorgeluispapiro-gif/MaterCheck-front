const API_BASE = "http://127.0.0.1:5000";
const USUARIO_DEMONSTRATIVO_ID = 1;
const CHECKLIST_OFICIAL_ID = 1;

let execucaoAtualId = null;
let itensChecklist = [];

const elementos = {
    botaoMensagem: document.querySelector("#botaoMensagem"),
    botaoIniciar: document.querySelector("#botaoIniciar"),
    textoMensagem: document.querySelector("#textoMensagem"),
    aviso: document.querySelector("#aviso"),
    estadoExecucao: document.querySelector("#estadoExecucao"),
    listaItens: document.querySelector("#listaItens"),
    percentualConcluido: document.querySelector("#percentualConcluido"),
    preenchimentoProgresso: document.querySelector("#preenchimentoProgresso"),
    totalItens: document.querySelector("#totalItens"),
    itensConcluidos: document.querySelector("#itensConcluidos"),
    itensPendentes: document.querySelector("#itensPendentes"),
    itensNaoConformes: document.querySelector("#itensNaoConformes"),
    itensNaoAplica: document.querySelector("#itensNaoAplica")
};

function mostrarAviso(mensagem) {
    elementos.aviso.textContent = mensagem;
    elementos.aviso.hidden = false;
}

function limparAviso() {
    elementos.aviso.textContent = "";
    elementos.aviso.hidden = true;
}

async function chamarApi(caminho, opcoes = {}) {
    const resposta = await fetch(`${API_BASE}${caminho}`, {
        headers: {
            "Content-Type": "application/json"
        },
        ...opcoes
    });

    const dados = await resposta.json();

    if (!resposta.ok) {
        const erro = new Error(dados.mensagem || "Não foi possível concluir a operação.");
        erro.status = resposta.status;
        erro.dados = dados;
        throw erro;
    }

    return dados;
}

async function carregarMensagemApoio() {
    try {
        elementos.textoMensagem.textContent = "Carregando mensagem...";
        const mensagem = await chamarApi("/api/mensagens/apoio");
        elementos.textoMensagem.textContent = mensagem.texto;
    } catch (erro) {
        elementos.textoMensagem.textContent = "Não foi possível carregar uma mensagem de apoio agora.";
    }
}

async function iniciarChecklist() {
    limparAviso();
    elementos.botaoIniciar.disabled = true;
    elementos.botaoIniciar.textContent = "Iniciando...";

    try {
        const execucao = await chamarApi("/api/execucoes", {
            method: "POST",
            body: JSON.stringify({
                usuario_id: USUARIO_DEMONSTRATIVO_ID,
                checklist_id: CHECKLIST_OFICIAL_ID
            })
        });

        execucaoAtualId = execucao.id;
        elementos.estadoExecucao.textContent = `Execução ${execucaoAtualId} iniciada.`;

        await carregarItensChecklist();
        await atualizarMetricas();
    } catch (erro) {
        if (erro.status === 404) {
            mostrarAviso("Usuário demonstrativo 1 não encontrado. Crie um usuário pelo Swagger antes de usar o frontend.");
        } else {
            mostrarAviso("Não foi possível iniciar o checklist. Verifique se a API Flask está ligada em http://127.0.0.1:5000.");
        }
    } finally {
        elementos.botaoIniciar.disabled = false;
        elementos.botaoIniciar.textContent = "Iniciar checklist";
    }
}

async function carregarItensChecklist() {
    itensChecklist = await chamarApi(`/api/checklists/${CHECKLIST_OFICIAL_ID}/itens`);
    renderizarItens();
}

function renderizarItens() {
    elementos.listaItens.innerHTML = "";

    itensChecklist.forEach((item) => {
        const card = document.createElement("article");
        card.className = "item-card";
        card.dataset.itemId = item.id;

        card.innerHTML = `
            <div>
                <p class="item-texto">${item.texto}</p>
                <span class="item-meta">Item ${item.ordem}</span>
            </div>
            <div class="controle-item">
                <select aria-label="Status do item">
                    <option value="pendente">Pendente</option>
                    <option value="concluido">Concluído</option>
                    <option value="nao_conforme">Não conforme</option>
                    <option value="nao_aplica">Não se aplica</option>
                </select>
                <textarea placeholder="Anotação ou comentário"></textarea>
                <button class="botao-salvar" type="button">Salvar</button>
            </div>
        `;

        const botaoSalvar = card.querySelector(".botao-salvar");
        botaoSalvar.addEventListener("click", () => salvarRespostaItem(card));

        elementos.listaItens.appendChild(card);
    });
}

async function salvarRespostaItem(card) {
    if (!execucaoAtualId) {
        mostrarAviso("Inicie o checklist antes de salvar respostas.");
        return;
    }

    const itemId = Number(card.dataset.itemId);
    const select = card.querySelector("select");
    const textarea = card.querySelector("textarea");
    const botao = card.querySelector(".botao-salvar");

    botao.disabled = true;
    botao.textContent = "Salvando...";

    try {
        await chamarApi(`/api/execucoes/${execucaoAtualId}/respostas`, {
            method: "POST",
            body: JSON.stringify({
                item_id: itemId,
                status: select.value,
                comentario: textarea.value
            })
        });

        limparAviso();
        botao.textContent = "Salvo";
        await atualizarMetricas();

        setTimeout(() => {
            botao.textContent = "Salvar";
        }, 1000);
    } catch (erro) {
        mostrarAviso("Não foi possível salvar este item. Confira a API e tente novamente.");
        botao.textContent = "Salvar";
    } finally {
        botao.disabled = false;
    }
}

async function atualizarMetricas() {
    if (!execucaoAtualId) {
        return;
    }

    const metricas = await chamarApi(`/api/execucoes/${execucaoAtualId}/metricas`);
    const percentual = metricas.percentual_concluido || 0;

    elementos.percentualConcluido.textContent = `${percentual}%`;
    elementos.preenchimentoProgresso.style.width = `${percentual}%`;
    elementos.totalItens.textContent = metricas.total_itens;
    elementos.itensConcluidos.textContent = metricas.concluidos;
    elementos.itensPendentes.textContent = metricas.pendentes;
    elementos.itensNaoConformes.textContent = metricas.nao_conformes;
    elementos.itensNaoAplica.textContent = metricas.nao_aplica;
}

elementos.botaoMensagem.addEventListener("click", carregarMensagemApoio);
elementos.botaoIniciar.addEventListener("click", iniciarChecklist);

carregarMensagemApoio();
