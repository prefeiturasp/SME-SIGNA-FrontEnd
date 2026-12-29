import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import HistoricoRemetente from "./HistoricoRemetente";
import { useHistoricoRemetente } from "@/hooks/useHistoricoRemetente";
import type { AlteracaoRemetente } from "@/types/gestao";

vi.mock("@/hooks/useHistoricoRemetente", () => ({ useHistoricoRemetente: vi.fn() }));

const HISTORICO: AlteracaoRemetente[] = [
  {
    data_alteracao: "2026-10-28T13:00:00-03:00",
    alteracao: "Alteração de nome",
    detalhe: "Ana Paula de Oliveira",
    responsavel: "Maria Antônia Herrera",
  },
  {
    data_alteracao: "2026-08-06T10:00:00-03:00",
    alteracao: "Inserção de data de vigência",
    detalhe: "15/08/2026 a 29/08/2026",
    responsavel: "Sheila Drumond",
  },
  {
    data_alteracao: "2026-06-02T09:00:00-03:00",
    alteracao: "Alteração do cabeçalho para laudas",
    detalhe: null,
    responsavel: null,
  },
];

const mockHistorico = (
  estado: { data?: AlteracaoRemetente[]; isLoading?: boolean; isError?: boolean } = {}
) =>
  vi.mocked(useHistoricoRemetente).mockReturnValue({
    data: estado.data,
    isLoading: !!estado.isLoading,
    isError: !!estado.isError,
  } as never);

const onOpenChange = vi.fn();

const renderizar = (open = true) =>
  render(<HistoricoRemetente remetenteId={1} open={open} onOpenChange={onOpenChange} />);

describe("HistoricoRemetente", () => {
  beforeAll(() => {
    // A tabela do antd usa ResizeObserver e matchMedia, que o jsdom não tem.
    if (!globalThis.ResizeObserver) {
      globalThis.ResizeObserver = class {
        observe() {}
        unobserve() {}
        disconnect() {}
      };
    }
  });

  beforeEach(() => {
    vi.clearAllMocks();
    mockHistorico({ data: HISTORICO });
  });

  it("fechado, não mostra o painel", () => {
    renderizar(false);

    expect(screen.queryByTestId("historico-remetente")).not.toBeInTheDocument();
  });

  it("busca o histórico do remetente só com o painel aberto", () => {
    renderizar(false);
    expect(useHistoricoRemetente).toHaveBeenLastCalledWith(1, false);

    renderizar(true);
    expect(useHistoricoRemetente).toHaveBeenLastCalledWith(1, true);
  });

  it("mostra o título, o texto, o X e o botão Fechar", () => {
    renderizar();

    const painel = screen.getByTestId("historico-remetente");
    expect(within(painel).getByText("Histórico do remetente")).toBeInTheDocument();
    expect(
      within(painel).getByText("Confira as alterações realizadas nas informações do remetente.")
    ).toBeInTheDocument();
    expect(screen.getByTestId("btn-fechar-historico-x")).toHaveAccessibleName("Fechar histórico");
    expect(screen.getByTestId("btn-fechar-historico")).toHaveTextContent("Fechar");
  });

  it("mostra a tabela com Data, Alteração e Responsável", () => {
    renderizar();

    const cabecalhos = screen.getAllByRole("columnheader").map((th) => th.textContent);
    expect(cabecalhos).toEqual(["Data", "Alteração", "Responsável"]);
  });

  it("mostra as alterações na ordem recebida, com data, detalhe e responsável", () => {
    renderizar();

    const linhas = screen.getAllByRole("row").slice(1);
    expect(linhas).toHaveLength(3);

    const [primeira, segunda, terceira] = linhas.map((linha) => within(linha).getAllByRole("cell"));
    expect(primeira[0]).toHaveTextContent("28/10/2026");
    expect(primeira[1]).toHaveTextContent("Alteração de nome");
    expect(within(primeira[1]).getByTestId("detalhe-alteracao")).toHaveTextContent(
      "Ana Paula de Oliveira"
    );
    expect(primeira[2]).toHaveTextContent("Maria Antônia Herrera");

    expect(segunda[0]).toHaveTextContent("06/08/2026");
    expect(segunda[1]).toHaveTextContent("15/08/2026 a 29/08/2026");

    expect(terceira[1]).toHaveTextContent("Alteração do cabeçalho para laudas");
    expect(within(terceira[1]).queryByTestId("detalhe-alteracao")).not.toBeInTheDocument();
    expect(terceira[2]).toHaveTextContent("-");
  });

  it("sem alterações, avisa que não há registros", () => {
    mockHistorico({ data: [] });
    renderizar();

    expect(screen.getByText("Nenhuma alteração registrada.")).toBeInTheDocument();
  });

  it("enquanto carrega, mostra o carregamento da tabela", () => {
    mockHistorico({ isLoading: true });
    renderizar();

    expect(document.querySelector(".ant-spin")).toBeInTheDocument();
  });

  it("com erro, mostra a mensagem no lugar da tabela", () => {
    mockHistorico({ isError: true });
    renderizar();

    expect(screen.getByTestId("erro-historico")).toHaveTextContent(
      "Não conseguimos carregar o histórico. Por favor, tente novamente."
    );
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
  });

  it.each(["btn-fechar-historico", "btn-fechar-historico-x"])("%s fecha o painel", (testId) => {
    renderizar();

    fireEvent.click(screen.getByTestId(testId));

    expect(onOpenChange).toHaveBeenCalledWith(false);
  });
});
