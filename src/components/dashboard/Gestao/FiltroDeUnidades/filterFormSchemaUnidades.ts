import { z } from "zod";

export const filterFormSchemaUnidades = z.object({
  nome: z.string().optional(),
  codigo_hierarquico: z.string().optional(),
  codigo_ue: z.string().optional(),
  dre: z.array(z.string()).optional(),
  tipo_ue: z.array(z.string()).optional(),
});

export type filterFormSchemaUnidadesData = z.infer<typeof filterFormSchemaUnidades>;

export default filterFormSchemaUnidades;
