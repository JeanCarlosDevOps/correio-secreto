const express = require("express");
const cors = require("cors");
const sqlite3 = require("sqlite3").verbose();
const { v4: uuidv4 } = require("uuid"); // Importa o gerador de IDs

const app = express();
app.use(express.json()); // Permite ler JSON vindo do front
app.use(cors());
app.use(express.static("public"));

// 1. Configuração do Banco de Dados (Cria o arquivo 'dados.db')
const db = new sqlite3.Database("./dados.db", (err) => {
  if (err) console.error("Erro ao conectar no banco:", err.message);
  else console.log("Conectado ao banco SQLite.");
});

// 2. Cria a tabela se ela não existir
db.run(`CREATE TABLE IF NOT EXISTS segredos (
    id TEXT PRIMARY KEY,
    texto TEXT
)`);

// Rota 1: SALVAR o segredo
app.post("/criar", (req, res) => {
  const { texto } = req.body;
  const id = uuidv4(); // Gera um ID único

  const sql = `INSERT INTO segredos (id, texto) VALUES (?, ?)`;

  db.run(sql, [id, texto], function (err) {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    // Devolve o ID para o front montar o link
    res.json({ id: id });
  });
});

// Rota 2: LER E DELETAR o segredo (A mágica acontece aqui)
app.get("/ler/:id", (req, res) => {
  const { id } = req.params;

  // Primeiro buscamos o segredo
  const sqlSelect = `SELECT texto FROM segredos WHERE id = ?`;

  db.get(sqlSelect, [id], (err, row) => {
    if (err) return res.status(500).json({ error: err.message });

    if (!row) {
      // Se não achou, é porque já foi lido ou nunca existiu
      return res
        .status(404)
        .json({
          error: "Essa mensagem não existe ou já foi lida e destruída!",
        });
    }

    // Se achou, salvamos o texto na memória...
    const segredo = row.texto;

    // ...e DELETAMOS do banco imediatamente!
    db.run(`DELETE FROM segredos WHERE id = ?`, [id], (err) => {
      if (err) console.error("Erro ao deletar:", err);
    });

    // Entregamos o segredo para o usuário
    res.json({ texto: segredo });
  });
});

app.listen(3000, () => {
  console.log("🕵️ Correio Secreto rodando na porta 3000");
});
