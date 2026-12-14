# language: pt
@api @signa
Funcionalidade: API SIGNA - Autenticação, segurança e cadastros de gestão
  Como um sistema de automação de testes
  Quero validar os contratos do backend SIGNA que sustentam o login e as telas de gestão
  Para detectar quebras de autenticação e de contrato antes que cheguem à interface

  # ============================================================================
  # BASE URL: https://qa-signa.sme.prefeitura.sp.gov.br/api
  # AUTH: JWT via POST /usuario/login (Authorization: Bearer <token>)
  #
  # Endpoints cobertos:
  #   POST /usuario/login
  #   GET  /usuario/me
  #   GET  /gestao/cargos-base/  e  /gestao/cargos-base/{id}/
  #   GET  /gestao/modelos-portaria/  e  /gestao/modelos-portaria/variaveis/
  #   GET  /gestao/remetentes/
  #
  # Somente leitura: nenhum cenário grava dados em QA.
  # ============================================================================

  # CENÁRIO 1 — Login e perfil do usuário autenticado
  @smoke @critico @autenticacao
  Cenário: Autenticar no SIGNA e consultar o perfil do usuário logado
    Quando eu faço login na API do SIGNA com as credenciais de teste
    Então o login do SIGNA deve retornar um token JWT de acesso válido
    E a resposta do login do SIGNA deve conter os campos "token, name, email, cpf"
    Quando eu consulto o perfil do usuário logado no SIGNA
    Então o status code da resposta do SIGNA deve ser 200
    E o perfil retornado pelo SIGNA deve pertencer ao usuário autenticado

  # CENÁRIO 2 — Login com credenciais inválidas
  @negativo @seguranca @autenticacao
  Cenário: Login no SIGNA com usuário inexistente não emite token
    Quando eu faço login na API do SIGNA com o usuário "usuario_inexistente_automacao" e a senha "SenhaInvalida@123"
    Então o status code da resposta do SIGNA deve ser 400
    E a resposta do login do SIGNA não deve conter token
    E a mensagem de erro do SIGNA deve ser "Credenciais inválidas"

  # CENÁRIO 3 — Rotas protegidas exigem JWT válido
  @negativo @seguranca
  Esquema do Cenário: Rota protegida "<rota>" do SIGNA recusa requisição <credencial>
    Dado que estou autenticado na API do SIGNA
    Quando eu acesso a rota "<rota>" do SIGNA <credencial>
    Então o status code da resposta do SIGNA deve ser 401

    Exemplos:
      | rota                      | credencial           |
      | /usuario/me               | com token adulterado |
      | /gestao/cargos-base/      | sem token            |
      | /gestao/cargos-base/      | com token adulterado |
      | /gestao/modelos-portaria/ | sem token            |
      | /gestao/modelos-portaria/ | com token adulterado |
      | /gestao/remetentes/       | sem token            |
      | /gestao/remetentes/       | com token adulterado |

  # CENÁRIO 4 — Filtro e detalhe de cargos base
  @gestao @cargos_base
  Cenário: Filtrar cargos base pela descrição resumida e consultar o detalhe do cargo encontrado
    Dado que estou autenticado na API do SIGNA
    Quando eu listo os cargos base do SIGNA
    Então o status code da resposta do SIGNA deve ser 200
    E a listagem do SIGNA deve ser paginada com os campos "count, next, previous, results"
    Quando eu filtro os cargos base pela descrição resumida de um cargo sorteado da listagem
    Então o status code da resposta do SIGNA deve ser 200
    E todos os cargos base retornados devem conter a descrição resumida filtrada
    E o cargo base sorteado deve estar entre os resultados do filtro
    Quando eu consulto o detalhe do cargo base sorteado
    Então o status code da resposta do SIGNA deve ser 200
    E o detalhe do cargo base deve corresponder ao cargo sorteado da listagem
    E o detalhe do cargo base deve trazer o módulo com os critérios "turmas, turnos_diurnos, turnos_vespertinos, turnos_noturnos, dre, tipos_unidade_educacional"

  # CENÁRIO 5 — Variáveis disponíveis para os textos de portaria
  @gestao @textos_portaria
  Esquema do Cenário: Variáveis de texto de portaria para o tipo de cargo "<tipo_cargo>"
    Dado que estou autenticado na API do SIGNA
    Quando eu consulto as variáveis de texto de portaria do tipo de cargo "<tipo_cargo>"
    Então o status code da resposta do SIGNA deve ser 200
    E cada variável de texto de portaria deve ter "value" e "display_name" preenchidos
    E as variáveis de texto de portaria devem incluir "PORTARIA, NUMERO_SEI, NOME_SERVIDOR, NUMERO_RF, DRE, REMETENTE"
    E a variável "TITULAR" <presenca> nas variáveis de texto de portaria

    Exemplos:
      | tipo_cargo       | presenca         |
      | CARGO_DISPONIVEL | deve constar     |
      | CARGO_VAGO       | não deve constar |
