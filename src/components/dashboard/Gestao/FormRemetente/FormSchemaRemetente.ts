import { z } from "zod";

const OBRIGATORIO = "Campo obrigatório.";
const MAX_255 = { message: "Máximo de 255 caracteres." };

const inicioDoDia = (data: Date) =>
  new Date(data.getFullYear(), data.getMonth(), data.getDate());

/**
 * Período de vigência opcional. Vazio, as alterações valem por tempo
 * indeterminado. Mesmas regras do `RemetenteWriteSerializer` do backend.
 */
const periodoVigencia = z
  .object({
    from: z.date().optional(),
    to: z.date().optional(),
  })
  .nullable()
  .superRefine((periodo, ctx) => {
    if (!periodo?.from && !periodo?.to) return;

    if (!periodo.from || !periodo.to) {
      ctx.addIssue({
        code: "custom",
        message: "Informe a data inicial e a data final do período de vigência.",
      });
      return;
    }

    if (inicioDoDia(periodo.to) < inicioDoDia(new Date())) {
      ctx.addIssue({
        code: "custom",
        message: "A data final não pode estar no passado.",
      });
    }
  });

/**
 * Mesmas regras do `RemetenteWriteSerializer` do backend. O motivo do
 * período só é aceito junto com o período de vigência.
 */
export const FormSchemaRemetente = z
  .object({
    periodo: periodoVigencia,
    /** Id do motivo (lista de impedimentos), em texto; nulo sem motivo. */
    motivo: z.string().nullable(),
    nome_assinante: z.string().trim().min(1, { message: OBRIGATORIO }).max(255, MAX_255),
    cargo: z.string().trim().min(1, { message: OBRIGATORIO }).max(255, MAX_255),
    orgao: z.string().trim().max(255, MAX_255),
    descricao_introducao: z.string().trim().max(255, MAX_255),
    setor_responsavel: z.string().trim().max(255, MAX_255),
    cabecalho_laudas: z.string().trim(),
    cabecalho_laudas_2: z.string().trim(),
    cabecalho_folhas_info: z.string().trim(),
    cabecalho_oficios: z.string().trim(),
    rodape_oficios: z.string().trim(),
  })
  .superRefine((dados, ctx) => {
    if (dados.motivo && !dados.periodo?.from && !dados.periodo?.to) {
      ctx.addIssue({
        code: "custom",
        path: ["motivo"],
        message: "Informe o período de vigência do motivo.",
      });
    }
  });

export type FormSchemaRemetenteData = z.infer<typeof FormSchemaRemetente>;

export default FormSchemaRemetente;
