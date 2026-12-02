import React from "react";
import { render, screen } from "@testing-library/react";
import { beforeAll, describe, expect, it } from "vitest";
import EtapaDesignacao from "./EtapaDesignacao";

beforeAll(() => {
  if (!globalThis.ResizeObserver) {
    globalThis.ResizeObserver = class {
      observe() {}
      unobserve() {}
      disconnect() {}
    };
  }
});

describe("EtapaDesignacao", () => {
  it("renderiza número, título e status da etapa ativa com seta", () => {
    render(<EtapaDesignacao numero={1} titulo="Servidor indicado" status="ativa" />);

    const etapa = screen.getByTestId("etapa-designacao-1");
    expect(etapa).toHaveAttribute("aria-current", "step");
    expect(screen.getByText("1")).toBeInTheDocument();
    expect(screen.getByText("Servidor indicado")).toBeInTheDocument();
    expect(screen.getByText("Em andamento")).toBeInTheDocument();
    expect(screen.getByTestId("icone-etapa-ativa")).toBeInTheDocument();
  });

  it("renderiza a etapa bloqueada como indisponível com cadeado", () => {
    render(<EtapaDesignacao numero={2} titulo="Designação" status="bloqueada" />);

    expect(screen.getByTestId("etapa-designacao-2")).not.toHaveAttribute("aria-current");
    expect(screen.getByText("Indisponível")).toBeInTheDocument();
    expect(screen.getByTestId("icone-etapa-bloqueada")).toBeInTheDocument();
  });

  it("renderiza a etapa concluída com seta", () => {
    render(<EtapaDesignacao numero={1} titulo="Servidor indicado" status="concluida" />);

    expect(screen.getByText("Concluída")).toBeInTheDocument();
    expect(screen.getByTestId("icone-etapa-concluida")).toBeInTheDocument();
  });
});
