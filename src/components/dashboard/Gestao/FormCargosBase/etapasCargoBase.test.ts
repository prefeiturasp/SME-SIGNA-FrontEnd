import { describe, expect, it } from "vitest";
import { ETAPAS_CARGO_BASE } from "./etapasCargoBase";

describe("ETAPAS_CARGO_BASE", () => {
  it("define título, descrição e as três etapas na ordem do cadastro", () => {
    expect(ETAPAS_CARGO_BASE.titulo).toBe("Configuração do cargo base");
    expect(ETAPAS_CARGO_BASE.descricao).toBe(
      "Preencha as informações de cada etapa para concluir o cadastro do cargo."
    );
    expect(ETAPAS_CARGO_BASE.etapas).toEqual([
      "Informações do cargo",
      "Utilização do cargo",
      "Módulo do cargo",
    ]);
  });
});
