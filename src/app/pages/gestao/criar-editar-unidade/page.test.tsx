import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useForm } from "react-hook-form";
import type { ReactNode } from "react";
import CriarEditarUnidade from "./page";
import { useCriarEditarUnidade } from "@/hooks/useCriarEditarUnidade";

const { pushMock, searchParamsGet } = vi.hoisted(() => ({
  pushMock: vi.fn(),
  searchParamsGet: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: pushMock }),
  useSearchParams: () => ({ get: searchParamsGet }),
}));

vi.mock("@/hooks/useCriarEditarUnidade", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/hooks/useCriarEditarUnidade")>();
  return { ...actual, useCriarEditarUnidade: vi.fn() };
});

vi.mock("@/components/dashboard/PageHeader/PageHeader", () => ({
  default: ({ title, createButton }: { title: string; createButton: ReactNode }) => (
    <header>
      <h1>{title}</h1>
      {createButton}
    </header>
  ),
}));

vi.mock("@/components/dashboard/Gestao/FormUnidade/FormUnidade", () => ({
  default: (props: {
    codigoUeBloqueado: boolean;
    codigoHierarquicoBloqueado: boolean;
    isLoadingCodigoHierarquico: boolean;
  }) => (
    <div
      data-testid="form-unidade"
      data-bloqueado={String(props.codigoUeBloqueado)}
      data-carregando-eh={String(props.isLoadingCodigoHierarquico)}
      data-eh-bloqueado={String(props.codigoHierarquicoBloqueado)}
    />
  ),
}));

vi.mock("antd", () => ({
  Alert: ({ title, description }: { title: ReactNode; description: ReactNode }) => (
    <div data-testid="alerta-eol">
      {title}
      {description}
    </div>
  ),
}));

vi.mock("@/components/ui/FullPageLoader", () => ({
  default: () => <div data-testid="loader" />,
}));

const onSubmitForm = vi.fn();

const Pagina = ({
  isLoadingUnidade = false,
  isPending = false,
  vindoDoEol = false,
  isLoadingCodigoHierarquico = false,
  codigoHierarquicoDoEol = false,
}) => {
  const form = useForm({ defaultValues: { nome: "EMEF" } });
  vi.mocked(useCriarEditarUnidade).mockReturnValue({
    form: form as never,
    onSubmitForm,
    isLoadingUnidade,
    isLoadingCodigoHierarquico,
    codigoHierarquicoDoEol,
    vindoDoEol,
    isPending,
  });
  return <CriarEditarUnidade />;
};

describe("Página de cadastro/edição de unidade", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    searchParamsGet.mockImplementation(() => null);
  });

  it("abre em modo de cadastro sem id", () => {
    render(<Pagina />);

    expect(useCriarEditarUnidade).toHaveBeenCalledWith(null, null);
    expect(screen.queryByTestId("alerta-eol")).not.toBeInTheDocument();
    expect(screen.getByTestId("form-unidade")).toHaveAttribute("data-bloqueado", "false");
    expect(screen.getByRole("heading", { name: "Cadastrar unidade" })).toBeInTheDocument();
    expect(screen.getByTestId("botao-salvar-unidade")).toHaveTextContent("Cadastrar unidade");
    expect(screen.getByTestId("form-unidade")).toBeInTheDocument();
    expect(screen.queryByTestId("loader")).not.toBeInTheDocument();
  });

  it("abre em modo de edição com id válido", () => {
    searchParamsGet.mockImplementation((chave: string) => (chave === "id" ? "8" : null));
    render(<Pagina />);

    expect(useCriarEditarUnidade).toHaveBeenCalledWith(8, null);
    expect(screen.getByRole("heading", { name: "Editar unidade" })).toBeInTheDocument();
    expect(screen.getByTestId("botao-salvar-unidade")).toHaveTextContent("Salvar");
    expect(screen.getByTestId("form-unidade")).toHaveAttribute("data-eh-bloqueado", "true");
  });

  it("repassa a DRE e a UE do EOL e mostra o aviso de revisão", () => {
    const params: Record<string, string> = { codigo_dre: "108100", codigo_ue: "090450" };
    searchParamsGet.mockImplementation((chave: string) => params[chave] ?? null);
    render(<Pagina vindoDoEol isLoadingCodigoHierarquico />);

    expect(useCriarEditarUnidade).toHaveBeenCalledWith(null, { codigoDre: "108100", codigoUe: "090450" });
    expect(screen.getByTestId("alerta-eol")).toHaveTextContent("Revise o nome da unidade");
    expect(screen.getByTestId("form-unidade")).toHaveAttribute("data-bloqueado", "true");
    expect(screen.getByTestId("form-unidade")).toHaveAttribute("data-carregando-eh", "true");
    expect(screen.getByTestId("form-unidade")).toHaveAttribute("data-eh-bloqueado", "false");
  });

  it("bloqueia o EH que veio do EOL", () => {
    const params: Record<string, string> = { codigo_dre: "108100", codigo_ue: "090450" };
    searchParamsGet.mockImplementation((chave: string) => params[chave] ?? null);
    render(<Pagina vindoDoEol codigoHierarquicoDoEol />);

    expect(screen.getByTestId("form-unidade")).toHaveAttribute("data-eh-bloqueado", "true");
  });

  it("ignora o EOL quando falta a UE", () => {
    const params: Record<string, string> = { codigo_dre: "108100" };
    searchParamsGet.mockImplementation((chave: string) => params[chave] ?? null);
    render(<Pagina />);

    expect(useCriarEditarUnidade).toHaveBeenCalledWith(null, null);
  });

  it("mostra o carregamento e desabilita o botão enquanto busca", () => {
    render(<Pagina isLoadingUnidade />);

    expect(screen.getByTestId("loader")).toBeInTheDocument();
    expect(screen.getByTestId("botao-salvar-unidade")).toBeDisabled();
  });

  it("desabilita o botão enquanto salva", () => {
    render(<Pagina isPending />);

    expect(screen.getByTestId("botao-salvar-unidade")).toBeDisabled();
  });

  it("volta para a listagem ao cancelar", () => {
    render(<Pagina />);

    fireEvent.click(screen.getByTestId("btn-voltar"));

    expect(pushMock).toHaveBeenCalledWith("/pages/gestao/unidades");
  });

  it("submete o formulário", async () => {
    render(<Pagina />);

    fireEvent.click(screen.getByTestId("botao-salvar-unidade"));

    await vi.waitFor(() => expect(onSubmitForm).toHaveBeenCalled());
  });
});
