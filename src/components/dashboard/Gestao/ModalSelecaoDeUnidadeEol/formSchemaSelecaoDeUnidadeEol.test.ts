import { describe, expect, it } from "vitest";
import formSchemaSelecaoDeUnidadeEol from "./formSchemaSelecaoDeUnidadeEol";

describe("formSchemaSelecaoDeUnidadeEol", () => {
  it("aceita DRE e UE preenchidas", () => {
    expect(formSchemaSelecaoDeUnidadeEol.safeParse({ codigo_dre: "1", codigo_ue: "2" }).success).toBe(true);
  });

  it("exige DRE e UE", () => {
    const resultado = formSchemaSelecaoDeUnidadeEol.safeParse({ codigo_dre: "", codigo_ue: "" });

    expect(resultado.error?.issues.map((issue) => issue.message)).toEqual([
      "Selecione uma DRE",
      "Selecione uma unidade",
    ]);
  });
});
