import db from '../db/mysql.js';

const STATUS_VALIDOS = new Set(['pendente', 'em_andamento', 'concluida']);

const validarDadosTarefa = (body) => {
  const titulo = typeof body.titulo === 'string' ? body.titulo.trim() : '';
  const materia = typeof body.materia === 'string' ? body.materia.trim() : '';
  const status = body.status ?? 'pendente';
  const dataLimite = body.data_limite ? String(body.data_limite).trim() : null;

  if (!titulo) {
    return { erro: 'O título da tarefa é obrigatório.' };
  }

  if (!materia) {
    return { erro: 'A matéria é obrigatória.' };
  }

  if (!STATUS_VALIDOS.has(status)) {
    return { erro: 'Status inválido. Use: pendente, em_andamento ou concluida.' };
  }

  if (dataLimite && !/^\d{4}-\d{2}-\d{2}$/.test(dataLimite)) {
    return { erro: 'Data limite inválida. Use o formato AAAA-MM-DD.' };
  }

  return {
    dados: {
      titulo,
      materia,
      status,
      data_limite: dataLimite || null,
    },
  };
};

export const listar = async (req, res) => {
  try {
    const termo = `%${(req.query.busca ?? '').trim()}%`;
    const ordem = req.query.ordem === 'desc' ? 'DESC' : 'ASC';

    const [rows] = await db.query(
      `SELECT
         t.id,
         t.titulo,
         t.materia,
         t.status,
         DATE_FORMAT(t.data_limite, '%Y-%m-%d') AS data_limite,
         t.usuario_id,
         u.nome AS autor_nome,
         u.uid AS autor_uid,
         t.criado_em
       FROM tarefas t
       INNER JOIN usuarios u ON t.usuario_id = u.id
       WHERE t.titulo LIKE ? OR t.materia LIKE ?
       ORDER BY t.titulo ${ordem}`,
      [termo, termo]
    );

    return res.status(200).json(rows);
  } catch (erro) {
    console.error('Erro ao listar tarefas:', erro);
    return res.status(500).json({ erro: 'Erro interno ao listar tarefas.' });
  }
};

export const buscarPorId = async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ erro: 'ID inválido.' });
  }

  try {
    const [rows] = await db.query(
      `SELECT
         t.id,
         t.titulo,
         t.materia,
         t.status,
         DATE_FORMAT(t.data_limite, '%Y-%m-%d') AS data_limite,
         t.usuario_id,
         u.nome AS autor_nome,
         u.uid AS autor_uid,
         t.criado_em
       FROM tarefas t
       INNER JOIN usuarios u ON t.usuario_id = u.id
       WHERE t.id = ?`,
      [id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ erro: 'Tarefa não encontrada.' });
    }

    return res.status(200).json(rows[0]);
  } catch (erro) {
    console.error('Erro ao buscar tarefa:', erro);
    return res.status(500).json({ erro: 'Erro interno ao buscar tarefa.' });
  }
};

export const criar = async (req, res) => {
  const { erro, dados } = validarDadosTarefa(req.body);
  if (erro) {
    return res.status(400).json({ erro });
  }

  try {
    const [resultado] = await db.query(
      `INSERT INTO tarefas (titulo, materia, status, data_limite, usuario_id)
       VALUES (?, ?, ?, ?, ?)`,
      [
        dados.titulo,
        dados.materia,
        dados.status,
        dados.data_limite,
        req.usuario.id,
      ]
    );

    return res.status(201).json({
      id: resultado.insertId,
      ...dados,
      usuario_id: req.usuario.id,
      autor_nome: req.usuario.nome,
      autor_uid: req.usuario.uid,
    });
  } catch (err) {
    console.error('Erro ao criar tarefa:', err);
    return res.status(500).json({ erro: 'Erro interno ao criar tarefa.' });
  }
};

export const atualizar = async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ erro: 'ID inválido.' });
  }

  const { erro, dados } = validarDadosTarefa(req.body);
  if (erro) {
    return res.status(400).json({ erro });
  }

  try {
    const [existentes] = await db.query(
      'SELECT id, usuario_id FROM tarefas WHERE id = ?',
      [id]
    );

    if (existentes.length === 0) {
      return res.status(404).json({ erro: 'Tarefa não encontrada.' });
    }

    if (existentes[0].usuario_id !== req.usuario.id) {
      return res.status(403).json({
        erro: 'Você não tem permissão para editar esta tarefa.',
      });
    }

    await db.query(
      `UPDATE tarefas
       SET titulo = ?, materia = ?, status = ?, data_limite = ?
       WHERE id = ?`,
      [dados.titulo, dados.materia, dados.status, dados.data_limite, id]
    );

    return res.status(200).json({
      id,
      ...dados,
      usuario_id: req.usuario.id,
      autor_nome: req.usuario.nome,
      autor_uid: req.usuario.uid,
    });
  } catch (err) {
    console.error('Erro ao atualizar tarefa:', err);
    return res.status(500).json({ erro: 'Erro interno ao atualizar tarefa.' });
  }
};

export const excluir = async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ erro: 'ID inválido.' });
  }

  try {
    const [existentes] = await db.query(
      'SELECT id, usuario_id FROM tarefas WHERE id = ?',
      [id]
    );

    if (existentes.length === 0) {
      return res.status(404).json({ erro: 'Tarefa não encontrada.' });
    }

    if (existentes[0].usuario_id !== req.usuario.id) {
      return res.status(403).json({
        erro: 'Você não tem permissão para excluir esta tarefa.',
      });
    }

    await db.query('DELETE FROM tarefas WHERE id = ?', [id]);
    return res.status(200).json({ mensagem: 'Tarefa excluída com sucesso.' });
  } catch (err) {
    console.error('Erro ao excluir tarefa:', err);
    return res.status(500).json({ erro: 'Erro interno ao excluir tarefa.' });
  }
};
