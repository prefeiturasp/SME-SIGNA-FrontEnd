import { z } from "zod";

const OBRIGATORIO = "Campo obrigatório.";
// O filtro da listagem envia vários valores de DRE e tipo de UE separados por vírgula.
const SEM_VIRGULA = { message: "Não use vírgula neste campo." };

/** Mesmas regras do `UnidadeWriteSerializer` do backend. */
export const FormSchemaUnidade = z.object({
  nome: z.string().trim().min(1, { message: OBRIGATORIO }).max(255, { message: "Máximo de 255 caracteres." }),
  codigo_hierarquico: z
    .string()
    .trim()
    .min(1, { message: OBRIGATORIO })
    .regex(/^\d{15}$/, { message: "O código hierárquico (EH) deve ter 15 dígitos." }),
  dre: z
    .string()
    .trim()
    .min(1, { message: OBRIGATORIO })
    .max(255, { message: "Máximo de 255 caracteres." })
    .regex(/^[^,]*$/, SEM_VIRGULA),
  tipo_ue: z
    .string()
    .trim()
    .min(1, { message: OBRIGATORIO })
    .max(20, { message: "Máximo de 20 caracteres." })
    .regex(/^[^,]*$/, SEM_VIRGULA),
  codigo_ue: z
    .string()
    .trim()
    .max(20, { message: "Máximo de 20 caracteres." })
    .regex(/^(\d+[xX]?)?$/, {
      message: "O código da UE deve ter apenas dígitos, opcionalmente com X no fim.",
    }),
  distrito: z.string().trim().max(100, { message: "Máximo de 100 caracteres." }),
  artigo: z.enum(["a", "o"], { message: OBRIGATORIO }),
  observacoes: z.string(),
  codigo_hierarquico_ate_2018: z.string().trim().max(50, { message: "Máximo de 50 caracteres." }),
});

export type FormSchemaUnidadeData = z.infer<typeof FormSchemaUnidade>;

export default FormSchemaUnidade;
