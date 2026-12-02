import { describe, expect, it } from "vitest";
import { definirStatusEtapa, montarEtapasDesignacao } from "./etapasDesignacao";

describe("definirStatusEtapa", () => {
  it("retorna concluida para etapas anteriores à atual", () => {
    expect(definirStatusEtapa(0, 1)).toBe("concluida");
  });

  it("retorna ativa para a etapa atual", () => {
    expect(definirStatusEtapa(1, 1)).toBe("ativa");
  });

  it("retorna bloqueada para etapas posteriores à atual", () => {
    expect(definirStatusEtapa(2, 1)).toBe("bloqueada");
  });
});

describe("montarEtapasDesignacao", () => {
  it("monta as três etapas na primeira etapa", () => {
    expect(montarEtapasDesignacao(0)).toEqual([
      { numero: 1, titulo: "Servidor indicado", status: "ativa" },
      { numero: 2, titulo: "Designação", status: "bloqueada" },
      { numero: 3, titulo: "Portaria", status: "bloqueada" },
    ]);
  });

  it("marca as etapas anteriores como concluídas na última etapa", () => {
    expect(montarEtapasDesignacao(2).map((etapa) => etapa.status)).toEqual([
      "concluida",
      "concluida",
      "ativa",
    ]);
  });
});
