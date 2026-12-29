# language: pt

@gestão_base @cadastro_cargo @testIsolation(false)
Funcionalidade: Cadastro de cargo base

  Como um usuário do sistema SIGNA
  Eu quero cadastrar um novo cargo base
  Para que ele fique disponível na lista de cargos base

  Contexto:
    Dado que o usuário está logado no sistema
    E está na tela "Gestão de cargos base"

  # CENÁRIO 1 — Cadastrar novo cargo base (fluxo completo) [BLOQUEADO]
  # @skip: o combobox "Código do cargo no EOL" só oferece códigos que já têm
  # cargo base em QA (16/11/2026) — mesma causa dos Cenários 4/5/6/7.
  # Reativar quando houver código EOL livre no combobox.
  @cadastro_fluxo_completo @critico @smoke @skip
  Cenário: Cadastrar novo cargo base selecionando múltiplas opções de utilização
    Quando clica no botão "Cadastrar novo cargo"
    Então o sistema direciona para a tela de cadastro de cargo base

    Quando seleciona um código de cargo aleatório no EOL
    E seleciona a opção "Docentes" no campo "Grupamento"
    E preenche o campo "Descrição Resumida" do cargo base com "Cargo criado por automação de testes"
    E seleciona a opção "Efetivo" no campo "Situação Funcional"
    E seleciona a opção "Ativo" no campo "Status"

    E ativa a opção "Utilizado para funções?" de utilização do cargo
    E ativa a opção "Utilizado para designações?" de utilização do cargo
    E ativa a opção "Utilizado para permutas?" de utilização do cargo

    Quando clica no botão "Cadastrar cargo" do cadastro de cargo base
    Então a notificação de sucesso do cadastro de cargo base deve exibir "Tudo certo por aqui!"
    E a notificação de sucesso do cadastro de cargo base deve exibir "O cargo base foi criado."
    E o sistema retorna para a listagem de cargos base

  # CENÁRIO 2 — Localizar na listagem o cargo base recém-cadastrado [ATIVO]
  # Depende do Cenário 1 ter rodado antes, na mesma sessão (@testIsolation(false)).
  @cadastro_fluxo_completo @critico
  Cenário: Localizar na listagem o cargo base cadastrado no cenário anterior
    Quando preenche o filtro "Descrição Resumida" com "Cargo criado por automação de testes"
    E clica no botão "Pesquisar"
    Então a tabela exibe apenas cargos base com "Cargo criado por automação de testes"

  # CENÁRIO 3 — Modal de seleção, título, campos, textos e botões do passo 1 [ATIVO]
  @validacao_estrutura @smoke
  Cenário: Validar título, campos, textos e botões do cadastro de cargo base
    Quando clica no botão "Cadastrar novo cargo"
    Então o sistema exibe o modal de seleção de cargo
    Quando seleciona um cargo aleatório no modal de seleção de cargo
    E confirma a seleção do cargo clicando em "Continuar"
    Então o sistema direciona para a tela de cadastro de cargo base
    E o cadastro de cargo base está na etapa "Informações do cargo"

    E valida a existencia do Texto "Configuração do cargo base"
    E valida a existencia do Texto "Utilização do cargo"
    E valida a existencia do Texto "Módulo do cargo"

    E valida a existencia do Texto "Dados de identificação e classificação funcional."
    E valida a existencia do Texto "Código do cargo no EOL"
    E valida a existencia do Texto "Descrição Completa"
    E valida a existencia do Texto "Descrição EOL"
    E valida a existencia do Texto "Grupamento"
    E valida a existencia do Texto "Descrição resumida"
    E valida a existencia do Texto "Situação funcional"
    E valida a existencia do Texto "Status"
    E valida a existencia do Texto "Provimento"

    E valida a existencia do botão de navegação "Cancelar"
    E valida a existencia do botão de navegação "Anterior"
    E valida a existencia do botão de navegação "Próximo"

    Quando clica no botão "Cancelar" do cadastro de cargo base
    Então o sistema retorna para a listagem de cargos base

  # CENÁRIO 4 — Cadastrar cargo base com todas as opções de utilização [BLOQUEADO]
  # @skip: mesma causa do Cenário 1 — códigos EOL esgotados em QA.
  @cadastro_fluxo_completo @critico @skip
  Cenário: Cadastrar novo cargo base selecionando todas as opções de utilização
    Quando clica no botão "Cadastrar novo cargo"
    Então o sistema direciona para a tela de cadastro de cargo base

    Quando seleciona um código de cargo aleatório no EOL
    E seleciona a opção "Docentes" no campo "Grupamento"
    E preenche o campo "Descrição Resumida" do cargo base com "Cargo com todas as opcoes criado por automacao"
    E seleciona a opção "Efetivo" no campo "Situação Funcional"
    E seleciona a opção "Ativo" no campo "Status"

    E ativa a opção "Utilizado para funções?" de utilização do cargo
    E ativa a opção "Utilizado para designações?" de utilização do cargo
    E ativa a opção "Utilizado para STE?" de utilização do cargo
    E ativa a opção "Utilizado para permutas?" de utilização do cargo
    E ativa a opção "Cargo Base fictício?" de utilização do cargo

    Quando clica no botão "Cadastrar cargo" do cadastro de cargo base
    Então a notificação de sucesso do cadastro de cargo base deve exibir "Tudo certo por aqui!"
    E a notificação de sucesso do cadastro de cargo base deve exibir "O cargo base foi criado."
    E o sistema retorna para a listagem de cargos base

    Quando preenche o filtro "Descrição Resumida" com "Cargo com todas as opcoes criado por automacao"
    E clica no botão "Pesquisar"
    Então a tabela exibe apenas cargos base com "Cargo com todas as opcoes criado por automacao"

  # CENÁRIO 5 — Cadastrar cargo base em situação "Cargo em comissão"  [BLOQUEADO]
  # @skip: mesma causa do Cenário 1 — códigos EOL esgotados em QA.
  @cadastro_fluxo_completo @critico @skip
  Cenário: Cadastrar novo cargo base com situação funcional "Cargo em comissão"
    Quando clica no botão "Cadastrar novo cargo"
    Então o sistema direciona para a tela de cadastro de cargo base

    Quando seleciona um código de cargo aleatório no EOL
    E seleciona a opção "Docentes" no campo "Grupamento"
    E preenche o campo "Descrição Resumida" do cargo base com "QA auto comissao ste"
    E seleciona a opção "Cargo em comissão" no campo "Situação Funcional"
    E seleciona a opção "Ativo" no campo "Status"

    E ativa a opção "Utilizado para funções?" de utilização do cargo
    E ativa a opção "Utilizado para STE?" de utilização do cargo

    Quando clica no botão "Cadastrar cargo" do cadastro de cargo base
    Então a notificação de sucesso do cadastro de cargo base deve exibir "Tudo certo por aqui!"
    E a notificação de sucesso do cadastro de cargo base deve exibir "O cargo base foi criado."
    E o sistema retorna para a listagem de cargos base

    Quando preenche o filtro "Descrição Resumida" com "QA auto comissao ste"
    E clica no botão "Pesquisar"
    Então a tabela exibe apenas cargos base com "QA auto comissao ste"

  # CENÁRIO 6 — Cadastrar cargo base com "Testar laudo?" habilitado  [BLOQUEADO]
  # @skip: mesma causa do Cenário 1 — códigos EOL esgotados em QA.
  @cadastro_fluxo_completo @critico @skip
  Cenário: Cadastrar novo cargo base com a opção "Testar laudo?" habilitada
    Quando clica no botão "Cadastrar novo cargo"
    Então o sistema direciona para a tela de cadastro de cargo base

    Quando seleciona um código de cargo aleatório no EOL
    E seleciona a opção "Docentes" no campo "Grupamento"
    E preenche o campo "Descrição Resumida" do cargo base com "QA auto testar laudo"
    E seleciona a opção "Efetivo" no campo "Situação Funcional"
    E seleciona a opção "Ativo" no campo "Status"

    E ativa a opção "Utilizado para funções?" de utilização do cargo
    E ativa a opção "Testar laudo?" de utilização do cargo

    Quando clica no botão "Cadastrar cargo" do cadastro de cargo base
    Então a notificação de sucesso do cadastro de cargo base deve exibir "Tudo certo por aqui!"
    E a notificação de sucesso do cadastro de cargo base deve exibir "O cargo base foi criado."
    E o sistema retorna para a listagem de cargos base

    Quando preenche o filtro "Descrição Resumida" com "QA auto testar laudo"
    E clica no botão "Pesquisar"
    Então a tabela exibe apenas cargos base com "QA auto testar laudo"

  # CENÁRIO 7 — Cadastrar cargo base com "Pesquisar Licenças no SIGPEC" [BLOQUEADO]
  # @skip: mesma causa do Cenário 1 — códigos EOL esgotados em QA.
  @cadastro_fluxo_completo @critico @skip
  Cenário: Cadastrar novo cargo base com a opção "Pesquisar Licenças no SIGPEC" habilitada
    Quando clica no botão "Cadastrar novo cargo"
    Então o sistema direciona para a tela de cadastro de cargo base

    Quando seleciona um código de cargo aleatório no EOL
    E seleciona a opção "Docentes" no campo "Grupamento"
    E preenche o campo "Descrição Resumida" do cargo base com "QA auto licenca sigpec"
    E seleciona a opção "Efetivo" no campo "Situação Funcional"
    E seleciona a opção "Ativo" no campo "Status"

    E ativa a opção "Utilizado para funções?" de utilização do cargo
    E ativa a opção "Pesquisar Licenças no SIGPEC" de utilização do cargo
    E preenche o campo "Quantidade máxima de dias de licença" do cargo base com "15"

    Quando clica no botão "Cadastrar cargo" do cadastro de cargo base
    Então a notificação de sucesso do cadastro de cargo base deve exibir "Tudo certo por aqui!"
    E a notificação de sucesso do cadastro de cargo base deve exibir "O cargo base foi criado."
    E o sistema retorna para a listagem de cargos base

    Quando preenche o filtro "Descrição Resumida" com "QA auto licenca sigpec"
    E clica no botão "Pesquisar"
    Então a tabela exibe apenas cargos base com "QA auto licenca sigpec"

  # CENÁRIO 8 — Avançar o passo 1 sem preencher os obrigatórios  [ATIVO]
  @excecao @campos_obrigatorios
  Cenário: Tentar avançar o cadastro de cargo base sem preencher os campos obrigatórios
    Quando clica no botão "Cadastrar novo cargo"
    E seleciona um cargo aleatório no modal de seleção de cargo
    E confirma a seleção do cargo clicando em "Continuar"
    Então o sistema direciona para a tela de cadastro de cargo base

    Quando clica no botão "Próximo" do cadastro de cargo base
    Então cada campo obrigatorio do cargo base exibe a mensagem de campo obrigatorio
    E o cadastro de cargo base está na etapa "Informações do cargo"

  # CENÁRIO 9 — Cancelar descarta os dados preenchidos [ATIVO]
  @excecao @cancelar_cadastro
  Cenário: Cancelar o cadastro sem salvar descarta os dados preenchidos
    Quando clica no botão "Cadastrar novo cargo"
    E seleciona um cargo aleatório no modal de seleção de cargo
    E confirma a seleção do cargo clicando em "Continuar"
    Então o sistema direciona para a tela de cadastro de cargo base

    Quando seleciona a opção "Docentes" no campo "Grupamento"
    E preenche o campo "Descrição resumida" do cargo base com "Cargo que nao deve ser salvo"
    E seleciona a opção "Efetivo" no campo "Situação funcional"
    E seleciona a opção "Ativo" no campo "Status"
    E clica no botão "Próximo" do cadastro de cargo base
    Então o cadastro de cargo base está na etapa "Utilização do cargo"
    Quando ativa a opção "Utilizado para funções?" de utilização do cargo

    Quando clica no botão "Cancelar" do cadastro de cargo base
    Então o sistema retorna para a listagem de cargos base
    E valida a existencia do Texto "Lista de cargos base"
