import express from 'express';
import cors from 'cors';
import 'dotenv/config';
import { ehModoMock } from './db/mysql.js';
import tarefasRouter from './routes/tarefas.js';

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(cors());
app.use(express.json());

app.get('/', (_req, res) => {
  res.status(200).json({
    status: 'API Agenda de Estudos ativa',
    modo: ehModoMock() ? 'mock' : 'producao',
  });
});

app.use('/tarefas', tarefasRouter);

app.listen(PORT, () => {
  const modo = ehModoMock() ? 'MODO MOCK (memória)' : 'MODO REAL (MySQL + Firebase)';
  console.log(`Servidor rodando em http://localhost:${PORT} [${modo}]`);
});
