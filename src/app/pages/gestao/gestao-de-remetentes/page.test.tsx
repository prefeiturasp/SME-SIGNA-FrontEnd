import React from "react";
import { render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import GestaoDeRemetentes from "./page";
import type { Remetente } from "@/types/gestao";

const pageHeaderSpy = vi.fn();
const quadroBrancoSpy = vi.fn();
const listagemSpy = vi.fn();
const notifyErrorMock = vi.fn();
const useRemetentesMock = vi.fn();
const pushMock = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: pushMock }),
}));

vi.mock("@/components/dashboard/PageHeader/PageHeader", () => ({
  default: (props: {
    title: React.ReactNode;
    showBackButton?: boolean;
    showBackIcon?: boolean;
    breadcrumbs?: { title: string; href?: string }[];
  }) => {
    pageHeaderSpy(props);
    return (
      <header>
        <h1 data-testid="page-title">{props.title}</h1>
        <nav data-testid="breadcrumbs">
          {props.breadcrumbs?.map((crumb) => `${crumb.title} (${crumb.href ?? ""})`).join(" > ")}
        </nav>
      </header>
    );
  },
}));

vi.mock("@/components/dashboard/FundoBranco/QuadroBranco", () => ({
  default: ({ children, className }: { children: React.ReactNode; className?: string }) => {
    quadroBrancoSpy({ className });
    return <section data-testid="quadro-branco">{children}</section>;
  },
}));

vi.mock("@/components/dashboard/Gestao/ListagemDeRemetentes/ListagemDeRemetentes", () => ({
  default: (props: { data: Remetente[]; isLoading?: boolean; onEditar?: (r: Remetente) => void }) => {
    listagemSpy(props);
    return <div data-testid="listagem-remetentes" />;
  },
}));

vi.mock("@/components/providers/NotificationProvider", () => ({
  useAppNotification: () => ({ error: notifyErrorMock }),
}));

vi.mock("@/hooks/useRemetentes", () => ({
  useRemetentes: () => useRemetentesMock(),
}));

const remetentes: Remetente[] = [
  {
    id: 1,
    tipo: "CHEFE_GABINETE",
    tipo_display: "Chefe de Gabinete",
    cargo: "Chefe de Gabinete",
    orgao: "Secretaria Municipal de Educação",
    nome_assinante: "Ana Paula de Oliveira",
    descricao_introducao: "",
    setor_responsavel: "",
    cabecalho_laudas: "",
    cabecalho_laudas_2: "",
    cabecalho_folhas_info: "",
    cabecalho_oficios: "",
    rodape_oficios: "",
    criado_em: "2026-12-07T10:00:00Z",
    atualizado_em: "2026-12-07T10:00:00Z",
  },
];

describe("GestaoDeRemetentes", () => {
  beforeEach(() => {
    pageHeaderSpy.mockClear();
    quadroBrancoSpy.mockClear();
    listagemSpy.mockClear();
    notifyErrorMock.mockClear();
    useRemetentesMock.mockReturnValue({ data: remetentes, isLoading: false, isError: false });
  });

  it("renderiza o cabeçalho com botão de voltar e breadcrumbs", () => {
    render(<GestaoDeRemetentes />);

    expect(screen.getByTestId("page-title")).toHaveTextContent("Gestão de remetentes");
    expect(pageHeaderSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        showBackButton: true,
        showBackIcon: false,
        breadcrumbs: [
          { title: "Início", href: "/" },
          { title: "Gestão", href: "/" },
          { title: "Gestão de remetentes", href: "" },
        ],
      }),
    );
    expect(screen.getByTestId("breadcrumbs")).toHaveTextContent(
      "Início (/) > Gestão (/) > Gestão de remetentes ()",
    );
  });

  it("aplica a margem padrão do quadro branco", () => {
    render(<GestaoDeRemetentes />);

    expect(quadroBrancoSpy).toHaveBeenCalledWith({ className: "mb-4 mt-8" });
  });

  it("renderiza a seção de remetentes cadastrados com a descrição", () => {
    render(<GestaoDeRemetentes />);

    const quadro = screen.getByTestId("quadro-branco");

    expect(within(quadro).getByText("Remetentes cadastrados no sistema")).toBeInTheDocument();
    expect(
      within(quadro).getByText(
        "Gerencie os dados dos remetentes utilizados nas portarias. As alterações serão aplicadas às futuras portarias de todos os atos e perfis.",
      ),
    ).toBeInTheDocument();
    expect(within(quadro).getByTestId("listagem-remetentes")).toBeInTheDocument();
  });

  it("passa os remetentes para a listagem", () => {
    render(<GestaoDeRemetentes />);

    expect(listagemSpy).toHaveBeenCalledWith({
      data: remetentes,
      isLoading: false,
      onEditar: expect.any(Function),
    });
    expect(notifyErrorMock).not.toHaveBeenCalled();
  });

  it("o lápis leva à edição do remetente", () => {
    render(<GestaoDeRemetentes />);

    listagemSpy.mock.calls[0][0].onEditar(remetentes[0]);

    expect(pushMock).toHaveBeenCalledWith("/pages/gestao/editar-remetente?id=1");
  });

  it("passa lista vazia e loading enquanto carrega", () => {
    useRemetentesMock.mockReturnValue({ data: undefined, isLoading: true, isError: false });

    render(<GestaoDeRemetentes />);

    expect(listagemSpy).toHaveBeenCalledWith(
      expect.objectContaining({ data: [], isLoading: true }),
    );
  });

  it("notifica quando a busca falha", () => {
    useRemetentesMock.mockReturnValue({ data: undefined, isLoading: false, isError: true });

    render(<GestaoDeRemetentes />);

    expect(notifyErrorMock).toHaveBeenCalledWith({
      title: "Erro ao buscar os remetentes!",
      clearPrevious: true,
    });
    expect(listagemSpy).toHaveBeenCalledWith(
      expect.objectContaining({ data: [], isLoading: false }),
    );
  });
});
