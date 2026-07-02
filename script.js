const API_BASE = "http://127.0.0.1:5000";
const USUARIO_INICIAL_ID = 1;
const CHECKLIST_INICIAL_ID = 1;
const CHAVE_USUARIOS_FRONT = "matercheck_usuarios_criados_front";

let usuarioAtualId = USUARIO_INICIAL_ID;
let checklistAtualId = CHECKLIST_INICIAL_ID;
let execucaoAtualId = null;
let itensChecklist = [];
let checklistsDisponiveis = [];
let respostasPorItem = new Map();

const elementos = {
    botaoMensagem: document.querySelector("#botaoMensagem"),
    botaoIniciar: document.querySelector("#botaoIniciar"),
    botaoCancelarExecucao: document.querySelector("#botaoCancelarExecucao"),
    botaoCarregarUsuarios: document.querySelector("#botaoCarregarUsuarios"),
    botaoCarregarChecklists: document.querySelector("#botaoCarregarChecklists"),
    botaoCarregarExecucoes: document.querySelector("#botaoCarregarExecucoes"),
    formUsuario: document.querySelector("#formUsuario"),
    formChecklist: document.querySelector("#formChecklist"),
    nomeUsuario: document.querySelector("#nomeUsuario"),
    emailUsuario: document.querySelector("#emailUsuario"),
    tituloChecklist: document.querySelector("#tituloChecklist"),
    descricaoChecklist: document.querySelector("#descricaoChecklist"),
    textoMensagem: document.querySelector("#textoMensagem"),
    aviso: document.querySelector("#aviso"),
    tituloChecklistAtual: document.querySelector("#tituloChecklistAtual"),
    descricaoChecklistAtual: document.querySelector("#descricaoChecklistAtual"),
    usuarioAtualTexto: document.querySelector("#usuarioAtualTexto"),
    estadoExecucao: document.querySelector("#estadoExecucao"),
    listaItens: document.querySelector("#listaItens"),
    listaUsuarios: document.querySelector("#listaUsuarios"),
    listaChecklists: document.querySelector("#listaChecklists"),
    listaExecucoes: document.querySelector("#listaExecucoes"),
    percentualConcluido: document.querySelector("#percentualConcluido"),
    preenchimentoProgresso: document.querySelector("#preenchimentoProgresso"),
    totalItens: document.querySelector("#totalItens"),
    itensConcluidos: document.querySelector("#itensConcluidos"),
    itensPendentes: document.querySelector("#itensPendentes"),
    itensNaoConformes: document.querySelector("#itensNaoConformes"),
    itensNaoAplica: document.querySelector("#itensNaoAplica")
};

function obterUsuariosCriadosNoFront() {
    const valorSalvo = localStorage.getItem(CHAVE_USUARIOS_FRONT);
    return valorSalvo ? JSON.parse(valorSalvo) : [];
}

function salvarUsuarioCriadoNoFront(id) {
    const ids = obterUsuariosCriadosNoFront();

    if (!ids.includes(id)) {
        ids.push(id);
        localStorage.setItem(CHAVE_USUARIOS_FRONT, JSON.stringify(ids));
    }
}

function removerUsuarioCriadoNoFront(id) {
    const ids = obterUsuariosCriadosNoFront().filter((usuarioId) => usuarioId !== id);
    localStorage.setItem(CHAVE_USUARIOS_FRONT, JSON.stringify(ids));
}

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

function atualizarUsuarioAtual(id) {
    usuarioAtualId = id;
    elementos.usuarioAtualTexto.textContent = id;
}

function atualizarResumoChecklist(checklist) {
    elementos.tituloChecklistAtual.textContent = checklist.titulo;
    elementos.descricaoChecklistAtual.textContent = checklist.descricao || "Checklist selecionado para execução.";
    elementos.estadoExecucao.textContent = "Inicie o checklist para carregar os itens.";
    elementos.listaItens.innerHTML = "";
    execucaoAtualId = null;
    respostasPorItem = new Map();
    elementos.botaoCancelarExecucao.hidden = true;
    zerarMetricas();
}

function zerarMetricas() {
    elementos.percentualConcluido.textContent = "0%";
    elementos.preenchimentoProgresso.style.width = "0%";
    elementos.totalItens.textContent = "0";
    elementos.itensConcluidos.textContent = "0";
    elementos.itensPendentes.textContent = "0";
    elementos.itensNaoConformes.textContent = "0";
    elementos.itensNaoAplica.textContent = "0";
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
                usuario_id: usuarioAtualId,
                checklist_id: checklistAtualId
            })
        });

        execucaoAtualId = execucao.id;
        respostasPorItem = new Map();
        elementos.botaoCancelarExecucao.hidden = false;
        elementos.estadoExecucao.textContent = `Execução ${execucaoAtualId} iniciada para o usuário ${usuarioAtualId}.`;

        await carregarItensChecklist();
        await atualizarMetricas();
        await carregarExecucoes();
    } catch (erro) {
        if (erro.status === 404) {
            mostrarAviso("Usuária ou checklist não encontrado. Atualize as listas e selecione dados válidos.");
        } else {
            mostrarAviso("Não foi possível iniciar o checklist. Verifique se a API Flask está ligada em http://127.0.0.1:5000.");
        }
    } finally {
        elementos.botaoIniciar.disabled = false;
        elementos.botaoIniciar.textContent = "Iniciar checklist";
    }
}

async function carregarItensChecklist() {
    itensChecklist = await chamarApi(`/api/checklists/${checklistAtualId}/itens`);
    renderizarItens();
}

function renderizarItens() {
    elementos.listaItens.innerHTML = "";

    if (!itensChecklist.length) {
        elementos.listaItens.innerHTML = `<article class="item-card">Este checklist ainda não possui itens modelo cadastrados.</article>`;
        return;
    }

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
                <div class="marcadores-status" role="group" aria-label="Status do item">
                    <div class="opcao-status">
                        <button class="marcador-status marcador-concluido" type="button" data-status="concluido" aria-label="Marcar como concluído" title="Concluído"></button>
                        <span>Concluído</span>
                    </div>
                    <div class="opcao-status">
                        <button class="marcador-status marcador-nao-aplica" type="button" data-status="nao_aplica" aria-label="Marcar como não se aplica" title="Não se aplica"></button>
                        <span>Não se aplica</span>
                    </div>
                    <div class="opcao-status">
                        <button class="marcador-status marcador-nao-conforme" type="button" data-status="nao_conforme" aria-label="Marcar como não realizado" title="Não realizado"></button>
                        <span>Não realizado</span>
                    </div>
                </div>
                <textarea placeholder="Anotação ou comentário"></textarea>
                <button class="botao-salvar" type="button">Salvar</button>
            </div>
        `;

        const respostaSalva = respostasPorItem.get(item.id);

        if (respostaSalva) {
            card.dataset.statusSelecionado = respostaSalva.status;
            const botaoStatus = card.querySelector(`[data-status="${respostaSalva.status}"]`);

            if (botaoStatus) {
                botaoStatus.classList.add("selecionado");
            }
        }

        card.querySelectorAll(".marcador-status").forEach((botao) => {
            botao.addEventListener("click", () => selecionarStatusItem(card, botao));
        });

        const textarea = card.querySelector("textarea");

        if (respostaSalva?.comentario) {
            textarea.value = respostaSalva.comentario;
        }

        textarea.addEventListener("input", () => marcarItemComoAlterado(card));

        const botaoSalvar = card.querySelector(".botao-salvar");

        if (respostaSalva) {
            botaoSalvar.classList.add("salvo");
            botaoSalvar.textContent = "Salvo";
        }

        botaoSalvar.addEventListener("click", () => salvarRespostaItem(card));

        elementos.listaItens.appendChild(card);
    });
}

function selecionarStatusItem(card, botaoSelecionado) {
    const statusJaSelecionado = botaoSelecionado.classList.contains("selecionado");

    card.querySelectorAll(".marcador-status").forEach((botao) => {
        botao.classList.remove("selecionado");
    });

    if (statusJaSelecionado) {
        card.dataset.statusSelecionado = "";
        return;
    }

    botaoSelecionado.classList.add("selecionado");
    card.dataset.statusSelecionado = botaoSelecionado.dataset.status;
    marcarItemComoAlterado(card);
}

function marcarItemComoAlterado(card) {
    const botao = card.querySelector(".botao-salvar");
    botao.classList.remove("salvo");
    botao.textContent = "Salvar";
}

async function salvarRespostaItem(card) {
    if (!execucaoAtualId) {
        mostrarAviso("Inicie o checklist antes de salvar respostas.");
        return;
    }

    const itemId = Number(card.dataset.itemId);
    const statusSelecionado = card.dataset.statusSelecionado;
    const textarea = card.querySelector("textarea");
    const botao = card.querySelector(".botao-salvar");

    if (!statusSelecionado) {
        mostrarAviso("Escolha um quadradinho antes de salvar este item.");
        return;
    }

    botao.disabled = true;
    botao.textContent = "Salvando...";

    try {
        await chamarApi(`/api/execucoes/${execucaoAtualId}/respostas`, {
            method: "POST",
            body: JSON.stringify({
                item_id: itemId,
                status: statusSelecionado,
                comentario: textarea.value
            })
        });

        limparAviso();
        respostasPorItem.set(itemId, {
            item_id: itemId,
            status: statusSelecionado,
            comentario: textarea.value
        });
        botao.classList.add("salvo");
        botao.textContent = "Salvo";

        try {
            await atualizarMetricas();
            await carregarExecucoes();
        } catch (erroAtualizacao) {
            mostrarAviso("Resposta salva. Não foi possível atualizar o resumo agora.");
        }
    } catch (erro) {
        mostrarAviso("Não foi possível salvar este item. Confira a API e tente novamente.");
        botao.classList.remove("salvo");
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

async function carregarUsuarios() {
    try {
        const usuarios = await chamarApi("/api/usuarios");
        const idsCriadosNoFront = obterUsuariosCriadosNoFront();
        elementos.listaUsuarios.innerHTML = "";

        if (!usuarios.length) {
            elementos.listaUsuarios.innerHTML = `<div class="linha-dado">Nenhuma usuária cadastrada.</div>`;
            return;
        }

        usuarios.forEach((usuario) => {
            const linha = document.createElement("article");
            linha.className = "linha-dado";
            const podeExcluir = usuario.id !== USUARIO_INICIAL_ID && idsCriadosNoFront.includes(usuario.id);

            linha.innerHTML = `
                <div>
                    <p><strong>${usuario.nome}</strong></p>
                    <small>ID ${usuario.id} - ${usuario.email}</small>
                </div>
                <div class="acoes">
                    <button class="botao-mini" type="button" data-acao="usar">Usar</button>
                    ${podeExcluir ? '<button class="botao-perigo" type="button" data-acao="excluir">Remover</button>' : ''}
                </div>
            `;

            linha.querySelector('[data-acao="usar"]').addEventListener("click", () => {
                atualizarUsuarioAtual(usuario.id);
                limparAviso();
            });

            const botaoExcluir = linha.querySelector('[data-acao="excluir"]');
            if (botaoExcluir) {
                botaoExcluir.addEventListener("click", () => excluirUsuario(usuario.id));
            }

            elementos.listaUsuarios.appendChild(linha);
        });
    } catch (erro) {
        mostrarAviso("Não foi possível carregar usuárias.");
    }
}

async function criarUsuario(evento) {
    evento.preventDefault();
    limparAviso();

    try {
        const usuario = await chamarApi("/api/usuarios", {
            method: "POST",
            body: JSON.stringify({
                nome: elementos.nomeUsuario.value,
                email: elementos.emailUsuario.value
            })
        });

        salvarUsuarioCriadoNoFront(usuario.id);
        atualizarUsuarioAtual(usuario.id);
        elementos.formUsuario.reset();
        await carregarUsuarios();
        mostrarAviso("Usuária demonstrativa criada e selecionada.");
    } catch (erro) {
        mostrarAviso(erro.dados?.mensagem || "Não foi possível criar a usuária.");
    }
}

async function excluirUsuario(id) {
    if (id === USUARIO_INICIAL_ID) {
        mostrarAviso("O usuário 1 é demonstrativo fixo e não será removido pelo frontend.");
        return;
    }

    try {
        await chamarApi(`/api/usuarios/${id}`, { method: "DELETE" });
        removerUsuarioCriadoNoFront(id);

        if (usuarioAtualId === id) {
            atualizarUsuarioAtual(USUARIO_INICIAL_ID);
        }

        await carregarUsuarios();
        await carregarExecucoes();
        mostrarAviso("Usuária demonstrativa removida.");
    } catch (erro) {
        mostrarAviso("Não foi possível remover a usuária.");
    }
}

async function carregarChecklists() {
    try {
        checklistsDisponiveis = await chamarApi("/api/checklists");
        elementos.listaChecklists.innerHTML = "";

        checklistsDisponiveis.forEach((checklist) => {
            const card = document.createElement("article");
            card.className = `checklist-card ${checklist.id === checklistAtualId ? "selecionado" : ""}`;
            const podeExcluir = checklist.origem === "usuario";

            card.innerHTML = `
                <div>
                    <span class="origem">${checklist.origem}</span>
                    <p><strong>${checklist.titulo}</strong></p>
                    <small>${checklist.descricao || "Sem descrição cadastrada."}</small>
                </div>
                <div class="acoes">
                    <button class="botao-mini" type="button" data-acao="selecionar">Selecionar</button>
                    ${podeExcluir ? '<button class="botao-perigo" type="button" data-acao="excluir">Excluir</button>' : ''}
                </div>
            `;

            card.querySelector('[data-acao="selecionar"]').addEventListener("click", () => {
                checklistAtualId = checklist.id;
                atualizarResumoChecklist(checklist);
                carregarChecklists();
            });

            const botaoExcluir = card.querySelector('[data-acao="excluir"]');
            if (botaoExcluir) {
                botaoExcluir.addEventListener("click", () => excluirChecklist(checklist.id));
            }

            elementos.listaChecklists.appendChild(card);
        });

        const checklistAtual = checklistsDisponiveis.find((checklist) => checklist.id === checklistAtualId);
        if (checklistAtual) {
            atualizarResumoChecklist(checklistAtual);
        }
    } catch (erro) {
        mostrarAviso("Não foi possível carregar checklists.");
    }
}

async function criarChecklist(evento) {
    evento.preventDefault();
    limparAviso();

    try {
        const checklist = await chamarApi("/api/checklists", {
            method: "POST",
            body: JSON.stringify({
                titulo: elementos.tituloChecklist.value,
                descricao: elementos.descricaoChecklist.value,
                usuario_id: usuarioAtualId
            })
        });

        checklistAtualId = checklist.id;
        elementos.formChecklist.reset();
        await carregarChecklists();
        mostrarAviso("Checklist personalizado criado e selecionado.");
    } catch (erro) {
        mostrarAviso(erro.dados?.mensagem || "Não foi possível criar o checklist.");
    }
}

async function excluirChecklist(id) {
    try {
        await chamarApi(`/api/checklists/${id}`, { method: "DELETE" });

        if (checklistAtualId === id) {
            checklistAtualId = CHECKLIST_INICIAL_ID;
        }

        await carregarChecklists();
        mostrarAviso("Checklist personalizado excluído.");
    } catch (erro) {
        mostrarAviso(erro.dados?.mensagem || "Não foi possível excluir o checklist.");
    }
}

async function excluirExecucao(id, mostrarMensagem = true) {
    try {
        await chamarApi(`/api/execucoes/${id}`, { method: "DELETE" });

        if (execucaoAtualId === id) {
            execucaoAtualId = null;
            respostasPorItem = new Map();
            elementos.listaItens.innerHTML = "";
            elementos.estadoExecucao.textContent = "Execução cancelada. Inicie novamente quando quiser preencher.";
            elementos.botaoCancelarExecucao.hidden = true;
            zerarMetricas();
        }

        await carregarExecucoes();

        if (mostrarMensagem) {
            mostrarAviso("Registro de execução excluído. O checklist oficial foi preservado.");
        }
    } catch (erro) {
        mostrarAviso("Não foi possível excluir este registro de execução.");
    }
}

async function cancelarExecucaoAtual() {
    if (!execucaoAtualId) {
        mostrarAviso("Não há execução aberta para cancelar.");
        return;
    }

    await excluirExecucao(execucaoAtualId);
}

async function carregarExecucoes() {
    try {
        const execucoes = await chamarApi("/api/execucoes");
        elementos.listaExecucoes.innerHTML = "";

        if (!execucoes.length) {
            elementos.listaExecucoes.innerHTML = `<div class="linha-dado">Nenhuma execução iniciada.</div>`;
            return;
        }

        execucoes.slice().reverse().forEach((execucao) => {
            const linha = document.createElement("article");
            linha.className = "linha-dado";
            linha.innerHTML = `
                <div>
                    <p><strong>Execução ${execucao.id}</strong></p>
                    <small>Usuário ${execucao.usuario_id} - Checklist ${execucao.checklist_id}</small>
                </div>
                <div class="acoes">
                    <small>Atualizada em ${new Date(execucao.data_ultima_atualizacao).toLocaleString("pt-BR")}</small>
                    <button class="botao-mini" type="button" data-acao="abrir">Abrir</button>
                    <button class="botao-perigo" type="button" data-acao="excluir">Excluir registro</button>
                </div>
            `;

            linha.querySelector('[data-acao="abrir"]').addEventListener("click", () => abrirExecucao(execucao));
            linha.querySelector('[data-acao="excluir"]').addEventListener("click", () => excluirExecucao(execucao.id));
            elementos.listaExecucoes.appendChild(linha);
        });
    } catch (erro) {
        mostrarAviso("Não foi possível carregar o histórico de execuções.");
    }
}

async function abrirExecucao(execucao) {
    limparAviso();

    try {
        usuarioAtualId = execucao.usuario_id;
        checklistAtualId = execucao.checklist_id;
        execucaoAtualId = execucao.id;
        elementos.botaoCancelarExecucao.hidden = false;
        atualizarUsuarioAtual(execucao.usuario_id);

        if (!checklistsDisponiveis.length) {
            checklistsDisponiveis = await chamarApi("/api/checklists");
        }

        const checklist = checklistsDisponiveis.find((item) => item.id === checklistAtualId);

        if (checklist) {
            elementos.tituloChecklistAtual.textContent = checklist.titulo;
            elementos.descricaoChecklistAtual.textContent = checklist.descricao || "Checklist selecionado para execução.";
        }

        itensChecklist = await chamarApi(`/api/checklists/${checklistAtualId}/itens`);
        const respostas = await chamarApi(`/api/execucoes/${execucaoAtualId}/respostas`);
        respostasPorItem = new Map(respostas.map((resposta) => [resposta.item_id, resposta]));

        renderizarItens();
        await atualizarMetricas();
        elementos.estadoExecucao.textContent = `Execução ${execucaoAtualId} aberta para consulta e edição.`;
        mostrarAviso("Execução aberta. Você pode consultar ou alterar respostas salvas.");
        elementos.tituloChecklistAtual.scrollIntoView({
            behavior: "smooth",
            block: "start"
        });
    } catch (erro) {
        mostrarAviso("Não foi possível abrir esta execução.");
    }
}

elementos.botaoMensagem.addEventListener("click", carregarMensagemApoio);
elementos.botaoIniciar.addEventListener("click", iniciarChecklist);
elementos.botaoCancelarExecucao.addEventListener("click", cancelarExecucaoAtual);
elementos.botaoCarregarUsuarios.addEventListener("click", carregarUsuarios);
elementos.botaoCarregarChecklists.addEventListener("click", carregarChecklists);
elementos.botaoCarregarExecucoes.addEventListener("click", carregarExecucoes);
elementos.formUsuario.addEventListener("submit", criarUsuario);
elementos.formChecklist.addEventListener("submit", criarChecklist);

carregarMensagemApoio();
carregarUsuarios();
carregarChecklists();
carregarExecucoes();
