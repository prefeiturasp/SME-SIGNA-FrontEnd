import { describe, expect, it } from "vitest";
import filterFormSchemaUnidades from "./filterFormSchemaUnidades";

describe("filterFormSchemaUnidades", () => {
  it("aceita objeto vazio porque os filtros são opcionais", () => {
    expect(filterFormSchemaUnidades.safeParse({}).success).toBe(true);
  });

  it("aceita todos os filtros preenchidos", () => {
    const filtros = {
      nome: "EMEF",
      codigo_hierarquico: "1234",
      codigo_ue: "90450",
      dre: ["DRE BUTANTA", "DRE PENHA"],
      tipo_ue: ["EMEF"],
    };

    expect(filterFormSchemaUnidades.parse(filtros)).toEqual(filtros);
  });

  it("rejeita filtro que não é texto", () => {
    expect(filterFormSchemaUnidades.safeParse({ nome: 1 }).success).toBe(false);
  });

  it("rejeita DRE e tipo de UE que não são lista", () => {
    expect(filterFormSchemaUnidades.safeParse({ dre: "DRE BUTANTA" }).success).toBe(false);
    expect(filterFormSchemaUnidades.safeParse({ tipo_ue: "EMEF" }).success).toBe(false);
  });
});
