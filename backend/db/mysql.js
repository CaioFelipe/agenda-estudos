import mysql from 'mysql2/promise';
import 'dotenv/config';

export const ehModoMock = () =>
  process.argv.includes('--mock') || process.env.MODO_MOCK === 'true';

const tarefasMock = [
  {
    id: 1,
    titulo: 'Revisar rotas e middlewares no Express',
    materia: 'Desenvolvimento Web',
    status: 'concluida',
    data_limite: '2026-12-10',
    usuario_id: 1,
    autor_nome: 'Estudante Exemplo',
    autor_uid: 'demo-uid-001',
    criado_em: '2026-12-10T10:00:00Z',
  },
  {
    id: 2,
    titulo: 'Praticar consultas SQL com JOIN e LIKE',
    materia: 'Banco de Dados',
    status: 'em_andamento',
    data_limite: '2026-12-14',
    usuario_id: 1,
    autor_nome: 'Estudante Exemplo',
    autor_uid: 'demo-uid-001',
    criado_em: '2026-12-11T10:00:00Z',
  },
  {
    id: 3,
    titulo: 'Estudar Fetch API com async/await',
    materia: 'Desenvolvimento Web',
    status: 'pendente',
    data_limite: '2026-12-18',
    usuario_id: 1,
    autor_nome: 'Estudante Exemplo',
    autor_uid: 'demo-uid-001',
    criado_em: '2026-12-12T10:00:00Z',
  },
];

const queryMock = async (sql, params = []) => {
  const sqlNorm = sql.replace(/\s+/g, ' ').trim();

  if (sqlNorm.startsWith('SELECT') && sqlNorm.includes('FROM tarefas t')) {
    if (sqlNorm.includes('WHERE t.id = ?')) {
      return [tarefasMock.filter((t) => t.id === params[0])];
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
      autor_nome: 'Estudante Exemplo',
      autor_uid: 'demo-uid-001',
      criado_em: new Date().toISOString(),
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

const poolReal = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASS || '',
  database: process.env.DB_NAME || 'agenda_estudos',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
});

const db = {
  query: (...args) =>
    ehModoMock() ? queryMock(...args) : poolReal.query(...args),
};

export default db;
