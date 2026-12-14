CREATE DATABASE IF NOT EXISTS agenda_estudos
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE agenda_estudos;

CREATE TABLE IF NOT EXISTS usuarios (
  id INT AUTO_INCREMENT PRIMARY KEY,
  uid VARCHAR(128) NOT NULL UNIQUE,
  nome VARCHAR(120) NULL,
  email VARCHAR(150) NOT NULL,
  criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS tarefas (
  id INT AUTO_INCREMENT PRIMARY KEY,
  titulo VARCHAR(150) NOT NULL,
  materia VARCHAR(100) NOT NULL,
  status ENUM('pendente', 'em_andamento', 'concluida') NOT NULL DEFAULT 'pendente',
  data_limite DATE NULL,
  usuario_id INT NOT NULL,
  criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_tarefas_usuario
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
    ON DELETE CASCADE
);

-- Dados iniciais de exemplo para a listagem pública
INSERT INTO usuarios (uid, nome, email)
VALUES ('demo-uid-001', 'Estudante Exemplo', 'estudante@unemat.br')
ON DUPLICATE KEY UPDATE nome = VALUES(nome);

INSERT INTO tarefas (titulo, materia, status, data_limite, usuario_id)
SELECT 'Revisar rotas e middlewares no Express', 'Desenvolvimento Web', 'concluida', '2026-12-10', id
FROM usuarios WHERE uid = 'demo-uid-001'
LIMIT 1;

INSERT INTO tarefas (titulo, materia, status, data_limite, usuario_id)
SELECT 'Praticar consultas SQL com JOIN e LIKE', 'Banco de Dados', 'em_andamento', '2026-12-14', id
FROM usuarios WHERE uid = 'demo-uid-001'
LIMIT 1;

INSERT INTO tarefas (titulo, materia, status, data_limite, usuario_id)
SELECT 'Estudar Fetch API com async/await', 'Desenvolvimento Web', 'pendente', '2026-12-18', id
FROM usuarios WHERE uid = 'demo-uid-001'
LIMIT 1;
