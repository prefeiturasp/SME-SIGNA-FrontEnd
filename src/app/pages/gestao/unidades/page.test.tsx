import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useForm } from "react-hook-form";
import Unidades from "./page";
import { useVisualizarUnidades } from "@/hooks/useVisualizarUnidades";

const { pushMock, listagemSpy, filtroSpy } = vi.hoisted(() => ({
  pushMock: vi.fn(),
  listagemSpy: vi.fn(),
  filtroSpy: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: pushMock }),
}));

vi.mock("@/hooks/useVisualizarUnidades", () => ({
  useVisualizarUnidades: vi.fn(),
}));

vi.mock("@/components/dashboard/PageHeader/PageHeader", () => ({
  default: ({ title }: { title: string }) => <h1>{title}</h1>,
}));

vi.mock("@/components/dashboard/Gestao/ListagemDeUnidades/ListagemDeUnidades", () => ({
  default: (props: Record<string, unknown>) => {
    listagemSpy(props);
    return <div data-testid="listagem" />;
  },
}));

vi.mock("@/components/dashboard/Gestao/FiltroDeUnidades/FiltroDeUnidades", () => ({
  default: (props: { onClear?: () => void }) => {
    filtroSpy(props);
    return <button type="submit" data-testid="filtro-submit">Pesquisar</button>;
  },
}));

const onSubmitFilterForm = vi.fn();
const handleClear = vi.fn();
const onPageChange = vi.fn();

const Pagina = ({ semResultado = false }: { semResultado?: boolean }) => {
  const filterForm = useForm({ defaultValues: { nome: "" } });
  vi.mocked(useVisualizarUnidades).mockReturnValue({
    isPending: false,
    resultado: semResultado
      ? null
      : { count: 1, next: null, previous: null, results: [{ id: 1 } as never] },
    onPageChange,
    page: 2,
    filterForm: filterForm as never,
    onSubmitFilterForm,
    handleClear,
  });
  return <Unidades />;
};

describe("Página de unidades", () => {
  beforeEach(() => vi.clearAllMocks());

  it("renderiza título, filtro e listagem com o resultado", () => {
    render(<Pagina />);

    expect(screen.getByRole("heading", { name: "Unidades" })).toBeInTheDocument();
    expect(filtroSpy).toHaveBeenCalledWith({ onClear: handleClear });
    expect(listagemSpy).toHaveBeenLastCalledWith(
      expect.objectContaining({ data: [{ id: 1 }], total: 1, page: 2, isLoading: false, onPageChange })
    );
  });

  it("envia lista vazia sem resultado", () => {
    render(<Pagina semResultado />);

    expect(listagemSpy).toHaveBeenLastCalledWith(expect.objectContaining({ data: [], total: 0 }));
  });

  it("vai para o cadastro ao clicar em Cadastrar nova unidade", () => {
    render(<Pagina />);

    fireEvent.click(screen.getByTestId("botao-cadastrar-unidade"));

    expect(pushMock).toHaveBeenCalledWith("/pages/gestao/criar-editar-unidade");
  });

  it("submete o filtro", async () => {
    render(<Pagina />);

    fireEvent.click(screen.getByTestId("filtro-submit"));

    await vi.waitFor(() => expect(onSubmitFilterForm).toHaveBeenCalled());
  });
});
