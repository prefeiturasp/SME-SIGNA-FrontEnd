import { z } from "zod";

export const formSchemaSelecaoDeUnidadeEol = z.object({
  codigo_dre: z.string().min(1, "Selecione uma DRE"),
  codigo_ue: z.string().min(1, "Selecione uma unidade"),
});

export type formSchemaSelecaoDeUnidadeEolData = z.infer<typeof formSchemaSelecaoDeUnidadeEol>;

export default formSchemaSelecaoDeUnidadeEol;
