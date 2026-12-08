import { z } from "zod";

export const VALOR_MAXIMO_MODULO = 32767;

const CAMPO_OBRIGATORIO = "Campo obrigatório.";
const MSG_VALOR_MAXIMO_MODULO = `O valor deve ser no máximo ${VALOR_MAXIMO_MODULO}.`;
const MSG_ATE_MENOR_QUE_DE = 'O valor "Até" deve ser maior ou igual ao valor "De".';
export const MSG_MODULO_OBRIGATORIO =
  "Informe ao menos uma faixa ou uma configuração por tipo de UE no módulo do cargo.";

export const CHAVES_FAIXA_MODULO = [
  "turmas",
  "turnos_diurnos",
  "turnos_vespertinos",
  "turnos_noturnos",
  "dre",
] as const;

const faixaModuloFormSchema = z.object({
  valor_inicial: z.string(),
  valor_final: z.string(),
  valor_modulo: z.string(),
});

const tipoUeModuloFormSchema = z.object({
  tipos_ue: z.array(z.string()),
  valor_modulo: z.string(),
});

export type FaixaModuloForm = z.infer<typeof faixaModuloFormSchema>;
export type TipoUeModuloForm = z.infer<typeof tipoUeModuloFormSchema>;

export const faixaModuloVazia = (faixa: FaixaModuloForm) =>
  !faixa.valor_inicial && !faixa.valor_final && !faixa.valor_modulo;

export const tipoUeModuloVazio = (configuracao: TipoUeModuloForm) =>
  configuracao.tipos_ue.length === 0 && !configuracao.valor_modulo;

const validarValorModulo = (
  valor: string,
  caminho: (string | number)[],
  ctx: z.RefinementCtx,
) => {
  if (!valor) {
    ctx.addIssue({ code: "custom", message: CAMPO_OBRIGATORIO, path: caminho });
    return;
  }
  if (Number(valor) > VALOR_MAXIMO_MODULO) {
    ctx.addIssue({ code: "custom", message: MSG_VALOR_MAXIMO_MODULO, path: caminho });
  }
};

export const moduloFormSchema = z
  .object({
    turmas: z.array(faixaModuloFormSchema),
    turnos_diurnos: z.array(faixaModuloFormSchema),
    turnos_vespertinos: z.array(faixaModuloFormSchema),
    turnos_noturnos: z.array(faixaModuloFormSchema),
    dre: z.array(faixaModuloFormSchema),
    tipos_unidade_educacional: z.array(tipoUeModuloFormSchema),
  })
  .superRefine((modulo, ctx) => {
    let possuiLinhaPreenchida = false;

    for (const chave of CHAVES_FAIXA_MODULO) {
      modulo[chave].forEach((faixa, indice) => {
        if (faixaModuloVazia(faixa)) return;
        possuiLinhaPreenchida = true;
        validarValorModulo(faixa.valor_inicial, [chave, indice, "valor_inicial"], ctx);
        validarValorModulo(faixa.valor_final, [chave, indice, "valor_final"], ctx);
        validarValorModulo(faixa.valor_modulo, [chave, indice, "valor_modulo"], ctx);
        if (
          faixa.valor_inicial &&
          faixa.valor_final &&
          Number(faixa.valor_final) < Number(faixa.valor_inicial)
        ) {
          ctx.addIssue({
            code: "custom",
            message: MSG_ATE_MENOR_QUE_DE,
            path: [chave, indice, "valor_final"],
          });
        }
      });
    }

    modulo.tipos_unidade_educacional.forEach((configuracao, indice) => {
      if (tipoUeModuloVazio(configuracao)) return;
      possuiLinhaPreenchida = true;
      if (configuracao.tipos_ue.length === 0) {
        ctx.addIssue({
          code: "custom",
          message: "Selecione ao menos um tipo de UE.",
          path: ["tipos_unidade_educacional", indice, "tipos_ue"],
        });
      }
      validarValorModulo(
        configuracao.valor_modulo,
        ["tipos_unidade_educacional", indice, "valor_modulo"],
        ctx,
      );
    });

    if (!possuiLinhaPreenchida) {
      ctx.addIssue({ code: "custom", message: MSG_MODULO_OBRIGATORIO, path: ["root"] });
    }
  });

export type ModuloForm = z.infer<typeof moduloFormSchema>;

const camposCargosBase = z
  .object({
    codigo_cargo: z.string().min(1, { message: "Campo obrigatório." }),
    grupamento: z.string().min(1, { message: "Campo obrigatório." }),
    descricao_resumida: z.string().trim().min(1, { message: "Campo obrigatório." }),
    descricao_completa: z
      .string()
      .trim()
      .min(1, { message: "Campo obrigatório." })
      .max(255, { message: "A descrição completa deve ter no máximo 255 caracteres." }),
    provimento: z.string().optional(),
    situacao_funcional: z.string().min(1, { message: "Campo obrigatório." }),
    status: z.string().min(1, { message: "Campo obrigatório." }),
    utilizado_para_funcoes: z.boolean().default(false).nonoptional({ message: "Campo obrigatório." }),
    utilizado_para_designacoes: z.boolean().default(false).nonoptional({ message: "Campo obrigatório." }),
    utilizado_para_ste: z.boolean().default(false).nonoptional({ message: "Campo obrigatório." }),
    utilizado_para_permutas: z.boolean().default(false).nonoptional({ message: "Campo obrigatório." }),
    cargo_base_ficticio: z.boolean().default(false).nonoptional({ message: "Campo obrigatório." }),
    testar_laudo: z.boolean().default(false).nonoptional({ message: "Campo obrigatório." }),
    pesquisar_licencas_no_sigpec: z.boolean().default(false).nonoptional({ message: "Campo obrigatório." }) ,
    quantidade_maxima_de_dias_de_licenca: z.string().optional(),
    permite_substituicao: z.boolean().default(false).nonoptional({ message: "Campo obrigatório." }),    
    possui_periodo_fechado: z.boolean().default(false).nonoptional({ message: "Campo obrigatório." }),
    data_fim_periodo: z.date().optional().nullable(),
    modulo: moduloFormSchema,
  });

const validarRegrasCargosBase = (data: z.infer<typeof camposCargosBase>, ctx: z.RefinementCtx) => {
    const quantidadeMaximaDeDiasDeLicenca = data.quantidade_maxima_de_dias_de_licenca==="" ? 0 : Number.parseInt(data.quantidade_maxima_de_dias_de_licenca ?? "0");
    const pesquisarLicencasNoSigpec = data.pesquisar_licencas_no_sigpec;
    
    if (pesquisarLicencasNoSigpec && quantidadeMaximaDeDiasDeLicenca <= 0) {    
      ctx.addIssue({
        code: "custom",
        message: "A quantidade máxima de dias de licença deve ser maior que 0.",
        path: ["quantidade_maxima_de_dias_de_licenca"],
      });
    }

    if (data.possui_periodo_fechado && !data.data_fim_periodo) {
      ctx.addIssue({
        code: "custom",
        message: "A data final do período é obrigatória.",
        path: ["data_fim_periodo"],
      });
    }
};

export const createFormSchemaCargosBase = camposCargosBase
  .extend({
    descricao_eol: z
      .string()
      .trim()
      .min(1, { message: "Campo obrigatório." })
      .max(255, { message: "A descrição do EOL deve ter no máximo 255 caracteres." }),
  })
  .superRefine(validarRegrasCargosBase);

// A API ignora descricao_eol na edição, então ela não pode bloquear o salvamento.
export const editFormSchemaCargosBase = camposCargosBase
  .extend({
    descricao_eol: z.string().optional(),
  })
  .superRefine(validarRegrasCargosBase);

export type createFormSchemaCargosBaseData = z.infer<typeof createFormSchemaCargosBase>;

export default createFormSchemaCargosBase;
