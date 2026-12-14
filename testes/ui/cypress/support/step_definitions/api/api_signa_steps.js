/// <reference types="cypress" />

import { When, Then } from '@badeball/cypress-cucumber-preprocessor'
import { SIGNA_API_CONFIG } from '../../api/config_signa'

// ============================================================================
// API SIGNA — autenticação, segurança e cadastros de gestão (api_signa.feature)
// ============================================================================
// Reaproveita os steps compartilhados de api_designacao_servidor_steps.js:
//   "que estou autenticado na API do SIGNA" e
//   "o status code da resposta do SIGNA deve ser {int}" (lê o alias @response).

const baseUrl = () => Cypress.env('SIGNA_API_BASE_URL') || SIGNA_API_CONFIG.BASE_URL

const listaDoTexto = (texto) => texto.split(',').map((item) => item.trim()).filter(Boolean)

// Login e /usuario/me usam cy.request com log desligado (em vez de cy.api, que
// renderiza o corpo da resposta no runner): as respostas trazem e-mail e CPF
// do usuário de teste, que não devem aparecer em screenshot/relatório. Pelo
// mesmo motivo, os asserts sobre esses valores comparam booleanos: o Chai
// imprime os dois lados da comparação no log e na mensagem de erro.
const loginSigna = (username, password) =>
  cy.request({
    method: 'POST',
    url: `${baseUrl()}/usuario/login`,
    body: { username, password },
    failOnStatusCode: false,
    timeout: SIGNA_API_CONFIG.TIMEOUT,
    log: false,
  }).then((res) => {
    Cypress.log({ name: 'POST', message: `/usuario/login → HTTP ${res.status}` })
    cy.wrap(res, { log: false }).as('response')
    cy.wrap(res, { log: false }).as('loginSigna')
  })

// Payload do JWT em base64url → objeto (só lê os claims, não valida assinatura).
const decodificarClaimsJwt = (token) => {
  const payload = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')
  const comPadding = payload + '='.repeat((4 - (payload.length % 4)) % 4)
  return JSON.parse(atob(comPadding))
}

// ============================================================================
// AUTENTICAÇÃO — POST /usuario/login e GET /usuario/me
// ============================================================================

When('eu faço login na API do SIGNA com as credenciais de teste', () => {
  const username = Cypress.env('username')
  const password = Cypress.env('password')

  if (!username || !password) {
    throw new Error(
      'SIGNA_USERNAME/SIGNA_PASSWORD não configurados! Verifique o arquivo .env (local) ou o secret da esteira (CI).'
    )
  }

  loginSigna(username, password)
})

// Usuário inexistente (e não senha errada de um usuário real): várias
// tentativas com senha errada podem bloquear a conta de teste no CoreSSO.
When('eu faço login na API do SIGNA com o usuário {string} e a senha {string}', (username, password) => {
  loginSigna(username, password)
})

Then('o login do SIGNA deve retornar um token JWT de acesso válido', () => {
  cy.get('@loginSigna').then((res) => {
    expect(res.status, 'status do login').to.eq(200)

    const { token } = res.body
    expect(typeof token, 'tipo do token').to.eq('string')
    expect(token.split('.').length, 'partes do JWT (header.payload.assinatura)').to.eq(3)

    const claims = decodificarClaimsJwt(token)
    const agoraEmSegundos = Math.floor(Date.now() / 1000)

    expect(claims.token_type, 'claim token_type').to.eq('access')
    expect(claims.exp, 'claim exp (expiração no futuro)').to.be.greaterThan(agoraEmSegundos)
    expect(
      String(claims.username) === String(Cypress.env('username')),
      'claim username é o usuário autenticado'
    ).to.eq(true)

    cy.wrap(token, { log: false }).as('tokenSigna')
  })
})

Then('a resposta do login do SIGNA deve conter os campos {string}', (campos) => {
  cy.get('@loginSigna').then((res) => {
    listaDoTexto(campos).forEach((campo) => {
      expect(res.body, `login contém "${campo}"`).to.have.property(campo)
    })
  })
})

Then('a resposta do login do SIGNA não deve conter token', () => {
  cy.get('@loginSigna').then((res) => {
    expect(res.body, 'corpo da resposta do login').to.not.have.property('token')
  })
})

Then('a mensagem de erro do SIGNA deve ser {string}', (mensagem) => {
  cy.get('@response').then((res) => {
    expect(res.body, 'corpo de erro').to.have.property('detail', mensagem)
  })
})

When('eu consulto o perfil do usuário logado no SIGNA', () => {
  cy.get('@tokenSigna').then((token) => {
    cy.request({
      method: 'GET',
      url: `${baseUrl()}/usuario/me`,
      headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
      failOnStatusCode: false,
      timeout: SIGNA_API_CONFIG.TIMEOUT,
      log: false,
    }).then((res) => {
      Cypress.log({ name: 'GET', message: `/usuario/me → HTTP ${res.status}` })
      cy.wrap(res, { log: false }).as('response')
    })
  })
})

Then('o perfil retornado pelo SIGNA deve pertencer ao usuário autenticado', () => {
  cy.get('@loginSigna').then((login) => {
    cy.get('@response').then((res) => {
      ;['username', 'name', 'email', 'cpf'].forEach((campo) => {
        expect(res.body, `perfil contém "${campo}"`).to.have.property(campo)
      })
      expect(
        String(res.body.username) === String(Cypress.env('username')),
        'username do perfil é o usuário autenticado'
      ).to.eq(true)
      expect(res.body.name === login.body.name, 'nome do perfil igual ao devolvido no login').to.eq(true)
      expect(res.body.email === login.body.email, 'e-mail do perfil igual ao devolvido no login').to.eq(true)
    })
  })
})

// ============================================================================
// SEGURANÇA — rotas protegidas sem token / com token adulterado
// ============================================================================
// "Token adulterado" = o token real com a assinatura trocada: header e payload
// continuam válidos, então só a verificação de assinatura do backend barra.

When('eu acesso a rota {string} do SIGNA sem token', (rota) => {
  cy.signa_api_get(rota, { semToken: true }).then((res) => {
    cy.wrap(res).as('response')
  })
})

When('eu acesso a rota {string} do SIGNA com token adulterado', (rota) => {
  const token = Cypress.env('signaAuthToken')
  const [header, payload] = token.split('.')
  const tokenAdulterado = `${header}.${payload}.assinaturaAdulteradaPelaAutomacao`

  cy.signa_api_get(rota, { headers: { Authorization: `Bearer ${tokenAdulterado}` } }).then((res) => {
    cy.wrap(res).as('response')
  })
})

// ============================================================================
// CARGOS BASE — GET /gestao/cargos-base/ e /gestao/cargos-base/{id}/
// ============================================================================
// page_size=100 traz a massa quase inteira numa página (131 cargos em QA,
// 10/12/2026), o que deixa o sorteio e a checagem "cargo está no filtro"
// independentes de paginação.

const PAGE_SIZE_CARGOS = 100

When('eu listo os cargos base do SIGNA', () => {
  cy.signa_api_get(`/gestao/cargos-base/?page_size=${PAGE_SIZE_CARGOS}`).then((res) => {
    cy.wrap(res).as('response')
    cy.wrap(res).as('listagemCargosBase')
  })
})

Then('a listagem do SIGNA deve ser paginada com os campos {string}', (campos) => {
  cy.get('@response').then((res) => {
    listaDoTexto(campos).forEach((campo) => {
      expect(res.body, `listagem contém "${campo}"`).to.have.property(campo)
    })
    expect(res.body.count, 'count').to.be.a('number').and.greaterThan(0)
    expect(res.body.results, 'results').to.be.an('array').and.not.be.empty
    expect(res.body.count, 'count >= itens da página').to.be.at.least(res.body.results.length)
  })
})

// Descrições muito curtas (ex.: "1") casam com dezenas de cargos via
// "contém" — sorteia só entre as que têm 3+ caracteres.
When('eu filtro os cargos base pela descrição resumida de um cargo sorteado da listagem', () => {
  cy.get('@listagemCargosBase').then((res) => {
    const candidatos = res.body.results.filter(
      (cargo) => (cargo.descricao_resumida || '').trim().length >= 3
    )
    expect(candidatos, 'cargos com descrição resumida filtrável').to.not.be.empty

    const cargo = Cypress._.sample(candidatos)
    const termo = cargo.descricao_resumida.trim()
    cy.log(`Cargo sorteado: id ${cargo.id} — "${termo}"`)
    cy.wrap(cargo).as('cargoBaseSorteado')

    cy.signa_api_get(
      `/gestao/cargos-base/?descricao_resumida=${encodeURIComponent(termo)}&page_size=${PAGE_SIZE_CARGOS}`
    ).then((filtrado) => {
      cy.wrap(filtrado).as('response')
    })
  })
})

Then('todos os cargos base retornados devem conter a descrição resumida filtrada', () => {
  cy.get('@cargoBaseSorteado').then((cargo) => {
    cy.get('@response').then((res) => {
      const termo = cargo.descricao_resumida.trim().toLowerCase()
      expect(res.body.results, 'resultados do filtro').to.be.an('array').and.not.be.empty
      res.body.results.forEach((item) => {
        expect(item.descricao_resumida.toLowerCase(), `cargo ${item.id} contém "${termo}"`).to.include(termo)
      })
    })
  })
})

Then('o cargo base sorteado deve estar entre os resultados do filtro', () => {
  cy.get('@cargoBaseSorteado').then((cargo) => {
    cy.get('@response').then((res) => {
      const ids = res.body.results.map((item) => item.id)
      expect(ids, `filtro contém o cargo ${cargo.id}`).to.include(cargo.id)
    })
  })
})

When('eu consulto o detalhe do cargo base sorteado', () => {
  cy.get('@cargoBaseSorteado').then((cargo) => {
    cy.signa_api_get(`/gestao/cargos-base/${cargo.id}/`).then((res) => {
      cy.wrap(res).as('response')
    })
  })
})

Then('o detalhe do cargo base deve corresponder ao cargo sorteado da listagem', () => {
  cy.get('@cargoBaseSorteado').then((cargo) => {
    cy.get('@response').then((res) => {
      ;['id', 'codigo_cargo', 'descricao_resumida', 'grupamento', 'situacao_funcional', 'status'].forEach((campo) => {
        expect(res.body[campo], `detalhe.${campo} igual à listagem`).to.eq(cargo[campo])
      })
    })
  })
})

Then('o detalhe do cargo base deve trazer o módulo com os critérios {string}', (criterios) => {
  cy.get('@response').then((res) => {
    expect(res.body, 'detalhe contém "modulo"').to.have.property('modulo')
    expect(res.body.modulo, 'modulo').to.be.an('object')
    listaDoTexto(criterios).forEach((criterio) => {
      expect(res.body.modulo[criterio], `modulo.${criterio}`).to.be.an('array')
    })
  })
})

// ============================================================================
// TEXTOS DE PORTARIA — GET /gestao/modelos-portaria/variaveis/?tipo_cargo=
// ============================================================================
// As variáveis alimentam o editor de "Textos de portaria". Regra de negócio:
// cargo vago não tem titular, então TITULAR só existe para CARGO_DISPONIVEL.

When('eu consulto as variáveis de texto de portaria do tipo de cargo {string}', (tipoCargo) => {
  cy.signa_api_get(`/gestao/modelos-portaria/variaveis/?tipo_cargo=${encodeURIComponent(tipoCargo)}`).then((res) => {
    cy.wrap(res).as('response')
  })
})

const valoresDasVariaveis = (res) => res.body.map((variavel) => variavel.value)

Then('cada variável de texto de portaria deve ter {string} e {string} preenchidos', (campoA, campoB) => {
  cy.get('@response').then((res) => {
    expect(res.body, 'variáveis').to.be.an('array').and.not.be.empty
    res.body.forEach((variavel, indice) => {
      ;[campoA, campoB].forEach((campo) => {
        expect(variavel[campo], `variável[${indice}].${campo}`).to.be.a('string').and.not.be.empty
      })
    })
  })
})

Then('as variáveis de texto de portaria devem incluir {string}', (variaveis) => {
  cy.get('@response').then((res) => {
    const valores = valoresDasVariaveis(res)
    listaDoTexto(variaveis).forEach((variavel) => {
      expect(valores, `variáveis incluem "${variavel}"`).to.include(variavel)
    })
  })
})

Then('a variável {string} deve constar nas variáveis de texto de portaria', (variavel) => {
  cy.get('@response').then((res) => {
    expect(valoresDasVariaveis(res), `variáveis incluem "${variavel}"`).to.include(variavel)
  })
})

Then('a variável {string} não deve constar nas variáveis de texto de portaria', (variavel) => {
  cy.get('@response').then((res) => {
    expect(valoresDasVariaveis(res), `variáveis NÃO incluem "${variavel}"`).to.not.include(variavel)
  })
})
