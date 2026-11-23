# TODO — Cadastrar/Editar cargo base como no Figma (stepper 3 passos)

Criado em: 2026-11-19 16:32

Figma: https://www.figma.com/design/50Pe45OFBuUeZm8oFXFmAN/Cadastro-de-cargo-base--SIGNA-?node-id=14-2038
Escopo escolhido: stepper com 3 passos; passo 3 "Módulo do cargo" apenas visual (sem envio à API).

- [~] Criar `StepperCargoBase` (antd Steps): Informações do cargo / Utilização do cargo / Módulo do cargo, dentro de um card branco (pendente de validação manual)
- [~] Criar selo "Cargo: código - nome" exibido no cabeçalho de cada card quando houver cargo selecionado (`CabecalhoPassoCargoBase`) (pendente de validação manual)
- [~] Passo 1 (`FormCargosBasePrincipal`): layout em grid de 2 colunas, tooltip "Aparece em listagens e resumos." na Descrição resumida, placeholders do Figma (pendente de validação manual)
- [~] Passo 2 (`FormCargosBaseSecundario`): layout em 2 colunas com divisória vertical (pendente de validação manual)
- [~] Passo 3 (novo `FormCargosBaseModulo`): faixas De/Até/Valor + Tipo de UE — estado local, sem API (pendente de validação manual)
- [~] Página `criar-editar-cargo-base/page.tsx`: controle de passo, Cancelar / Anterior / Próximo / Cadastrar cargo (Salvar na edição), validação por passo, Enter não envia antes do último passo, volta ao passo com erro se o envio falhar (pendente de validação manual)
- [~] Atualizar testes unitários afetados e criar testes novos (pendente de validação manual)
- [~] Rodar testes, lint e typecheck e reportar resultado completo (pendente de validação manual)
- [~] Abrir a tela no navegador (Chrome headless + API falsa local) e percorrer os 3 passos (pendente de validação manual)
- [~] Ajuste após ver no navegador: títulos do stepper abaixo dos círculos (`titlePlacement="vertical"`) (pendente de validação manual)
- [~] Ajuste após ver no navegador: selo "Cargo: ..." sem quebrar linha no passo 3 (pendente de validação manual)

## Criar e editar na mesma tela (`criar-editar-cargo-base/page.tsx`)

Criado em: 2026-11-23 12:12

- [~] Edição: o combobox "Código do cargo no EOL" mostra "Selecione" porque o cargo editado é filtrado das opções (já cadastrado). Incluir o cargo atual como opção na edição (pendente de validação manual)
- [~] Edição: normalizar valores `null` vindos da API (provimento, descricao_eol, descricao_resumida etc.) no `form.reset` para não travar a validação do zod (pendente de validação manual)
- [~] Edição: avisar o usuário quando não conseguir carregar o cargo pelo id (pendente de validação manual)
- [~] Atualizar/criar testes unitários do hook para o modo edição (página e passo 1 não precisaram mudar) (pendente de validação manual)
- [~] Rodar testes, lint e typecheck e reportar o resultado completo (pendente de validação manual)
- [~] Abrir no Chrome (login do usuário) e percorrer a edição do cargo id=17 até o passo 3, sem salvar (pendente de validação manual)
