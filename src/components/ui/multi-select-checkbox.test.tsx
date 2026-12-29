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

  it("usa o texto curto na etiqueta quando informado", () => {
    render(
      <MultiSelectCheckbox
        options={[{ value: "108100", label: "DRE - BT - Butantã", tagLabel: "DRE - BT" }]}
        value={["108100"]}
        onChange={vi.fn()}
      />
    );
    expect(screen.getByText("DRE - BT")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Remover DRE - BT" })).toBeInTheDocument();
    expect(screen.queryByText("DRE - BT - Butantã")).not.toBeInTheDocument();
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

  it("abre e fecha a lista pelo teclado", () => {
    renderSelect();
    const campo = screen.getByTestId("select-cargo");

    fireEvent.keyDown(campo, { key: "Enter" });
    expect(campo).toHaveAttribute("aria-expanded", "true");

    fireEvent.keyDown(campo, { key: " " });
    expect(campo).toHaveAttribute("aria-expanded", "false");

    fireEvent.keyDown(campo, { key: "a" });
    expect(campo).toHaveAttribute("aria-expanded", "false");
  });

  it("não abre pelo teclado quando desabilitado", () => {
    renderSelect([], { disabled: true });
    const campo = screen.getByTestId("select-cargo");

    fireEvent.keyDown(campo, { key: "Enter" });
    expect(campo).toHaveAttribute("aria-expanded", "false");
    expect(campo).toHaveAttribute("tabindex", "-1");
  });

  it("não remove a tag quando desabilitado", () => {
    const onChange = renderSelect(["AD"], { disabled: true });
    const remover = screen.getByRole("button", { name: "Remover Assistente de Diretor (AD)" });

    expect(remover).toBeDisabled();
    fireEvent.pointerDown(remover);
    fireEvent.click(remover);
    expect(onChange).not.toHaveBeenCalled();
  });

  it("exibe 'Selecionar todas' sem data-testid", () => {
    const onChange = vi.fn();
    render(<MultiSelectCheckbox options={options} value={[]} onChange={onChange} />);

    fireEvent.click(screen.getByRole("combobox"));
    fireEvent.click(screen.getByText("Selecionar todas"));
    expect(onChange).toHaveBeenCalledWith(["AD", "CP"]);
  });

  it("exibe o carregamento", () => {
    renderSelect([], { isLoading: true });
    expect(screen.getByTestId("select-cargo").querySelector(".animate-spin")).toBeInTheDocument();
  });

  it("mostra o estado parcial em 'Selecionar todas' e ignora valores sem opção", () => {
    renderSelect(["AD", "INEXISTENTE"]);
    expect(screen.getByText("Assistente de Diretor (AD)")).toBeInTheDocument();
    expect(screen.queryByText("INEXISTENTE")).not.toBeInTheDocument();

    abrir();
    const todas = screen.getByTestId("select-cargo-selecionar-todas");
    expect(todas.querySelector("svg")).toBeInTheDocument();
  });

  it("exibe a descrição das opções", () => {
    const onChange = vi.fn();
    render(
      <MultiSelectCheckbox
        options={[{ value: "M", label: "Marcados", description: "Somente remoções." }]}
        value={[]}
        onChange={onChange}
        showSelectAll={false}
      />
    );

    fireEvent.click(screen.getByRole("combobox"));
    expect(screen.getByText("Somente remoções.")).toBeInTheDocument();
    expect(screen.queryByText("Selecionar todas")).not.toBeInTheDocument();
  });

  it("oculta 'Selecionar todas' quando não há opções habilitadas", () => {
    renderSelect([], { options: [{ value: "X", label: "Desabilitada", disabled: true }] });
    abrir();
    expect(screen.queryByTestId("select-cargo-selecionar-todas")).not.toBeInTheDocument();
  });
});
