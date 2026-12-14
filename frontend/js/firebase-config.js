import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  onAuthStateChanged,
} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js';

// Para usar autenticação real com Google, substitua pelos dados do seu app Web no Console do Firebase.
// Enquanto mantiver os valores padrão ("SUA_..."), o sistema funciona automaticamente em modo demonstração (login fictício).
const firebaseConfig = {
  apiKey: 'SUA_API_KEY',
  authDomain: 'SEU_PROJETO.firebaseapp.com',
  projectId: 'SEU_PROJETO',
  storageBucket: 'SEU_PROJETO.firebasestorage.app',
  messagingSenderId: 'SEU_SENDER_ID',
  appId: 'SEU_APP_ID',
};

export const firebaseConfigurado =
  Boolean(firebaseConfig.apiKey) && !firebaseConfig.apiKey.startsWith('SUA_');

let auth = null;
let googleProvider = null;

if (firebaseConfigurado) {
  const app = initializeApp(firebaseConfig);
  auth = getAuth(app);
  googleProvider = new GoogleAuthProvider();
}

// Estado do login fictício (usado apenas quando firebaseConfigurado === false)
let usuarioMock = null;
const ouvintesMock = new Set();

const notificarMock = () => {
  ouvintesMock.forEach((cb) => cb(usuarioMock));
};

export const entrarComGoogle = async () => {
  if (firebaseConfigurado && auth && googleProvider) {
    return signInWithPopup(auth, googleProvider);
  }

  usuarioMock = {
    uid: 'demo-uid-001',
    displayName: 'Estudante Exemplo',
    email: 'estudante@unemat.br',
    photoURL: '',
  };
  notificarMock();
  return { user: usuarioMock };
};

export const sairDaConta = async () => {
  if (firebaseConfigurado && auth) {
    await signOut(auth);
    return;
  }

  usuarioMock = null;
  notificarMock();
};

export const obterTokenAtual = async () => {
  if (firebaseConfigurado) {
    if (!auth?.currentUser) return null;
    return auth.currentUser.getIdToken();
  }

  return usuarioMock ? 'mock-token-demo' : null;
};

export const observarSessao = (callback) => {
  if (firebaseConfigurado && auth) {
    return onAuthStateChanged(auth, callback);
  }

  ouvintesMock.add(callback);
  callback(usuarioMock);
  return () => ouvintesMock.delete(callback);
};
