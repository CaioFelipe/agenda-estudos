import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  onAuthStateChanged,
} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js';

// Substitua pelos dados do seu aplicativo Web no Console do Firebase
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

export const entrarComGoogle = async () => {
  if (!auth || !googleProvider) {
    throw new Error('Configure o arquivo frontend/js/firebase-config.js com as chaves do seu projeto Firebase.');
  }
  return signInWithPopup(auth, googleProvider);
};

export const sairDaConta = async () => {
  if (auth) {
    await signOut(auth);
  }
};

export const obterTokenAtual = async () => {
  if (!auth?.currentUser) return null;
  return auth.currentUser.getIdToken();
};

export const observarSessao = (callback) => {
  if (!auth) {
    callback(null);
    return () => {};
  }
  return onAuthStateChanged(auth, callback);
};
