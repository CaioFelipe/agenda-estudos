import { Router } from 'express';
import {
  atualizar,
  buscarPorId,
  criar,
  excluir,
  listar,
} from '../controllers/tarefas.js';
import { exigirLogin } from '../middlewares/auth.js';

const router = Router();

router.get('/', listar);
router.get('/:id', buscarPorId);
router.post('/', exigirLogin, criar);
router.put('/:id', exigirLogin, atualizar);
router.delete('/:id', exigirLogin, excluir);

export default router;
