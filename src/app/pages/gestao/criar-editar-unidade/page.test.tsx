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
  default: () => <div data-testid="form-unidade" />,
}));

vi.mock("@/components/ui/FullPageLoader", () => ({
  default: () => <div data-testid="loader" />,
}));

const onSubmitForm = vi.fn();

const Pagina = ({ isLoadingUnidade = false, isPending = false }) => {
  const form = useForm({ defaultValues: { nome: "EMEF" } });
  vi.mocked(useCriarEditarUnidade).mockReturnValue({
    form: form as never,
    onSubmitForm,
    isLoadingUnidade,
    isPending,
  });
  return <CriarEditarUnidade />;
};

describe("Página de cadastro/edição de unidade", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    searchParamsGet.mockReturnValue(null);
  });

  it("abre em modo de cadastro sem id", () => {
    render(<Pagina />);

    expect(useCriarEditarUnidade).toHaveBeenCalledWith(null);
    expect(screen.getByRole("heading", { name: "Cadastrar unidade" })).toBeInTheDocument();
    expect(screen.getByTestId("botao-salvar-unidade")).toHaveTextContent("Cadastrar unidade");
    expect(screen.getByTestId("form-unidade")).toBeInTheDocument();
    expect(screen.queryByTestId("loader")).not.toBeInTheDocument();
  });

  it("abre em modo de edição com id válido", () => {
    searchParamsGet.mockReturnValue("8");
    render(<Pagina />);

    expect(useCriarEditarUnidade).toHaveBeenCalledWith(8);
    expect(screen.getByRole("heading", { name: "Editar unidade" })).toBeInTheDocument();
    expect(screen.getByTestId("botao-salvar-unidade")).toHaveTextContent("Salvar");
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
