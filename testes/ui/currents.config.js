// Configuração do cypress-cloud para gravar no Sorry Cypress da SME.
// O endereço é da rede interna e o Sorry Cypress aceita qualquer chave; nenhuma
// senha fica aqui. CURRENTS_API_URL e CURRENTS_RECORD_KEY no .env sobrescrevem.
const fs = require("fs");
const path = require("path");
const dotenv = require("dotenv");

// parse em vez de config(): não joga o .env inteiro no process.env, senão
// variáveis como CYPRESS_VIDEO passariam a alterar a execução.
const arquivoEnv = path.resolve(__dirname, ".env");
const variaveis = {
  ...(fs.existsSync(arquivoEnv) ? dotenv.parse(fs.readFileSync(arquivoEnv)) : {}),
  ...process.env,
};

module.exports = {
  projectId: "SME-SIGNA",
  recordKey: variaveis.CURRENTS_RECORD_KEY || "somekey",
  cloudServiceUrl: variaveis.CURRENTS_API_URL || "http://10.50.1.202:1234",
};
