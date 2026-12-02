import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { FormProvider, useForm } from "react-hook-form";
import type { ReactNode } from "react";
import FiltroDeUnidades from "./FiltroDeUnidades";
import { useBuscarOpcoesFiltroUnidades } from "@/hooks/useBuscarOpcoesFiltroUnidades";

// O combobox (cmdk) usa ResizeObserver, que o jsdom não implementa.
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
} as unknown as typeof ResizeObserver;
if (!Element.prototype.scrollIntoView) {
  Object.defineProperty(Element.prototype, "scrollIntoView", { value: () => {}, writable: true });
}

vi.mock("@/hooks/useBuscarOpcoesFiltroUnidades", () => ({
  useBuscarOpcoesFiltroUnidades: vi.fn(),
}));

const mockOpcoes = (data?: { dres: string[]; tipos_ue: string[] }, isLoading = false) =>
  vi.mocked(useBuscarOpcoesFiltroUnidades).mockReturnValue({ data, isLoading } as never);

const Wrapper = ({ children, dre = [] }: { children: ReactNode; dre?: string[] }) => {
  const form = useForm({
    defaultValues: { nome: "", codigo_hierarquico: "", codigo_ue: "", dre, tipo_ue: [] as string[] },
  });
  return <FormProvider {...form}>{children}</FormProvider>;
};

describe("FiltroDeUnidades", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockOpcoes({ dres: ["DRE BUTANTA", "DRE PENHA"], tipos_ue: ["CEI", "EMEF"] });
  });

  it("renderiza os campos de filtro", () => {
    render(
      <Wrapper>
        <FiltroDeUnidades />
      </Wrapper>
    );

    expect(screen.getByText("Nome da unidade")).toBeInTheDocument();
    expect(screen.getByText("Código hierárquico (EH)")).toBeInTheDocument();
    expect(screen.getByText("Código da UE (EOL)")).toBeInTheDocument();
    expect(screen.getByText("DRE")).toBeInTheDocument();
    expect(screen.getByText("Tipo de UE")).toBeInTheDocument();
  });

  it("desabilita as ações sem filtros", () => {
    render(
      <Wrapper>
        <FiltroDeUnidades />
      </Wrapper>
    );

    expect(screen.getByTestId("btn-limpar-filtros")).toBeDisabled();
    expect(screen.getByTestId("btn-pesquisar")).toBeDisabled();
  });

  it("habilita as ações ao digitar e chama onClear", () => {
    const onClear = vi.fn();
    render(
      <Wrapper>
        <FiltroDeUnidades onClear={onClear} />
      </Wrapper>
    );

    fireEvent.change(screen.getByTestId("input-nome"), { target: { value: "EMEF" } });

    expect(screen.getByTestId("btn-pesquisar")).toBeEnabled();
    fireEvent.click(screen.getByTestId("btn-limpar-filtros"));
    expect(onClear).toHaveBeenCalledTimes(1);
  });

  it("considera DREs já selecionadas e mostra o nome delas", () => {
    render(
      <Wrapper dre={["DRE PENHA"]}>
        <FiltroDeUnidades />
      </Wrapper>
    );

    expect(screen.getByTestId("btn-limpar-filtros")).toBeEnabled();
    expect(screen.getByText("DRE PENHA")).toBeInTheDocument();
  });

  it("lista as opções cadastradas ao abrir o combobox", () => {
    render(
      <Wrapper>
        <FiltroDeUnidades />
      </Wrapper>
    );

    fireEvent.click(screen.getByTestId("input-tipo_ue"));

    expect(screen.getByText("CEI")).toBeInTheDocument();
    expect(screen.getByText("EMEF")).toBeInTheDocument();
  });

  it("desabilita os combobox enquanto carrega as opções", () => {
    mockOpcoes(undefined, true);
    render(
      <Wrapper>
        <FiltroDeUnidades />
      </Wrapper>
    );

    expect(screen.getAllByText("Carregando...")).toHaveLength(2);
  });
});
