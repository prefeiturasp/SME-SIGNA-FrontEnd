import React from "react";
import { render, screen } from "@testing-library/react";
import { beforeAll, describe, expect, it } from "vitest";
import ItemEtapa from "./ItemEtapa";

beforeAll(() => {
  if (!globalThis.ResizeObserver) {
    globalThis.ResizeObserver = class {
      observe() {}
      unobserve() {}
      disconnect() {}
    };
  }
});

describe("ItemEtapa", () => {
  it("renderiza número, título e status da etapa ativa com seta", () => {
    render(<ItemEtapa numero={1} titulo="Primeira" status="ativa" />);

    expect(screen.getByTestId("item-etapa-1")).toHaveAttribute("aria-current", "step");
    expect(screen.getByText("1")).toBeInTheDocument();
    expect(screen.getByText("Primeira")).toBeInTheDocument();
    expect(screen.getByText("Em andamento")).toBeInTheDocument();
    expect(screen.getByTestId("icone-etapa-ativa")).toBeInTheDocument();
  });

  it("renderiza a etapa bloqueada como indisponível com cadeado", () => {
    render(<ItemEtapa numero={2} titulo="Segunda" status="bloqueada" />);

    expect(screen.getByTestId("item-etapa-2")).not.toHaveAttribute("aria-current");
    expect(screen.getByText("Indisponível")).toBeInTheDocument();
    expect(screen.getByTestId("icone-etapa-bloqueada")).toBeInTheDocument();
  });

  it("renderiza a etapa concluída com seta", () => {
    render(<ItemEtapa numero={1} titulo="Primeira" status="concluida" />);

    expect(screen.getByText("Concluída")).toBeInTheDocument();
    expect(screen.getByTestId("icone-etapa-concluida")).toBeInTheDocument();
  });
});
