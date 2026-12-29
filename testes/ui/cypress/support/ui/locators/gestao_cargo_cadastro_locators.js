// =====================================================
// LOCATORS — GESTÃO DE CARGOS BASE (Cadastro / Edição)
// =====================================================

// matchCase: false — os rótulos do formulário já mudaram de caixa entre
// versões (ex.: "Descrição Resumida" → "Descrição resumida", dez/2026).
const campoPorLabel = (label) =>
  cy.contains('label', label, { timeout: 15000, matchCase: false })
    .invoke('attr', 'for')
    .then((forId) => cy.get(`#${forId}`))

const comboboxPorLabel = (label) =>
  cy.contains('label', label, { timeout: 15000, matchCase: false })
    .parent()
    .find('button[role="combobox"]')

// Rótulo exibido → data-testid do Switch (SwitchField).
const SWITCH_TESTID_POR_LABEL = {
  'Utilizado para funções?': 'input-utilizacao-funcoes',
  'Utilizado para designações?': 'input-utilizacao-designacoes',
  'Utilizado para STE?': 'input-utilizado-para-ste',
  'Utilizado para permutas?': 'input-utilizado-para-permutas',
  'Cargo Base fictício?': 'input-cargo-base-ficticio',
  'Testar laudo?': 'input-testar-laudo',
  'Pesquisar Licenças no SIGPEC': 'input-pesquisar-licencas-no-sigpec',
}

export const gestaoCargoCadastroPack = {
  titulo: () =>
    cy.get('main', { timeout: 15000 }).contains('h1', 'Cadastrar cargo base', { timeout: 15000 }),

  campoPorLabel,
  comboboxPorLabel,

  // Modal "Selecione um cargo" aberto por "Cadastrar novo cargo" (desde
  // 24/11/2026). Não fecha com Esc — só pelos botões Cancelar/Continuar.
  modalSelecaoCargo: {
    dialog: () => cy.get('[role="dialog"]', { timeout: 15000 }).filter(':contains("Selecione um cargo")'),
    combobox: () => cy.get('[role="dialog"] [data-testid="select-codigo-cargo-eol"]', { timeout: 15000 }),
    botaoContinuar: () => cy.get('[data-testid="botao-continuar-selecao-de-cargo"]', { timeout: 10000 }),
    botaoCancelar: '[data-testid="botao-cancelar-selecao-de-cargo"]',
  },

  // Wizard do cadastro (Informações → Utilização → Módulo do cargo).
  botaoProximo: () => cy.get('[data-testid="btn-proximo"]', { timeout: 10000 }),
  botaoAnterior: () => cy.get('[data-testid="btn-anterior"]', { timeout: 10000 }),

  codigoCargoEol: {
    trigger: () =>
      cy.get('[data-testid="select-codigo-cargo-eol"]', { timeout: 15000 }),
    opcoes: () =>
      cy.get('[cmdk-item], [role="option"]', { timeout: 10000 }),
  },

  switchPorLabel: (label) => {
    const testId = SWITCH_TESTID_POR_LABEL[label]
    if (!testId) {
      throw new Error(`Switch de "Utilização do cargo" não mapeado para o rótulo "${label}". Rótulos conhecidos: ${Object.keys(SWITCH_TESTID_POR_LABEL).join(', ')}`)
    }
    return cy.get(`[data-testid="${testId}"]`, { timeout: 10000 })
  },

  mensagensDeErro: () =>
    cy.get('p.text-destructive', { timeout: 10000 }),
}

export const gestaoCargoCadastroUrls = {
  pagina: 'gestao/criar-editar-cargo-base',
}
