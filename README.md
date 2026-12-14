# Agenda de Estudos

Aplicação Full-Stack desenvolvida para a Avaliação Final da disciplina de **Desenvolvimento Web** (UNEMAT — Campus Sinop).

## Integrante
- **Caio Felipe Gomes Lopes**

## Descrição do sistema
A **Agenda de Estudos** permite organizar tarefas acadêmicas por matéria, status (`pendente`, `em_andamento`, `concluida`) e data limite. A listagem é pública com busca e ordenação, enquanto a criação, edição e exclusão exigem autenticação e ficam vinculadas ao usuário autenticado.

O projeto suporta dois modos de execução:
1. **Modo Demonstração (Mock):** roda imediatamente sem precisar de MySQL ou credenciais do Firebase (dados em memória + login fictício).
2. **Modo Real (Produção):** usa banco MySQL (`banco.sql`) e autenticação real com Google via Firebase.

## Tecnologias utilizadas
- **Frontend:** HTML5 semântico, CSS3, Bootstrap 5, JavaScript (ES Modules, `fetch` com `async/await`), Firebase Authentication (Google).
- **Backend:** Node.js, Express (`express.Router`, ES Modules), `cors`, `dotenv`, `mysql2/promise`, `firebase-admin`.
- **Banco de dados:** MySQL (com fallback em memória no modo mock).

## Autenticação escolhida
- **Opção B — Firebase / Login com Google** (`signInWithPopup` no frontend e `verifyIdToken` no backend com `firebase-admin`).

---

## Opção 1: Executar em Modo Demonstração (Mock — sem MySQL/Firebase)

Ideal para testar rapidamente todas as funcionalidades (listagem, busca, ordenação, login fictício, criar, editar/concluir e excluir tarefas):

```bash
cd backend
npm install
npm run start:mock
```
Em outro terminal, sirva a pasta `frontend/` (ou use a extensão **Live Server** do VS Code):
```bash
npx serve frontend
```
Abra no navegador (ex.: `http://localhost:3000` para a API e o endereço exibido pelo `serve`/Live Server para o frontend) e clique em **Entrar com Google** para ativar o login fictício.

---

## Opção 2: Executar em Modo Real (MySQL + Firebase)

### 1. Banco de dados (MySQL)
Execute o script `backend/banco.sql` no seu MySQL (Workbench, phpMyAdmin ou terminal):
```sql
SOURCE backend/banco.sql;
```
Isso criará o banco `agenda_estudos`, as tabelas `usuarios` e `tarefas` (com chave estrangeira `usuario_id`) e registros iniciais de exemplo.

### 2. Configurar o Firebase
1. No [Console do Firebase](https://console.firebase.google.com/), crie ou selecione um projeto.
2. Em **Authentication > Sign-in method**, ative o provedor **Google**.
3. Em **Authentication > Settings > Authorized domains**, verifique se `localhost` está autorizado.
4. Registre um aplicativo **Web** no projeto, copie o `firebaseConfig` e cole em `frontend/js/firebase-config.js` (substituindo os valores `SUA_...`).
5. Em **Configurações do projeto > Contas de serviço**, clique em **Gerar nova chave privada** e salve o arquivo como `backend/key.json` (esse arquivo já está no `.gitignore` e nunca deve ir para o Git).

### 3. Backend
```bash
cd backend
npm install
cp .env.example .env
```
Edite `backend/.env` com `MODO_MOCK=false`, os dados do seu MySQL e `FIREBASE_KEY_PATH=./key.json`, e inicie o servidor:
```bash
npm run dev
```

### 4. Frontend
Abra a pasta `frontend/` com **Live Server** ou `npx serve frontend`.

---

## Testes automatizados
```bash
cd backend
npm test
```

## Endpoints da API

| Método | Rota | Autenticação | Descrição | Status esperados |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/tarefas?busca=&ordem=asc\|desc` | Pública | Lista tarefas com busca por título/matéria e ordenação | `200`, `500` |
| `GET` | `/tarefas/:id` | Pública | Busca uma tarefa por ID | `200`, `400`, `404`, `500` |
| `POST` | `/tarefas` | Obrigatória (`Bearer`) | Cria nova tarefa vinculada ao usuário do token | `201`, `400`, `401`, `500` |
| `PUT` | `/tarefas/:id` | Obrigatória (`Bearer`) | Atualiza tarefa do usuário autenticado | `200`, `400`, `401`, `403`, `404`, `500` |
| `DELETE` | `/tarefas/:id` | Obrigatória (`Bearer`) | Remove tarefa do usuário autenticado | `200`, `400`, `401`, `403`, `404`, `500` |
