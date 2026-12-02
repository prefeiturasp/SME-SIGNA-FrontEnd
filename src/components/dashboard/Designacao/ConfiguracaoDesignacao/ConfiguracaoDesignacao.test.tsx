import React from "react";
import { render, screen } from "@testing-library/react";
import { beforeAll, describe, expect, it } from "vitest";
import ConfiguracaoDesignacao from "./ConfiguracaoDesignacao";

beforeAll(() => {
  if (!globalThis.ResizeObserver) {
    globalThis.ResizeObserver = class {
      observe() {}
      unobserve() {}
      disconnect() {}
    };
  }
});

describe("ConfiguracaoDesignacao", () => {
  it("renderiza título, subtítulo e as três etapas", () => {
    render(<ConfiguracaoDesignacao etapaAtual={0} />);

    expect(screen.getByText("Configuração da designação")).toBeInTheDocument();
    expect(
      screen.getByText("Preencha as informações de cada etapa para criar a designação.")
    ).toBeInTheDocument();
    expect(screen.getByText("Servidor indicado")).toBeInTheDocument();
    expect(screen.getByText("Designação")).toBeInTheDocument();
    expect(screen.getByText("Portaria")).toBeInTheDocument();
  });

  it("marca a etapa atual e bloqueia as seguintes", () => {
    render(<ConfiguracaoDesignacao etapaAtual={1} />);

    expect(screen.getByText("Concluída")).toBeInTheDocument();
    expect(screen.getByText("Em andamento")).toBeInTheDocument();
    expect(screen.getByText("Indisponível")).toBeInTheDocument();
    expect(screen.getByTestId("etapa-designacao-2")).toHaveAttribute("aria-current", "step");
  });
});
