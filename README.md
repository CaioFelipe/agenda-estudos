# Agenda de Estudos

Aplicação Full-Stack desenvolvida para a Avaliação Final da disciplina de **Desenvolvimento Web** (UNEMAT — Campus Sinop).

## Integrante
- **[Preencher com seu nome completo]**

## Descrição do sistema
A **Agenda de Estudos** permite organizar tarefas acadêmicas por matéria, status (`pendente`, `em_andamento`, `concluida`) e data limite. A listagem é pública com busca e ordenação, enquanto a criação, edição e exclusão exigem autenticação com Google e ficam vinculadas ao usuário autenticado.

## Tecnologias utilizadas
- **Frontend:** HTML5 semântico, CSS3, Bootstrap 5, JavaScript (ES Modules, `fetch` com `async/await`), Firebase Authentication (Google).
- **Backend:** Node.js, Express (`express.Router`, ES Modules), `cors`, `dotenv`, `mysql2/promise`, `firebase-admin`.
- **Banco de dados:** MySQL.

## Autenticação escolhida
- **Opção B — Firebase / Login com Google** (`signInWithPopup` no frontend e `verifyIdToken` no backend com `firebase-admin`).

## Como criar o banco e executar o projeto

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
4. Registre um aplicativo **Web** no projeto, copie o `firebaseConfig` e cole em `frontend/js/firebase-config.js`.
5. Em **Configurações do projeto > Contas de serviço**, clique em **Gerar nova chave privada** e salve o arquivo como `backend/key.json` (esse arquivo já está no `.gitignore` e nunca deve ir para o Git).

### 3. Backend
```bash
cd backend
npm install
cp .env.example .env
```
Edite o arquivo `backend/.env` com os dados do seu MySQL e o caminho da chave do Firebase (`FIREBASE_KEY_PATH=./key.json`), e inicie o servidor:
```bash
npm run dev
```
A API ficará disponível em `http://localhost:3000`.

### 4. Frontend
Abra a pasta `frontend/` com a extensão **Live Server** do VS Code ou execute um servidor estático local:
```bash
npx serve frontend
```
Acesse no navegador pelo endereço exibido (ex.: `http://localhost:3000` para a API e `http://localhost:5500` ou `http://localhost:3001` para o frontend).

## Endpoints da API

| Método | Rota | Autenticação | Descrição | Status esperados |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/tarefas?busca=&ordem=asc\|desc` | Pública | Lista tarefas com busca por título/matéria e ordenação | `200`, `500` |
| `GET` | `/tarefas/:id` | Pública | Busca uma tarefa por ID | `200`, `400`, `404`, `500` |
| `POST` | `/tarefas` | Obrigatória (`Bearer`) | Cria nova tarefa vinculada ao usuário do token | `201`, `400`, `401`, `500` |
| `PUT` | `/tarefas/:id` | Obrigatória (`Bearer`) | Atualiza tarefa do usuário autenticado | `200`, `400`, `401`, `403`, `404`, `500` |
| `DELETE` | `/tarefas/:id` | Obrigatória (`Bearer`) | Remove tarefa do usuário autenticado | `200`, `400`, `401`, `403`, `404`, `500` |
