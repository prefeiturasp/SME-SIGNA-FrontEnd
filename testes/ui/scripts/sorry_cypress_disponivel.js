// Usado pelo Jenkinsfile para decidir se grava no Sorry Cypress: sai com 0 se o
// servidor aceita conexão e com 1 se não. Assim, uma queda dele (ou falta de
// rede no agente) não impede a execução dos testes.
const net = require("net");

const TEMPO_LIMITE_MS = 5000;

function encerrar(disponivel, motivo) {
  console.log(
    disponivel
      ? "Sorry Cypress disponível: a execução será gravada."
      : `Sorry Cypress indisponível (${motivo}): a execução não será gravada.`
  );
  process.exit(disponivel ? 0 : 1);
}

try {
  const url = new URL(require("../currents.config.js").cloudServiceUrl);
  const porta = Number(url.port) || (url.protocol === "https:" ? 443 : 80);
  const conexao = net.connect({ host: url.hostname, port: porta });

  conexao.setTimeout(TEMPO_LIMITE_MS);
  conexao.once("connect", () => encerrar(true));
  conexao.once("timeout", () => encerrar(false, "tempo esgotado"));
  conexao.once("error", (erro) => encerrar(false, erro.code || erro.message));
} catch (erro) {
  encerrar(false, erro.code || erro.message);
}
