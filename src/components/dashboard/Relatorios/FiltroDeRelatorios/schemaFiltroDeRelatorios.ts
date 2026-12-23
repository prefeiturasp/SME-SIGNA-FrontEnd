import { z } from "zod";

const apenasNumeros = (campo: string) =>
  z.string().regex(/^\d*$/, `O ${campo} deve conter apenas números`);

export const schemaFiltroDeRelatorios = z.object({
  tipo: z.enum(["DESIGNACAO", "CESSACAO"]),
  cessacao_por_remocao: z.array(z.string()),
  codigos_dre: z.array(z.string()),
  numero_sei: z.string(),
  tipos_unidade: z.array(z.string()),
  codigos_ue: z.array(z.string()),
  nome_substituto: z.string(),
  rf_substituto: apenasNumeros("RF do substituto"),
  nome_titular: z.string(),
  rf_titular: apenasNumeros("RF do titular"),
  cargos: z.array(z.string()),
  status_publicacao: z.array(z.string()),
  numero_portaria: apenasNumeros("número da portaria"),
  anos_portaria: z.array(z.string()),
  periodo: z
    .object({
      from: z.date().optional(),
      to: z.date().optional(),
    })
    .nullable()
    .optional(),
  tipos_impedimento: z.array(z.string()),
  titulos: z.array(z.string()),
});

export type SchemaFiltroDeRelatoriosData = z.infer<typeof schemaFiltroDeRelatorios>;

export default schemaFiltroDeRelatorios;
