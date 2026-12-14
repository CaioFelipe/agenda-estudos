import fs from 'node:fs';
import path from 'node:path';
import admin from 'firebase-admin';
import db, { ehModoMock } from '../db/mysql.js';

const USUARIO_DEMO = {
  id: 1,
  uid: 'demo-uid-001',
  nome: 'Estudante Exemplo',
  email: 'estudante@unemat.br',
};

let firebaseInicializado = false;

const inicializarFirebaseAdmin = () => {
  if (firebaseInicializado || admin.apps.length > 0) {
    firebaseInicializado = true;
    return true;
  }

  const keyPath = process.env.FIREBASE_KEY_PATH || './key.json';
  const resolvedPath = path.resolve(process.cwd(), keyPath);

  if (!fs.existsSync(resolvedPath)) {
    return false;
  }

  const serviceAccount = JSON.parse(fs.readFileSync(resolvedPath, 'utf-8'));
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount),
  });

  firebaseInicializado = true;
  return true;
};

const obterOuCriarUsuario = async ({ uid, name, email }) => {
  const nomeUsuario = name || email?.split('@')[0] || 'Estudante';
  const emailUsuario = email || `${uid}@firebase.local`;

  const [existentes] = await db.query(
    'SELECT id, uid, nome, email FROM usuarios WHERE uid = ?',
    [uid]
  );

  if (existentes.length > 0) {
    return existentes[0];
  }

  const [resultado] = await db.query(
    'INSERT INTO usuarios (uid, nome, email) VALUES (?, ?, ?)',
    [uid, nomeUsuario, emailUsuario]
  );

  return {
    id: resultado.insertId,
    uid,
    nome: nomeUsuario,
    email: emailUsuario,
  };
};

export const exigirLogin = async (req, res, next) => {
  const [tipo, token] = (req.headers.authorization ?? '').split(' ');

  if (tipo !== 'Bearer' || !token) {
    return res.status(401).json({ erro: 'Token não informado.' });
  }

  if (ehModoMock() && token === 'mock-token-demo') {
    req.usuario = USUARIO_DEMO;
    return next();
  }

  if (!inicializarFirebaseAdmin()) {
    return res.status(500).json({
      erro: 'Credenciais do Firebase Admin não configuradas no servidor.',
    });
  }

  try {
    const decoded = await admin.auth().verifyIdToken(token);
    const usuario = await obterOuCriarUsuario({
      uid: decoded.uid,
      name: decoded.name,
      email: decoded.email,
    });

    req.usuario = usuario;
    next();
  } catch {
    return res.status(401).json({ erro: 'Token inválido ou expirado.' });
  }
};
