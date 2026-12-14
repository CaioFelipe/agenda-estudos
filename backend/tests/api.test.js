import { describe, it, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import db from '../db/mysql.js';
import tarefasRouter from '../routes/tarefas.js';
import {
  listar,
  buscarPorId,
  criar,
  atualizar,
  excluir,
} from '../controllers/tarefas.js';

let tarefasMock = [];
let queriesExecutadas = [];
let server;
let baseUrl;

const resetarBancoMock = () => {
  tarefasMock = [
    {
      id: 1,
      titulo: 'Revisar rotas no Express',
      materia: 'Desenvolvimento Web',
      status: 'concluida',
      data_limite: '2026-12-10',
      usuario_id: 1,
      autor_nome: 'Estudante Exemplo',
      autor_uid: 'uid-1',
      criado_em: '2026-12-01T10:00:00Z',
    },
    {
      id: 2,
      titulo: 'Praticar SQL com JOIN',
      materia: 'Banco de Dados',
      status: 'em_andamento',
      data_limite: '2026-12-14',
      usuario_id: 2,
      autor_nome: 'Outro Usuário',
      autor_uid: 'uid-2',
      criado_em: '2026-12-02T10:00:00Z',
    },
  ];
  queriesExecutadas = [];
};

// Substitui db.query por um simulador em memória que também valida uso de parâmetros ?
db.query = async (sql, params = []) => {
  queriesExecutadas.push({ sql, params });
  const sqlNorm = sql.replace(/\s+/g, ' ').trim();

  if (sqlNorm.startsWith('SELECT') && sqlNorm.includes('FROM tarefas t')) {
    if (sqlNorm.includes('WHERE t.id = ?')) {
      const id = params[0];
      return [tarefasMock.filter((t) => t.id === id)];
    }
    const termo = (params[0] ?? '%%').replaceAll('%', '').toLowerCase();
    const filtradas = tarefasMock.filter(
      (t) =>
        t.titulo.toLowerCase().includes(termo) ||
        t.materia.toLowerCase().includes(termo)
    );
    const desc = sqlNorm.includes('ORDER BY t.titulo DESC');
    filtradas.sort((a, b) =>
      desc
        ? b.titulo.localeCompare(a.titulo)
        : a.titulo.localeCompare(b.titulo)
    );
    return [filtradas];
  }

  if (sqlNorm.startsWith('SELECT id, usuario_id FROM tarefas WHERE id = ?')) {
    const item = tarefasMock.find((t) => t.id === params[0]);
    return [item ? [{ id: item.id, usuario_id: item.usuario_id }] : []];
  }

  if (sqlNorm.startsWith('INSERT INTO tarefas')) {
    const novoId = tarefasMock.length
      ? Math.max(...tarefasMock.map((t) => t.id)) + 1
      : 1;
    const [titulo, materia, status, data_limite, usuario_id] = params;
    tarefasMock.push({
      id: novoId,
      titulo,
      materia,
      status,
      data_limite,
      usuario_id,
      autor_nome: 'Caio',
      autor_uid: `uid-${usuario_id}`,
    });
    return [{ insertId: novoId }];
  }

  if (sqlNorm.startsWith('UPDATE tarefas')) {
    const [titulo, materia, status, data_limite, id] = params;
    const item = tarefasMock.find((t) => t.id === id);
    if (item) {
      Object.assign(item, { titulo, materia, status, data_limite });
    }
    return [{ affectedRows: item ? 1 : 0 }];
  }

  if (sqlNorm.startsWith('DELETE FROM tarefas WHERE id = ?')) {
    const idx = tarefasMock.findIndex((t) => t.id === params[0]);
    if (idx !== -1) tarefasMock.splice(idx, 1);
    return [{ affectedRows: idx !== -1 ? 1 : 0 }];
  }

  return [[]];
};

const criarResMock = () => {
  const res = {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };
  return res;
};

describe('API Agenda de Estudos — Testes de Requisitos', () => {
  before(async () => {
    const app = express();
    app.use(express.json());
    app.use('/tarefas', tarefasRouter);

    await new Promise((resolve) => {
      server = app.listen(0, () => {
        const { port } = server.address();
        baseUrl = `http://127.0.0.1:${port}`;
        resolve();
      });
    });
  });

  after(async () => {
    await new Promise((resolve) => server.close(resolve));
  });

  beforeEach(() => {
    resetarBancoMock();
  });

  it('GET /tarefas retorna 200 e lista ordenada (ASC/DESC) com busca SQL parametrizada', async () => {
    const resAsc = await fetch(`${baseUrl}/tarefas?busca=Express&ordem=asc`);
    assert.equal(resAsc.status, 200);
    const dadosAsc = await resAsc.json();
    assert.equal(dadosAsc.length, 1);
    assert.equal(dadosAsc[0].titulo, 'Revisar rotas no Express');
    assert.ok(queriesExecutadas[0].sql.includes('LIKE ?'));

    const resDesc = await fetch(`${baseUrl}/tarefas?ordem=desc`);
    assert.equal(resDesc.status, 200);
    const dadosDesc = await resDesc.json();
    assert.equal(dadosDesc[0].id, 1);
    assert.equal(dadosDesc[1].id, 2);
  });

  it('GET /tarefas/:id retorna 200 para existente, 404 para inexistente e 400 para ID inválido', async () => {
    const ok = await fetch(`${baseUrl}/tarefas/1`);
    assert.equal(ok.status, 200);

    const notFound = await fetch(`${baseUrl}/tarefas/999`);
    assert.equal(notFound.status, 404);

    const badId = await fetch(`${baseUrl}/tarefas/abc`);
    assert.equal(badId.status, 400);
  });

  it('POST, PUT e DELETE /tarefas sem token retornam 401', async () => {
    const postRes = await fetch(`${baseUrl}/tarefas`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ titulo: 'Teste', materia: 'Web' }),
    });
    assert.equal(postRes.status, 401);

    const putRes = await fetch(`${baseUrl}/tarefas/1`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ titulo: 'Teste', materia: 'Web' }),
    });
    assert.equal(putRes.status, 401);

    const delRes = await fetch(`${baseUrl}/tarefas/1`, { method: 'DELETE' });
    assert.equal(delRes.status, 401);
  });

  it('Controller criar: valida campos obrigatórios (400) e vincula usuario_id do token (201)', async () => {
    const resInvalido = criarResMock();
    await criar({ body: { titulo: '', materia: '' }, usuario: { id: 1, nome: 'Caio', uid: 'uid-1' } }, resInvalido);
    assert.equal(resInvalido.statusCode, 400);

    const resValido = criarResMock();
    await criar(
      {
        body: {
          titulo: 'Estudar Testes',
          materia: 'Engenharia',
          status: 'pendente',
          data_limite: '2026-12-20',
          usuario_id: 999, // deve ser ignorado
        },
        usuario: { id: 1, nome: 'Caio', uid: 'uid-1' },
      },
      resValido
    );
    assert.equal(resValido.statusCode, 201);
    assert.equal(resValido.body.usuario_id, 1);
  });

  it('Controller atualizar e excluir: bloqueiam usuário não-dono (403), retornam 404 e permitem ao dono (200)', async () => {
    const resNaoDono = criarResMock();
    await atualizar(
      {
        params: { id: '2' },
        body: { titulo: 'Alterado', materia: 'BD', status: 'concluida' },
        usuario: { id: 1, nome: 'Caio', uid: 'uid-1' },
      },
      resNaoDono
    );
    assert.equal(resNaoDono.statusCode, 403);

    const resInexistente = criarResMock();
    await buscarPorId({ params: { id: '999' } }, resInexistente);
    assert.equal(resInexistente.statusCode, 404);

    const resDonoUpdate = criarResMock();
    await atualizar(
      {
        params: { id: '1' },
        body: { titulo: 'Express Atualizado', materia: 'Web', status: 'concluida' },
        usuario: { id: 1, nome: 'Caio', uid: 'uid-1' },
      },
      resDonoUpdate
    );
    assert.equal(resDonoUpdate.statusCode, 200);
    assert.equal(resDonoUpdate.body.titulo, 'Express Atualizado');

    const resDonoDelete = criarResMock();
    await excluir(
      { params: { id: '1' }, usuario: { id: 1, nome: 'Caio', uid: 'uid-1' } },
      resDonoDelete
    );
    assert.equal(resDonoDelete.statusCode, 200);

    const resLista = criarResMock();
    await listar({ query: {} }, resLista);
    assert.equal(resLista.body.length, 1);
  });
});
