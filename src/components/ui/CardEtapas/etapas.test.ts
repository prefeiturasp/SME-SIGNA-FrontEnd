import { describe, expect, it } from "vitest";
import { definirStatusEtapa, montarEtapas } from "./etapas";

const TITULOS = ["Primeira", "Segunda", "Terceira"];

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

describe("montarEtapas", () => {
  it("numera as etapas e define o status a partir da etapa atual", () => {
    expect(montarEtapas(TITULOS, 0)).toEqual([
      { numero: 1, titulo: "Primeira", status: "ativa" },
      { numero: 2, titulo: "Segunda", status: "bloqueada" },
      { numero: 3, titulo: "Terceira", status: "bloqueada" },
    ]);
  });

  it("marca as etapas anteriores como concluídas na última etapa", () => {
    expect(montarEtapas(TITULOS, 2).map((etapa) => etapa.status)).toEqual([
      "concluida",
      "concluida",
      "ativa",
    ]);
  });

  it("retorna lista vazia quando não há etapas", () => {
    expect(montarEtapas([], 0)).toEqual([]);
  });
});
