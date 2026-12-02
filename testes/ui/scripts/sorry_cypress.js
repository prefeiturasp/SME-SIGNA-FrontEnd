// Integração com o Sorry Cypress (cypress-dashboard.sme.prefeitura.sp.gov.br).
// Só atua quando a suíte roda via "npx cypress-cloud run": o CLI injeta
// currents_marker no env. Em "npx cypress run"/"cypress open" nada muda.

// O Cypress guarda um único handler por evento de ciclo de vida: o último
// registro substitui os anteriores. Como Cucumber, Allure e cypress-cloud usam
// os mesmos eventos, aqui todos são acumulados e executados em sequência.
const EVENTOS_COMPOSTOS = [
  "before:run",
  "after:run",
  "before:spec",
  "after:spec",
  "after:screenshot",
];

function comporEventos(on) {
  const handlers = {};

  return (evento, handler) => {
    if (!EVENTOS_COMPOSTOS.includes(evento)) return on(evento, handler);

    if (!handlers[evento]) {
      handlers[evento] = [];
      on(evento, async (...args) => {
        let retorno;
        for (const executar of handlers[evento]) {
          const resultado = await executar(...args);
          if (resultado !== undefined) retorno = resultado;
        }
        return retorno;
      });
    }

    handlers[evento].push(handler);
  };
}

const estaGravando = (config) => Boolean(config.env.currents_marker);

// O cypress-cloud envia a configuração resolvida ao dashboard, que abre sem
// login. Todo bloco "env" (usuário, senha, chave da API) é retirado da cópia
// entregue a ele; ficam só as variáveis internas currents_*.
function configSemSegredos(config) {
  const copia = JSON.parse(
    JSON.stringify(config, (chave, valor) =>
      chave === "env" ? undefined : valor
    )
  );

  copia.env = Object.fromEntries(
    Object.entries(config.env).filter(([chave]) => chave.startsWith("currents_"))
  );

  return copia;
}

// Deve ser o último passo do setupNodeEvents: o plugin grava a configuração
// final (já com os specs filtrados por tag) para o CLI do cypress-cloud.
async function ativarGravacao(on, config) {
  const { cloudPlugin } = require("cypress-cloud/plugin");
  await cloudPlugin(on, configSemSegredos(config));
}

module.exports = { comporEventos, estaGravando, ativarGravacao };
