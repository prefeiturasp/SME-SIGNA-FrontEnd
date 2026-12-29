// Steps de seleção de linha gravam o índice em "@designacaoIndex" (lido por
// "navega para a seção Action"/"clica e seleciona a opção", cessacao_steps.js)
// e "@nomeServidorSelecionado"/"@seiLinhaSelecionada" para validar depois que
// a tela de destino carregou os dados da linha certa.

import { When, Then } from '@badeball/cypress-cucumber-preprocessor'
import { acoesListagemLocators } from '../../ui/locators/atos_administrativos_complementar_locators'
import { atosAdministrativosPack } from '../../ui/locators/atos_administrativos_locators'

// Seleção de linha via filtro Tipo/Status
// Filtra antes de escolher a linha: a listagem sem filtro esconde tipos raros
// nas primeiras páginas por volume de dados de teste acumulado em QA.
const aplicarFiltroTipoStatus = ({ tipo, status }) => {
  if (tipo) {
    atosAdministrativosPack.filtros.tipo().should('be.visible').click()
    cy.wait(500)
    atosAdministrativosPack.dropdown.opcao(tipo).should('be.visible').click()
  }
  if (status) {
    atosAdministrativosPack.filtros.status().should('be.visible').click()
    cy.wait(500)
    atosAdministrativosPack.dropdown.opcao(status).should('be.visible').click()
  }

  cy.intercept('POST', '**/pages/atos-administrativos**').as('pesquisarAtosComplementar')
  atosAdministrativosPack.botoes.pesquisar().should('be.visible').and('not.be.disabled').click()
  cy.wait('@pesquisarAtosComplementar', { timeout: 15000 })
  cy.wait(500)
}

// Escopado ao dropdown aberto — sem isso "ul li span" também casa com o menu
// lateral (<aside>), inflando a contagem.
// O antd só marca o dropdown com .ant-dropdown-hidden quando a animação de
// saída termina. Se o próximo menu abrir antes disso, os dois ficam
// "visíveis" ao mesmo tempo e os textos se misturam. Exigir exatamente 1
// dropdown aberto evita ler o menu da linha anterior.
const DROPDOWN_ABERTO = '.ant-dropdown:not(.ant-dropdown-hidden)'

const spansDoMenuAberto = () =>
  cy.get(DROPDOWN_ABERTO, { timeout: 10000 }).should('have.length', 1).find('li span')

const fecharMenuAberto = () => {
  cy.get('body').click(0, 0)
  return cy.get(DROPDOWN_ABERTO, { timeout: 10000 }).should('not.exist')
}

const guardarDadosDaLinha = (index) => {
  cy.wrap(index).as('designacaoIndex')
  acoesListagemLocators.colunaServidorIndicado(index).invoke('text').then((t) => {
    cy.wrap(t.trim()).as('nomeServidorSelecionado')
  })
  acoesListagemLocators.colunaNumeroSei(index).invoke('text').then((t) => {
    const sei = t.trim()
    cy.wrap(sei).as('seiLinhaSelecionada')
    // A base de QA tem SEIs duplicados entre linhas — grava a contagem antes
    // de agir pra comparar CONTAGEM (não presença) depois.
    cy.get(acoesListagemLocators.linhas).then(($rows) => {
      const ocorrencias = $rows.toArray().filter((el) => el.textContent.includes(sei)).length
      cy.wrap(ocorrencias).as('ocorrenciasSeiAntes')
    })
  })
}

const selecionarLinhaAleatoriaFiltrada = (descricao, filtro) => {
  aplicarFiltroTipoStatus(filtro)

  // O filtro pode legitimamente não ter nenhum registro em QA — falha aqui,
  // cedo e com mensagem clara, em vez de um erro obscuro de índice depois.
  cy.get('tbody', { timeout: 15000 }).then(($tbody) => {
    if (/não há dados/i.test($tbody.text())) {
      throw new Error(`Nenhum registro do tipo "${descricao}" disponível na base de QA no momento (listagem retornou "Não há dados") — cenário depende de massa de dado que hoje não existe no ambiente, não é falha de código.`)
    }
  })

  atosAdministrativosPack.tabela.linhas().should(($linhas) => {
    expect($linhas.length, `linhas encontradas para "${descricao}"`).to.be.greaterThan(0)
  })

  atosAdministrativosPack.tabela.linhas().its('length').then((total) => {
    const index = Math.floor(Math.random() * total)
    cy.log(`✓ Linha ${index}/${total} selecionada — ${descricao}`)
    guardarDadosDaLinha(index)
  })
}

When('seleciona uma designação publicada de forma aleatoria na listagem', () => {
  selecionarLinhaAleatoriaFiltrada('designação publicada', { tipo: 'Designação', status: 'Publicado' })
})

When('seleciona uma designação não publicada de forma aleatoria na listagem', () => {
  selecionarLinhaAleatoriaFiltrada('designação não publicada', { tipo: 'Designação', status: 'Aguardando publicação' })
})

When('seleciona uma cessação de forma aleatoria na listagem', () => {
  selecionarLinhaAleatoriaFiltrada('cessação', { tipo: 'Cessação' })
})

When('seleciona uma insubsistência de forma aleatoria na listagem', () => {
  selecionarLinhaAleatoriaFiltrada('insubsistência', { tipo: 'Insubsistência de Designação' })
})

// Seleção de linha pelas opções do menu (regras de negócio)
// Não dá pra saber pela tabela se um ato já tem cessação/insubsistência/
// apostila vinculada — só abrindo o próprio menu de ações (a opção já
// executada some do menu, ver filtrarItemsDuplicadas no front).
const textosDoMenuDaLinha = (index) =>
  acoesListagemLocators.dropdownTrigger(index).click({ force: true }).then(() => {
    return spansDoMenuAberto().then(($spans) => {
      const textos = $spans.map((i, el) => Cypress.$(el).text().trim().toLowerCase()).get()
      // Encadeia o fechamento do dropdown ANTES de devolver o resultado —
      // retornar um valor síncrono depois de disparar comandos cy sem
      // encadear (bug original) gera "mixing up async and sync code".
      return fecharMenuAberto().then(() => textos)
    })
  })

const menuContem = (textos, opcao) => textos.includes(opcao.trim().toLowerCase())

// Percorre as linhas da listagem filtrada (paginando) até achar uma cujo menu
// satisfaça o critério — a candidata válida nem sempre está na 1ª página.
const selecionarLinhaPorMenu = (descricao, filtro, criterio, explicacaoCriterio) => {
  aplicarFiltroTipoStatus(filtro)

  const tentarNaPaginaAtual = () => {
    atosAdministrativosPack.tabela.linhas().should(($linhas) => {
      expect($linhas.length, `linhas encontradas para "${descricao}"`).to.be.greaterThan(0)
    })

    atosAdministrativosPack.tabela.linhas().its('length').then((totalLinhas) => {
      const tentarLinha = (indices) => {
        if (indices.length === 0) {
          irParaProximaPaginaOuDesistir()
          return
        }
        const [index, ...resto] = indices
        textosDoMenuDaLinha(index).then((textos) => {
          if (criterio(textos)) {
            cy.log(`✓ Linha ${index} selecionada — ${descricao}`)
            guardarDadosDaLinha(index)
            return
          }
          tentarLinha(resto)
        })
      }
      // Ordem embaralhada: mantém a escolha aleatória entre as qualificadas.
      const indices = Cypress._.shuffle(Array.from({ length: totalLinhas }, (_, i) => i))
      tentarLinha(indices)
    })
  }

  const irParaProximaPaginaOuDesistir = () => {
    cy.get('.ant-pagination-next', { timeout: 10000 }).then(($next) => {
      if ($next.hasClass('ant-pagination-disabled')) {
        throw new Error(`Nenhuma linha "${descricao}" (${explicacaoCriterio}) encontrada em nenhuma página da listagem filtrada — cenário depende de massa de dado que hoje não existe no ambiente, não é falha de código.`)
      }
      cy.wrap($next).click({ force: true })
      cy.wait(1000)
      tentarNaPaginaAtual()
    })
  }

  tentarNaPaginaAtual()
}

const selecionarLinhaSemOpcaoNoMenu = (descricao, opcaoAusente) =>
  selecionarLinhaPorMenu(
    descricao,
    { tipo: 'Designação', status: 'Publicado' },
    (textos) => !menuContem(textos, opcaoAusente),
    `sem "${opcaoAusente}" no menu`
  )

When('seleciona uma designação com cessação vinculada de forma aleatoria na listagem', () => {
  selecionarLinhaSemOpcaoNoMenu('designação com cessação vinculada', 'Cessar')
})

When('seleciona um ato com insubsistência vinculada de forma aleatoria na listagem', () => {
  selecionarLinhaSemOpcaoNoMenu('ato com insubsistência vinculada', 'Tornar insubsistente')
})

// Designação com apostila válida (não insubsistente) perde "Apostilar" do menu
// (possuiApostilaValida no front, dez/2026) — sorteio puro caía nelas e o
// cenário falhava por massa de dado, não por regressão.
When('seleciona uma designação publicada sem apostila vinculada de forma aleatoria na listagem', () => {
  selecionarLinhaPorMenu(
    'designação publicada sem apostila vinculada',
    { tipo: 'Designação', status: 'Publicado' },
    (textos) => menuContem(textos, 'Apostilar'),
    'com "Apostilar" no menu'
  )
})

When('seleciona uma designação não publicada sem apostila vinculada de forma aleatoria na listagem', () => {
  selecionarLinhaPorMenu(
    'designação não publicada sem apostila vinculada',
    { tipo: 'Designação', status: 'Aguardando publicação' },
    (textos) => menuContem(textos, 'Apostilar'),
    'com "Apostilar" no menu'
  )
})

// Apostila já anulada perde "Anular Apostila" do menu (sobra só "Editar
// Apostila") — sorteio puro caía nelas e o retry de "clica e seleciona a
// opção" (cessacao_steps.js) recarrega a página SEM o filtro de tipo.
When('seleciona uma apostila ainda não anulada de forma aleatoria na listagem', () => {
  selecionarLinhaPorMenu(
    'apostila ainda não anulada',
    { tipo: 'Apostila de Designação' },
    (textos) => menuContem(textos, 'Anular Apostila'),
    'com "Anular Apostila" no menu'
  )
})

// Mesmo critério para "Apostila de Cessação" — base pequena em QA (2 registros
// em 16/11/2026); anular uma delas tiraria a opção do menu na próxima execução.
When('seleciona uma apostila de cessação ainda não anulada de forma aleatoria na listagem', () => {
  selecionarLinhaPorMenu(
    'apostila de cessação ainda não anulada',
    { tipo: 'Apostila de Cessação' },
    (textos) => menuContem(textos, 'Anular Apostila'),
    'com "Anular Apostila" no menu'
  )
})

// O backend recusa excluir designação com ato vinculado (ex.: id 278 em QA,
// não publicada mas com insubsistência — continuou existindo após o
// "Excluir"). Sem vínculo, o menu traz Apostilar, Cessar e Tornar
// insubsistente; cada ato vinculado remove a opção correspondente.
When('seleciona uma designação não publicada sem atos vinculados de forma aleatoria na listagem', () => {
  selecionarLinhaPorMenu(
    'designação não publicada sem atos vinculados',
    { tipo: 'Designação', status: 'Aguardando publicação' },
    (textos) => ['Excluir', 'Apostilar', 'Cessar', 'Tornar insubsistente'].every((o) => menuContem(textos, o)),
    'com Excluir, Apostilar, Cessar e Tornar insubsistente no menu'
  )
})

// Validação dos dados carregados na tela de destino
// Confirma que a tela chegou pré-carregada com o ato certo, comparando com o
// nome do servidor OU o Nº SEI capturados na listagem antes de navegar — um
// único critério fixo falha numa das famílias de tela (Apostila nunca exibe
// o nome do servidor; nomes de servidor também se repetem entre registros).
const validarDadosCarregados = () => {
  cy.get('.ant-spin, .loading, .spinner', { timeout: 15000 }).should('not.exist')

  cy.get('@nomeServidorSelecionado').then((nome) => {
    cy.get('@seiLinhaSelecionada').then((sei) => {
      const nomeUtil = nome && nome !== '-' ? nome : null
      const seiUtil = sei && sei !== '-' ? sei : null

      if (!nomeUtil && !seiUtil) {
        cy.log('Servidor indicado e Nº SEI vazios na listagem de origem — validação pulada')
        return
      }

      cy.get('main', { timeout: 15000 }).should(($main) => {
        const texto = $main.text()
        const valoresInputs = [...$main[0].querySelectorAll('input, textarea')].map((el) => el.value)
        // Na Apostila o nome do servidor indicado virou <input> editável — busca no valor também.
        const nomeEncontrado = !!nomeUtil && (texto.includes(nomeUtil) || valoresInputs.includes(nomeUtil))
        const seiEncontrado = !!seiUtil && (texto.includes(seiUtil) || valoresInputs.includes(seiUtil))
        expect(
          nomeEncontrado || seiEncontrado,
          `dados da linha selecionada carregados na tela (nome "${nomeUtil}" ou Nº SEI "${seiUtil}")`
        ).to.be.true
      })
    })
  })
}

Then('os dados da designação selecionada já aparecem carregados na tela', validarDadosCarregados)
Then('os dados da cessação selecionada já aparecem carregados na tela', validarDadosCarregados)
Then('os dados da apostila selecionada já aparecem carregados na tela', validarDadosCarregados)

Then('não deve exibir o modal de busca de portaria', () => {
  cy.get('body').then(($body) => {
    if ($body.find('[role="dialog"]').length > 0) {
      throw new Error('Modal de busca de portaria não deveria aparecer — a ação partiu de um ato já existente')
    }
  })
  cy.log('✓ Modal de busca de portaria não exibido')
})

// Tipo de apostila é implícito na navegação (query string ?origem=...) e
// exibido como rótulo de texto — checa os dois sinais.
Then('o tipo de apostila pré-selecionado é {string}', (tipo) => {
  const origem = tipo.trim().toLowerCase() === 'cessação' ? 'cessacao' : 'designacao'
  cy.url({ timeout: 15000 }).should('include', `origem=${origem}`)
  cy.get('main', { timeout: 15000 }).contains(tipo, { timeout: 15000 }).should('be.visible')
})

Then('o sistema exibe a tela de anulação de apostila', () => {
  cy.url({ timeout: 15000 }).should('include', 'anular-apostila')
  cy.get('main', { timeout: 15000 }).contains(/Anular Apostila/i, { timeout: 15000 }).should('be.visible')
  cy.wait(1000)
})

Then('o sistema direciona para a tela de detalhes da insubsistência', () => {
  cy.url({ timeout: 15000 }).should('include', 'tornar-sem-efeito')
  cy.get('main', { timeout: 15000 }).contains(/Detalhes da insubsistência/i, { timeout: 15000 }).should('be.visible')
  cy.wait(1000)
})

// Excluir designação (Modal.confirm)

Then('o sistema exibe o modal de confirmação {string}', (titulo) => {
  acoesListagemLocators.modalConfirm.container().should('be.visible')
  acoesListagemLocators.modalConfirm.titulo().should('contain.text', titulo)
})

Then('o modal exibe o texto {string}', (texto) => {
  acoesListagemLocators.modalConfirm.conteudo().should('contain.text', texto)
})

When('confirma a exclusão clicando em {string}', (botao) => {
  acoesListagemLocators.modalConfirm.botao(botao).click({ force: true })
})

When('cancela a exclusão clicando em {string}', (botao) => {
  acoesListagemLocators.modalConfirm.botao(botao).click({ force: true })
})

// Espera QUALQUER notificação e só então compara o texto — se o backend
// recusar a ação, a falha mostra a mensagem de erro real em vez de um
// "não encontrou o texto" genérico.
Then('o sistema exibe a notificação {string}', (texto) => {
  cy.get('.ant-notification-notice', { timeout: 20000 }).first().then(($notice) => {
    const recebido = $notice.text().trim()
    expect(recebido, `notificação exibida (esperado: "${texto}")`).to.include(texto)
  })
})

Then('o modal de confirmação é fechado', () => {
  cy.get('.ant-modal-confirm', { timeout: 10000 }).should('not.exist')
})

// Compara CONTAGEM de ocorrências do SEI (antes vs. depois), não presença —
// evita falso negativo quando outra linha compartilha o mesmo SEI duplicado.
Then('a designação excluída não aparece mais na listagem', () => {
  cy.url({ timeout: 15000 }).should('include', 'atos-administrativos')
  cy.get('@seiLinhaSelecionada').then((sei) => {
    if (!sei || sei === '-') return
    cy.get('@ocorrenciasSeiAntes').then((ocorrenciasAntes) => {
      cy.get('table tbody', { timeout: 15000 }).should(($tbody) => {
        const linhas = $tbody[0].querySelectorAll('tr:not(.ant-table-measure-row)')
        const ocorrenciasDepois = [...linhas].filter((el) => el.textContent.includes(sei)).length
        expect(ocorrenciasDepois, `ocorrências do Nº SEI "${sei}" após excluir (antes: ${ocorrenciasAntes})`).to.equal(ocorrenciasAntes - 1)
      })
    })
  })
})

Then('a designação permanece na listagem', () => {
  cy.get('@seiLinhaSelecionada').then((sei) => {
    if (sei && sei !== '-') {
      cy.get('table tbody', { timeout: 15000 }).should('contain.text', sei)
    }
  })
})

// Regras de exibição do menu de ações
// Roda logo após "navega para a seção Action" (cessacao_steps.js), que já
// deixa o dropdown aberto.
Then('o menu de ações exibe as opções:', (dataTable) => {
  const opcoes = dataTable.raw().flat().map((o) => o.trim()).filter(Boolean)
  spansDoMenuAberto().then(($spans) => {
    const textos = $spans.map((i, el) => Cypress.$(el).text().trim().toLowerCase()).get()
    opcoes.forEach((opcao) => {
      expect(textos, `menu de ações contém "${opcao}"`).to.include(opcao.toLowerCase())
    })
  })
})

Then('o menu de ações não exibe a opção {string}', (opcao) => {
  spansDoMenuAberto().then(($spans) => {
    const textos = $spans.map((i, el) => Cypress.$(el).text().trim().toLowerCase()).get()
    expect(textos, `menu de ações NÃO deveria conter "${opcao}"`).to.not.include(opcao.trim().toLowerCase())
  })
})
