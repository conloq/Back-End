// Teste de fumaça: sobe a API como no deploy e confere o mínimo.
// - /health responde 200 sem tocar o banco.
// - Com SMOKE_REQUIRE_DB=true (o CI liga), a API também precisa conectar no banco.
// Rodar: npm test (precisa das variáveis do .env; o banco só é exigido com SMOKE_REQUIRE_DB=true).
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const raiz = fileURLToPath(new URL('..', import.meta.url));
const porta = String(18000 + Math.floor(Math.random() * 1000));
const exigeBanco = process.env.SMOKE_REQUIRE_DB === 'true';

let api;
let saida = '';

function esperar(texto, ms = 20000) {
  return new Promise((resolve, reject) => {
    const limite = setTimeout(
      () => reject(new Error(`Não apareceu "${texto}" em ${ms} ms.\nSaída:\n${saida}`)),
      ms,
    );
    const conferir = () => {
      if (typeof texto === 'string' ? saida.includes(texto) : texto.test(saida)) {
        clearTimeout(limite);
        resolve();
      } else if (api.exitCode !== null) {
        clearTimeout(limite);
        reject(new Error(`A API encerrou (código ${api.exitCode}).\nSaída:\n${saida}`));
      } else {
        setTimeout(conferir, 100);
      }
    };
    conferir();
  });
}

before(async () => {
  api = spawn(process.execPath, ['app.js'], {
    cwd: raiz,
    env: { ...process.env, PORT: porta },
  });
  api.stdout.on('data', (d) => (saida += d));
  api.stderr.on('data', (d) => (saida += d));
  await esperar('Servidor iniciado');
});

after(() => api?.kill());

test('GET /health responde 200 com { message: "ok" }', async () => {
  const resposta = await fetch(`http://localhost:${porta}/health`);
  assert.equal(resposta.status, 200);
  assert.deepEqual(await resposta.json(), { message: 'ok' });
});

test(
  'a API conecta no banco',
  { skip: !exigeBanco && 'SMOKE_REQUIRE_DB não está ligado' },
  async () => {
    await esperar(/realizada com sucesso|erro ao tentar se conectar ao banco/);
    assert.match(saida, /Conexão com o banco de dados realizada com sucesso/);
  },
);
