import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { MultiSelectCheckbox } from "./multi-select-checkbox";

// O cmdk usa ResizeObserver e scrollIntoView, que o jsdom não implementa.
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
} as unknown as typeof ResizeObserver;
if (!Element.prototype.scrollIntoView) {
  Object.defineProperty(Element.prototype, "scrollIntoView", { value: () => {}, writable: true });
}

const options = [
  { value: "AD", label: "Assistente de Diretor (AD)" },
  { value: "CP", label: "Coordenador Pedagógico (CP)" },
  { value: "CEU", label: "Coordenador de CEU", disabled: true },
];

const renderSelect = (value: string[] = [], props = {}) => {
  const onChange = vi.fn();
  render(
    <MultiSelectCheckbox
      data-testid="select-cargo"
      options={options}
      value={value}
      onChange={onChange}
      {...props}
    />
  );
  return onChange;
};

const abrir = () => fireEvent.click(screen.getByTestId("select-cargo"));

describe("MultiSelectCheckbox", () => {
  it("exibe o placeholder sem seleção", () => {
    renderSelect();
    expect(screen.getByText("Selecione")).toBeInTheDocument();
  });

  it("marca uma opção ao clicar", () => {
    const onChange = renderSelect(["AD"]);
    abrir();
    fireEvent.click(screen.getByText("Coordenador Pedagógico (CP)"));
    expect(onChange).toHaveBeenCalledWith(["AD", "CP"]);
  });

  it("desmarca uma opção já selecionada", () => {
    const onChange = renderSelect(["AD", "CP"]);
    abrir();
    fireEvent.click(screen.getAllByText("Assistente de Diretor (AD)").at(-1)!);
    expect(onChange).toHaveBeenCalledWith(["CP"]);
  });

  it("'Selecionar todas' marca só as opções habilitadas", () => {
    const onChange = renderSelect([], { selectAllLabel: "Selecionar todos" });
    abrir();
    fireEvent.click(screen.getByTestId("select-cargo-selecionar-todas"));
    expect(onChange).toHaveBeenCalledWith(["AD", "CP"]);
  });

  it("'Selecionar todas' desmarca tudo quando todas já estão marcadas", () => {
    const onChange = renderSelect(["AD", "CP"]);
    abrir();
    fireEvent.click(screen.getByTestId("select-cargo-selecionar-todas"));
    expect(onChange).toHaveBeenCalledWith([]);
  });

  it("remove uma tag sem abrir a lista", () => {
    const onChange = renderSelect(["AD", "CP"]);
    fireEvent.click(screen.getByRole("button", { name: "Remover Coordenador Pedagógico (CP)" }));
    expect(onChange).toHaveBeenCalledWith(["AD"]);
    expect(screen.queryByTestId("select-cargo-selecionar-todas")).not.toBeInTheDocument();
  });

  it("não abre quando desabilitado", () => {
    renderSelect([], { disabled: true });
    abrir();
    expect(screen.queryByTestId("select-cargo-selecionar-todas")).not.toBeInTheDocument();
  });

  it("exibe o campo de pesquisa quando searchable", () => {
    renderSelect([], { searchable: true });
    abrir();
    expect(screen.getByPlaceholderText("Pesquisar...")).toBeInTheDocument();
  });
});
