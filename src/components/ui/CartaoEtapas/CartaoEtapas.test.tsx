import React from "react";
import { render, screen } from "@testing-library/react";
import { beforeAll, describe, expect, it } from "vitest";
import CartaoEtapas from "./CartaoEtapas";

const ETAPAS = ["Primeira", "Segunda", "Terceira"];

beforeAll(() => {
  if (!globalThis.ResizeObserver) {
    globalThis.ResizeObserver = class {
      observe() {}
      unobserve() {}
      disconnect() {}
    };
  }
});

describe("CartaoEtapas", () => {
  it("renderiza título, descrição e todas as etapas", () => {
    render(
      <CartaoEtapas titulo="Título do fluxo" descricao="Descrição do fluxo" etapas={ETAPAS} etapaAtual={0} />
    );

    expect(screen.getByText("Título do fluxo")).toBeInTheDocument();
    expect(screen.getByText("Descrição do fluxo")).toBeInTheDocument();
    ETAPAS.forEach((etapa) => expect(screen.getByText(etapa)).toBeInTheDocument());
  });

  it("não renderiza descrição quando ela não é informada", () => {
    render(<CartaoEtapas titulo="Título do fluxo" etapas={ETAPAS} etapaAtual={0} />);

    expect(screen.queryByText("Descrição do fluxo")).not.toBeInTheDocument();
  });

  it("marca a etapa atual e bloqueia as seguintes", () => {
    render(<CartaoEtapas titulo="Título do fluxo" etapas={ETAPAS} etapaAtual={1} />);

    expect(screen.getByText("Concluída")).toBeInTheDocument();
    expect(screen.getByText("Em andamento")).toBeInTheDocument();
    expect(screen.getByText("Indisponível")).toBeInTheDocument();
    expect(screen.getByTestId("item-etapa-2")).toHaveAttribute("aria-current", "step");
  });
});
