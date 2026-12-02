// Arquivo principal de suporte do Cypress
// Importa todos os comandos personalizados e configurações

// Importar comandos do Cypress
import './commands';
import '@shelex/cypress-allure-plugin';
import 'cypress-mochawesome-reporter/register';
import 'cypress-plugin-api';

// Importar comandos personalizados
import './ui/commands/commands_globais';
import './ui/commands/commands_login';
import './ui/commands/commands_slowmo';

// Importar comandos de API EOL
import './api/commands';

// Importar comandos de API SIGNA (backend próprio, JWT)
import './api/commands_signa';

// Sorry Cypress: envia o resultado de cada teste ao dashboard. Só via
// "cypress-cloud run"; em "cypress run" as tasks currents:* não existem.
if (Cypress.env('currents_marker')) {
  require('cypress-cloud/support');
}

// Configurações globais
Cypress.on('uncaught:exception', (err, runnable) => {
  // Retorna false para prevenir que erros não capturados falhem o teste
  // Útil para ignorar erros de terceiros que não afetam o teste
  return false;
});

// Before hook global - executa antes de cada teste
beforeEach(() => {
  cy.viewport(1920, 1080);
});

// After hook global - executa após cada teste
afterEach(function() {
  // capture: 'fullPage' evita o erro "height greater than zero" quando o teste
  // falha dentro de um within() ou com viewport não renderizado
  // No Jenkins (CI) não gera evidência — só localmente.
  if (!Cypress.env('CI') && this.currentTest.state === 'failed') {
    const testName = this.currentTest.title.replace(/\s+/g, '_');
    cy.screenshot(`failed-${testName}`, { capture: 'fullPage' });
  }
});
