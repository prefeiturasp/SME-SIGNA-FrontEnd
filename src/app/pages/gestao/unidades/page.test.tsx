import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useForm } from "react-hook-form";
import Unidades from "./page";
import { useVisualizarUnidades } from "@/hooks/useVisualizarUnidades";

const { pushMock, listagemSpy, filtroSpy, modalSpy } = vi.hoisted(() => ({
  pushMock: vi.fn(),
  listagemSpy: vi.fn(),
  filtroSpy: vi.fn(),
  modalSpy: vi.fn(),
}));

interface ModalMockProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (values: { codigo_dre: string; codigo_ue: string }) => void;
  onCadastrarSemEol: () => void;
}

vi.mock("@/components/dashboard/Gestao/ModalSelecaoDeUnidadeEol/ModalSelecaoDeUnidadeEol", () => ({
  default: (props: ModalMockProps) => {
    modalSpy(props);
    return props.isOpen ? (
      <div data-testid="modal-eol">
        <button type="button" onClick={() => props.onConfirm({ codigo_dre: "108100", codigo_ue: "090450" })}>
          confirmar
        </button>
        <button type="button" onClick={props.onCadastrarSemEol}>
          manual
        </button>
        <button type="button" onClick={props.onClose}>
          fechar
        </button>
      </div>
    ) : null;
  },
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

  it("abre o modal do EOL ao clicar em Cadastrar nova unidade", () => {
    render(<Pagina />);

    expect(screen.queryByTestId("modal-eol")).not.toBeInTheDocument();
    fireEvent.click(screen.getByTestId("botao-cadastrar-unidade"));

    expect(screen.getByTestId("modal-eol")).toBeInTheDocument();
    expect(pushMock).not.toHaveBeenCalled();
  });

  it("vai para o cadastro com a DRE e a UE escolhidas no EOL", () => {
    render(<Pagina />);

    fireEvent.click(screen.getByTestId("botao-cadastrar-unidade"));
    fireEvent.click(screen.getByText("confirmar"));

    expect(pushMock).toHaveBeenCalledWith(
      "/pages/gestao/criar-editar-unidade?codigo_dre=108100&codigo_ue=090450"
    );
  });

  it("vai para o cadastro manual", () => {
    render(<Pagina />);

    fireEvent.click(screen.getByTestId("botao-cadastrar-unidade"));
    fireEvent.click(screen.getByText("manual"));

    expect(pushMock).toHaveBeenCalledWith("/pages/gestao/criar-editar-unidade");
  });

  it("fecha o modal", () => {
    render(<Pagina />);

    fireEvent.click(screen.getByTestId("botao-cadastrar-unidade"));
    fireEvent.click(screen.getByText("fechar"));

    expect(screen.queryByTestId("modal-eol")).not.toBeInTheDocument();
  });

  it("submete o filtro", async () => {
    render(<Pagina />);

    fireEvent.click(screen.getByTestId("filtro-submit"));

    await vi.waitFor(() => expect(onSubmitFilterForm).toHaveBeenCalled());
  });
});
