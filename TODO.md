# TODO — Integração do passo 3 (módulo) em /api/gestao/cargos-base

Criado em: 2026-11-27 13:30

- [~] Adicionar `modulo` ao schema zod do formulário (faixas por critério + tipos de UE, linhas completas, ao menos uma linha) (pendente de validação manual)
- [~] Criar hook `useBuscarTiposUnidadeEducacional` (GET /gestao/tipos-unidade-educacional/) (pendente de validação manual)
- [~] Ligar `FormCargosBaseModulo` ao react-hook-form (useFieldArray) e às opções de tipos de UE da API (pendente de validação manual)
- [~] Converter `modulo` do formulário para o payload (números, descartar linhas vazias) no POST e no PATCH (pendente de validação manual)
- [~] Carregar o `modulo` do GET /gestao/cargos-base/{id}/ no formulário de edição (pendente de validação manual)
- [~] Repassar `errosModulo` do 400 para `form.setError` (o envio já acontece no passo 3; erros de validação do módulo apontam para o passo 3) (pendente de validação manual)
- [~] Mostrar erros do módulo na tela (por campo e erro geral) (pendente de validação manual)
- [~] Atualizar os testes afetados e rodar lint/tsc/testes (pendente de validação manual)
