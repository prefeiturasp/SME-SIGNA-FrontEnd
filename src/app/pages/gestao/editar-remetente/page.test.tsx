import { act, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useForm } from "react-hook-form";
import type { ReactNode } from "react";
import EditarRemetente from "./page";
import { useEditarRemetente } from "@/hooks/useEditarRemetente";
import type { Remetente } from "@/types/gestao";

const { pushMock, searchParamsGet, pageHeaderSpy } = vi.hoisted(() => ({
  pushMock: vi.fn(),
  searchParamsGet: vi.fn(),
  pageHeaderSpy: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: pushMock }),
  useSearchParams: () => ({ get: searchParamsGet }),
}));

vi.mock("@/hooks/useEditarRemetente", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/hooks/useEditarRemetente")>();
  return { ...actual, useEditarRemetente: vi.fn() };
});

vi.mock("@/components/dashboard/PageHeader/PageHeader", () => ({
  default: (props: {
    title: string;
    createButton: ReactNode;
    breadcrumbs: { title: string; href?: string }[];
  }) => {
    pageHeaderSpy(props);
    return (
      <header>
        <h1>{props.title}</h1>
        <nav data-testid="breadcrumbs">{props.breadcrumbs.map((b) => b.title).join(" > ")}</nav>
        {props.createButton}
      </header>
    );
  },
}));

vi.mock("@/components/dashboard/Gestao/FormRemetente/FormRemetente", async () => {
  const { useFormContext } = await import("react-hook-form");
  return {
    default: () => {
      const { register } = useFormContext();
      return <input data-testid="input-cargo" {...register("cargo")} />;
    },
  };
});

vi.mock("@/components/dashboard/Gestao/HistoricoRemetente/HistoricoRemetente", () => ({
  default: (props: {
    remetenteId: number | null;
    open: boolean;
    onOpenChange: (open: boolean) => void;
  }) =>
    props.open ? (
      <div data-testid="historico-aberto" data-remetente={props.remetenteId}>
        <button type="button" onClick={() => props.onOpenChange(false)}>
          fechar-historico
        </button>
      </div>
    ) : null,
}));

vi.mock("@/components/ui/FullPageLoader", () => ({
  default: () => <div data-testid="loader" />,
}));

const onSubmitForm = vi.fn();

const REMETENTE = { id: 1, cargo: "Chefe de Gabinete" } as Remetente;

const Pagina = ({
  isLoadingRemetente = false,
  isPending = false,
  semRemetente = false,
}) => {
  const form = useForm({ defaultValues: { cargo: "Chefe de Gabinete" } });
  vi.mocked(useEditarRemetente).mockReturnValue({
    form: form as never,
    remetente: semRemetente ? undefined : REMETENTE,
    onSubmitForm,
    isLoadingRemetente,
    isPending,
  });
  return <EditarRemetente />;
};

describe("EditarRemetente", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    searchParamsGet.mockReturnValue("1");
  });

  it("mostra o título, o breadcrumb e os botões", () => {
    render(<Pagina />);

    expect(screen.getByRole("heading", { name: "Edição de remetentes" })).toBeInTheDocument();
    expect(screen.getByTestId("breadcrumbs")).toHaveTextContent(
      "Início > Gestão > Gestão de remetentes > Editar remetentes"
    );
    expect(pageHeaderSpy.mock.calls[0][0].breadcrumbs[2]).toEqual({
      title: "Gestão de remetentes",
      href: "/pages/gestao/gestao-de-remetentes",
    });
    expect(screen.getByTestId("btn-historico-remetente")).toHaveTextContent("Histórico do remetente");
    expect(screen.getByTestId("btn-cancelar")).toHaveTextContent("Cancelar");
    expect(screen.getByTestId("btn-salvar-remetente")).toHaveTextContent("Salvar");
  });

  it("busca o remetente pelo id da URL", () => {
    render(<Pagina />);

    expect(useEditarRemetente).toHaveBeenCalledWith(1);
  });

  it("deixa Salvar desabilitado até a primeira alteração", async () => {
    render(<Pagina />);
    const salvar = screen.getByTestId("btn-salvar-remetente");

    expect(salvar).toBeDisabled();

    await act(async () => {
      fireEvent.change(screen.getByTestId("input-cargo"), { target: { value: "Outro cargo" } });
    });

    expect(salvar).toBeEnabled();
  });

  it("salva ao enviar o formulário", async () => {
    render(<Pagina />);

    await act(async () => {
      fireEvent.change(screen.getByTestId("input-cargo"), { target: { value: "Outro cargo" } });
    });
    await act(async () => {
      fireEvent.click(screen.getByTestId("btn-salvar-remetente"));
    });

    expect(onSubmitForm).toHaveBeenCalledWith({ cargo: "Outro cargo" }, expect.anything());
  });

  it("Cancelar volta para a listagem sem salvar", () => {
    render(<Pagina />);

    fireEvent.click(screen.getByTestId("btn-cancelar"));

    expect(pushMock).toHaveBeenCalledWith("/pages/gestao/gestao-de-remetentes");
    expect(onSubmitForm).not.toHaveBeenCalled();
  });

  it("Histórico do remetente não envia o formulário", () => {
    render(<Pagina />);

    fireEvent.click(screen.getByTestId("btn-historico-remetente"));

    expect(onSubmitForm).not.toHaveBeenCalled();
    expect(pushMock).not.toHaveBeenCalled();
  });

  it("mostra o loader e bloqueia Salvar enquanto carrega", async () => {
    render(<Pagina isLoadingRemetente />);

    expect(screen.getByTestId("loader")).toBeInTheDocument();
    await act(async () => {
      fireEvent.change(screen.getByTestId("input-cargo"), { target: { value: "X" } });
    });
    expect(screen.getByTestId("btn-salvar-remetente")).toBeDisabled();
  });

  it("bloqueia Salvar enquanto salva", async () => {
    render(<Pagina isPending />);

    await act(async () => {
      fireEvent.change(screen.getByTestId("input-cargo"), { target: { value: "X" } });
    });
    expect(screen.getByTestId("btn-salvar-remetente")).toBeDisabled();
  });

  it("bloqueia Salvar com id inválido", async () => {
    searchParamsGet.mockReturnValue("abc");
    render(<Pagina semRemetente />);

    expect(useEditarRemetente).toHaveBeenCalledWith(null);
    await act(async () => {
      fireEvent.change(screen.getByTestId("input-cargo"), { target: { value: "X" } });
    });
    expect(screen.getByTestId("btn-salvar-remetente")).toBeDisabled();
  });

  it("Histórico do remetente abre o painel do remetente da URL", () => {
    render(<Pagina />);

    expect(screen.queryByTestId("historico-aberto")).not.toBeInTheDocument();

    fireEvent.click(screen.getByTestId("btn-historico-remetente"));

    expect(screen.getByTestId("historico-aberto")).toHaveAttribute("data-remetente", "1");
  });

  it("fechar o histórico mantém as alterações não salvas", async () => {
    render(<Pagina />);

    await act(async () => {
      fireEvent.change(screen.getByTestId("input-cargo"), { target: { value: "Cargo não salvo" } });
    });
    fireEvent.click(screen.getByTestId("btn-historico-remetente"));
    fireEvent.click(screen.getByText("fechar-historico"));

    expect(screen.queryByTestId("historico-aberto")).not.toBeInTheDocument();
    expect(screen.getByTestId("input-cargo")).toHaveValue("Cargo não salvo");
    expect(screen.getByTestId("btn-salvar-remetente")).toBeEnabled();
    expect(onSubmitForm).not.toHaveBeenCalled();
  });

  it("desabilita o histórico com id inválido", () => {
    searchParamsGet.mockReturnValue("abc");
    render(<Pagina />);

    expect(screen.getByTestId("btn-historico-remetente")).toBeDisabled();
  });

  it("bloqueia Salvar quando o remetente não carregou", async () => {
    render(<Pagina semRemetente />);

    await act(async () => {
      fireEvent.change(screen.getByTestId("input-cargo"), { target: { value: "Outro cargo" } });
    });

    expect(screen.getByTestId("btn-salvar-remetente")).toBeDisabled();
  });
});
