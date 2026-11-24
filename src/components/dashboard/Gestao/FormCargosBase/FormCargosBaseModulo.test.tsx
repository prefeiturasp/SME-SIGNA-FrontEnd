import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import FormCargosBaseModulo, { CRITERIOS_FAIXA_MODULO } from "./FormCargosBaseModulo";

vi.mock("./CabecalhoPassoCargoBase", () => ({
  default: (props: { title: string; subtitle: string }) => (
    <div data-testid="cabecalho">
      <span>{props.title}</span>
      <span>{props.subtitle}</span>
    </div>
  ),
}));

describe("FormCargosBaseModulo", () => {
  it("renderiza cabeçalho, os blocos de faixas e o bloco de tipo de UE", () => {
    render(<FormCargosBaseModulo />);

    expect(screen.getByTestId("cabecalho")).toHaveTextContent("Módulo do cargo");
    for (const criterio of CRITERIOS_FAIXA_MODULO) {
      const bloco = screen.getByTestId(`bloco-modulo-${criterio.chave}`);
      expect(bloco).toHaveTextContent(criterio.titulo);
      expect(bloco).toHaveTextContent(criterio.descricao);
      expect(screen.getByTestId(`faixa-${criterio.chave}-0`)).toBeInTheDocument();
    }
    expect(screen.getByTestId("bloco-modulo-tipo-ue")).toHaveTextContent("Tipo de Unidade Educacional");
    expect(screen.getByTestId("config-ue-0")).toBeInTheDocument();
  });

  it("adiciona e exclui faixas", () => {
    render(<FormCargosBaseModulo />);

    fireEvent.click(screen.getByTestId("btn-adicionar-faixa-turmas"));
    expect(screen.getByTestId("faixa-turmas-1")).toBeInTheDocument();

    fireEvent.click(screen.getByTestId("btn-excluir-faixa-turmas-0"));
    expect(screen.queryByTestId("faixa-turmas-1")).not.toBeInTheDocument();
    expect(screen.getByTestId("faixa-turmas-0")).toBeInTheDocument();
  });

  it("aceita apenas números nos campos da faixa", () => {
    render(<FormCargosBaseModulo />);

    const de = screen.getByTestId("input-turmas-de-0");
    fireEvent.change(de, { target: { value: "1a2" } });
    expect(de).toHaveValue("12");

    const valor = screen.getByTestId("input-turmas-valor-0");
    fireEvent.change(valor, { target: { value: "3" } });
    expect(valor).toHaveValue("3");
  });

  it("adiciona e exclui configurações de tipo de UE", () => {
    render(<FormCargosBaseModulo />);

    fireEvent.click(screen.getByTestId("btn-adicionar-config-ue"));
    expect(screen.getByTestId("config-ue-1")).toBeInTheDocument();

    fireEvent.click(screen.getByTestId("btn-excluir-config-ue-1"));
    expect(screen.queryByTestId("config-ue-1")).not.toBeInTheDocument();

    const valor = screen.getByTestId("input-tipo-ue-valor-0");
    fireEvent.change(valor, { target: { value: "x5" } });
    expect(valor).toHaveValue("5");
  });
});
