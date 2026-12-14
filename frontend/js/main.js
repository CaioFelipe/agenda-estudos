import {
  entrarComGoogle,
  firebaseConfigurado,
  observarSessao,
  obterTokenAtual,
  sairDaConta,
} from './firebase-config.js';

const API_URL = 'http://localhost:3000';

const STATUS_LABELS = {
  pendente: { texto: 'Pendente', classe: 'text-bg-secondary' },
  em_andamento: { texto: 'Em andamento', classe: 'text-bg-warning' },
  concluida: { texto: 'Concluída', classe: 'text-bg-success' },
};

const elementos = {
  authGuest: document.getElementById('auth-guest'),
  authUser: document.getElementById('auth-user'),
  btnLoginGoogle: document.getElementById('btn-login-google'),
  btnLogout: document.getElementById('btn-logout'),
  userPhoto: document.getElementById('user-photo'),
  userName: document.getElementById('user-name'),
  userEmail: document.getElementById('user-email'),
  acaoNovaTarefa: document.getElementById('acao-nova-tarefa'),
  btnNovaTarefa: document.getElementById('btn-nova-tarefa'),
  alertaArea: document.getElementById('alerta-area'),
  formFiltros: document.getElementById('form-filtros'),
  inputBusca: document.getElementById('input-busca'),
  selectOrdem: document.getElementById('select-ordem'),
  estadoCarregando: document.getElementById('estado-carregando'),
  estadoVazio: document.getElementById('estado-vazio'),
  listaTarefas: document.getElementById('lista-tarefas'),
  modalTarefaEl: document.getElementById('modal-tarefa'),
  modalTarefaTitulo: document.getElementById('modal-tarefa-titulo'),
  formTarefa: document.getElementById('form-tarefa'),
  formErro: document.getElementById('form-erro'),
  tarefaId: document.getElementById('tarefa-id'),
  tarefaTitulo: document.getElementById('tarefa-titulo'),
  tarefaMateria: document.getElementById('tarefa-materia'),
  tarefaStatus: document.getElementById('tarefa-status'),
  tarefaData: document.getElementById('tarefa-data'),
  modalExcluirEl: document.getElementById('modal-excluir'),
  excluirNome: document.getElementById('excluir-nome'),
  btnConfirmarExcluir: document.getElementById('btn-confirmar-excluir'),
};

const modalTarefa = new bootstrap.Modal(elementos.modalTarefaEl);
const modalExcluir = new bootstrap.Modal(elementos.modalExcluirEl);

let usuarioAtual = null;
let tarefasEmCache = [];
let idParaExcluir = null;

const exibirAlerta = (mensagem, tipo = 'danger') => {
  const wrapper = document.createElement('div');
  wrapper.className = `alert alert-${tipo} alert-dismissible fade show`;
  wrapper.role = 'alert';
  wrapper.textContent = mensagem;

  const btnClose = document.createElement('button');
  btnClose.type = 'button';
  btnClose.className = 'btn-close';
  btnClose.setAttribute('data-bs-dismiss', 'alert');
  btnClose.setAttribute('aria-label', 'Fechar');

  wrapper.appendChild(btnClose);
  elementos.alertaArea.replaceChildren(wrapper);
};

const formatarData = (dataIso) => {
  if (!dataIso) return 'Sem prazo';
  const [ano, mes, dia] = dataIso.split('-');
  if (!ano || !mes || !dia) return dataIso;
  return `${dia}/${mes}/${ano}`;
};

const alternarCarregamento = (carregando) => {
  elementos.estadoCarregando.classList.toggle('d-none', !carregando);
  if (carregando) {
    elementos.estadoVazio.classList.add('d-none');
    elementos.listaTarefas.replaceChildren();
  }
};

const tratarRespostaErro = async (resposta) => {
  let mensagem = `Erro ${resposta.status} ao comunicar com o servidor.`;
  try {
    const corpo = await resposta.json();
    if (corpo?.erro) mensagem = corpo.erro;
  } catch {
    // Mantém mensagem padrão caso não haja JSON
  }

  if (resposta.status === 401) {
    await sairDaConta();
    exibirAlerta('Sua sessão expirou ou o token é inválido. Faça login novamente.', 'warning');
    return mensagem;
  }

  exibirAlerta(mensagem, 'danger');
  return mensagem;
};

const criarBotaoAcao = (texto, classe, onClick) => {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = `btn btn-sm ${classe}`;
  btn.textContent = texto;
  btn.addEventListener('click', onClick);
  return btn;
};

const renderizarTarefas = (tarefas) => {
  elementos.listaTarefas.replaceChildren();
  elementos.estadoVazio.classList.toggle('d-none', tarefas.length > 0);

  tarefas.forEach((tarefa) => {
    const col = document.createElement('div');
    col.className = 'col-12 col-md-6 col-lg-4';

    const card = document.createElement('article');
    card.className = 'card h-100 shadow-sm task-card';

    const body = document.createElement('div');
    body.className = 'card-body d-flex flex-column';

    const topo = document.createElement('div');
    topo.className = 'd-flex justify-content-between align-items-start gap-2 mb-2';

    const materia = document.createElement('span');
    materia.className = 'text-primary fw-semibold small';
    materia.textContent = tarefa.materia;

    const infoStatus = STATUS_LABELS[tarefa.status] ?? STATUS_LABELS.pendente;
    const badge = document.createElement('span');
    badge.className = `badge ${infoStatus.classe}`;
    badge.textContent = infoStatus.texto;

    topo.append(materia, badge);

    const titulo = document.createElement('h3');
    titulo.className = 'h6 fw-bold text-dark mb-2';
    titulo.textContent = tarefa.titulo;

    const meta = document.createElement('p');
    meta.className = 'text-secondary small mb-3 mt-auto';
    meta.textContent = `Prazo: ${formatarData(tarefa.data_limite)} • Por ${tarefa.autor_nome || 'Estudante'}`;

    body.append(topo, titulo, meta);

    if (usuarioAtual && usuarioAtual.uid === tarefa.autor_uid) {
      const acoes = document.createElement('div');
      acoes.className = 'd-flex gap-2 pt-2 border-top';
      acoes.append(
        criarBotaoAcao('Editar', 'btn-outline-primary', () => abrirModalEdicao(tarefa)),
        criarBotaoAcao('Excluir', 'btn-outline-danger', () => abrirModalExclusao(tarefa))
      );
      body.appendChild(acoes);
    }

    card.appendChild(body);
    col.appendChild(card);
    elementos.listaTarefas.appendChild(col);
  });
};

const carregarTarefas = async () => {
  alternarCarregamento(true);
  try {
    const params = new URLSearchParams({
      busca: elementos.inputBusca.value.trim(),
      ordem: elementos.selectOrdem.value,
    });

    const resposta = await fetch(`${API_URL}/tarefas?${params.toString()}`);
    if (!resposta.ok) {
      await tratarRespostaErro(resposta);
      return;
    }

    tarefasEmCache = await resposta.json();
    renderizarTarefas(tarefasEmCache);
  } catch {
    exibirAlerta('Não foi possível conectar à API. Verifique se o backend está rodando.', 'danger');
  } finally {
    alternarCarregamento(false);
  }
};

const abrirModalCriacao = () => {
  elementos.modalTarefaTitulo.textContent = 'Nova tarefa';
  elementos.formErro.classList.add('d-none');
  elementos.formTarefa.reset();
  elementos.tarefaId.value = '';
  elementos.tarefaStatus.value = 'pendente';
  modalTarefa.show();
};

const abrirModalEdicao = (tarefa) => {
  elementos.modalTarefaTitulo.textContent = 'Editar tarefa';
  elementos.formErro.classList.add('d-none');
  elementos.tarefaId.value = String(tarefa.id);
  elementos.tarefaTitulo.value = tarefa.titulo;
  elementos.tarefaMateria.value = tarefa.materia;
  elementos.tarefaStatus.value = tarefa.status;
  elementos.tarefaData.value = tarefa.data_limite ?? '';
  modalTarefa.show();
};

const abrirModalExclusao = (tarefa) => {
  idParaExcluir = tarefa.id;
  elementos.excluirNome.textContent = tarefa.titulo;
  modalExcluir.show();
};

const salvarTarefa = async (evento) => {
  evento.preventDefault();
  elementos.formErro.classList.add('d-none');

  const titulo = elementos.tarefaTitulo.value.trim();
  const materia = elementos.tarefaMateria.value.trim();
  const status = elementos.tarefaStatus.value;
  const dataLimite = elementos.tarefaData.value || null;

  if (!titulo || !materia) {
    elementos.formErro.textContent = 'Preencha o título e a matéria antes de salvar.';
    elementos.formErro.classList.remove('d-none');
    return;
  }

  const token = await obterTokenAtual();
  if (!token) {
    modalTarefa.hide();
    exibirAlerta('Faça login com Google para salvar tarefas.', 'warning');
    return;
  }

  const id = elementos.tarefaId.value;
  const ehEdicao = Boolean(id);
  const url = ehEdicao ? `${API_URL}/tarefas/${id}` : `${API_URL}/tarefas`;
  const metodo = ehEdicao ? 'PUT' : 'POST';

  try {
    const resposta = await fetch(url, {
      method: metodo,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        titulo,
        materia,
        status,
        data_limite: dataLimite,
      }),
    });

    if (!resposta.ok) {
      const msg = await tratarRespostaErro(resposta);
      elementos.formErro.textContent = msg;
      elementos.formErro.classList.remove('d-none');
      return;
    }

    modalTarefa.hide();
    exibirAlerta(
      ehEdicao ? 'Tarefa atualizada com sucesso.' : 'Tarefa criada com sucesso.',
      'success'
    );
    await carregarTarefas();
  } catch {
    elementos.formErro.textContent = 'Erro de rede ao tentar salvar a tarefa.';
    elementos.formErro.classList.remove('d-none');
  }
};

const confirmarExclusao = async () => {
  if (!idParaExcluir) return;

  const token = await obterTokenAtual();
  if (!token) {
    modalExcluir.hide();
    exibirAlerta('Faça login com Google para excluir tarefas.', 'warning');
    return;
  }

  try {
    const resposta = await fetch(`${API_URL}/tarefas/${idParaExcluir}`, {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    modalExcluir.hide();
    if (!resposta.ok) {
      await tratarRespostaErro(resposta);
      return;
    }

    exibirAlerta('Tarefa excluída com sucesso.', 'success');
    await carregarTarefas();
  } catch {
    modalExcluir.hide();
    exibirAlerta('Erro de rede ao tentar excluir a tarefa.', 'danger');
  } finally {
    idParaExcluir = null;
  }
};

const atualizarInterfaceSessao = (usuario) => {
  usuarioAtual = usuario;
  const logado = Boolean(usuario);

  elementos.authGuest.classList.toggle('d-none', logado);
  elementos.authUser.classList.toggle('d-none', !logado);
  elementos.authUser.classList.toggle('d-flex', logado);
  elementos.acaoNovaTarefa.classList.toggle('d-none', !logado);

  if (logado) {
    elementos.userName.textContent = usuario.displayName || 'Estudante';
    elementos.userEmail.textContent = usuario.email || '';
    elementos.userPhoto.src =
      usuario.photoURL || 'https://www.gravatar.com/avatar/?d=mp';
  }

  renderizarTarefas(tarefasEmCache);
};

elementos.btnLoginGoogle.addEventListener('click', async () => {
  try {
    await entrarComGoogle();
    if (!firebaseConfigurado) {
      exibirAlerta(
        'Modo demonstração: login fictício ativado. Para usar Google Auth real, preencha frontend/js/firebase-config.js.',
        'info'
      );
    }
  } catch (erro) {
    exibirAlerta(erro.message || 'Não foi possível concluir o login com Google.', 'danger');
  }
});

elementos.btnLogout.addEventListener('click', async () => {
  await sairDaConta();
  exibirAlerta('Você saiu da sua conta.', 'info');
});

elementos.btnNovaTarefa.addEventListener('click', abrirModalCriacao);
elementos.formTarefa.addEventListener('submit', salvarTarefa);
elementos.btnConfirmarExcluir.addEventListener('click', confirmarExclusao);
elementos.formFiltros.addEventListener('submit', (e) => {
  e.preventDefault();
  carregarTarefas();
});
elementos.selectOrdem.addEventListener('change', carregarTarefas);

observarSessao(atualizarInterfaceSessao);
carregarTarefas();
