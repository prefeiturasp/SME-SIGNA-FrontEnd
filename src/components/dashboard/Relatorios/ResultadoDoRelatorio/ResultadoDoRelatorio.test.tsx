import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import ResultadoDoRelatorio from "./ResultadoDoRelatorio";
import { StatusAtosAdministrativos } from "@/types/designacao";
import { RelatorioRegistro } from "@/types/relatorio";
import { COLUNAS_RELATORIO_PADRAO } from "@/utils/relatorios/relatorio";

// A tabela com cabeçalho fixo (sticky) usa ResizeObserver, que o jsdom não implementa.
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
} as unknown as typeof ResizeObserver;

const registro: RelatorioRegistro = {
  id: 1,
  dre: "DRE Butantã",
  tipo_unidade: "CEI INDIR",
  unidade_educacional: "EMEF BRASIL-JAPÃO",
  codigo_ue: "094765",
  nome_substituto: "Tatiane Cristina Marques",
  rf_substituto: "1234567",
  nome_titular: "José Victor Ferreira",
  rf_titular: "7654321",
  cargo_codigo: 3360,
  cargo: "Diretor de Escola",
  doc: null,
  situacao_doc: StatusAtosAdministrativos.NAO_PUBLICADO,
  situacao_doc_display: "Aguardando publicação",
  numero_portaria: 12,
  ano_portaria: "2026",
  numero_sei: "1234.5678/9012345-6",
  data_inicio: "2026-03-01",
  data_fim: null,
  tipo_impedimento: "Férias",
  provimento_cargo: null,
};

const cessacao: RelatorioRegistro = {
  ...registro,
  id: 2,
  designacao_id: 1,
  data_cessacao: "2026-05-20",
  remocao: true,
};

const renderResultado = (props: Partial<React.ComponentProps<typeof ResultadoDoRelatorio>> = {}) => {
  const handlers = { onChangeColunas: vi.fn(), onExportar: vi.fn() };
  render(
    <ResultadoDoRelatorio
      data={null}
      tipo={props.tipo ?? (props.data ? "DESIGNACAO" : null)}
      isLoading={false}
      exportando={false}
      colunasVisiveis={COLUNAS_RELATORIO_PADRAO}
      {...handlers}
      {...props}
    />
  );
  return handlers;
};

describe("ResultadoDoRelatorio", () => {
  it("exibe o estado vazio e desabilita as ações antes de gerar o relatório", () => {
    renderResultado();

    expect(screen.getByTestId("relatorio-vazio")).toBeInTheDocument();
    expect(screen.getByText("Gere um relatório")).toBeInTheDocument();
    expect(screen.getByTestId("btn-exportar-excel")).toBeDisabled();
    expect(screen.getByTestId("btn-configurar-exibicao")).toBeDisabled();
  });

  it("renderiza a tabela formatando status e datas", () => {
    renderResultado({ data: [registro] });

    expect(screen.queryByTestId("relatorio-vazio")).not.toBeInTheDocument();
    expect(screen.getByText("Tatiane Cristina Marques")).toBeInTheDocument();
    expect(screen.getByText("Aguardando publicação")).toBeInTheDocument();
    expect(screen.getByText("01/03/2026")).toBeInTheDocument();
    expect(screen.getByTestId("btn-exportar-excel")).toBeEnabled();
    expect(screen.getByTestId("btn-configurar-exibicao")).toBeEnabled();
  });

  it("exibe as colunas de cessação só no relatório de cessações", () => {
    renderResultado({ data: [cessacao], tipo: "CESSACAO" });

    expect(screen.getAllByText("Data da cessação").length).toBeGreaterThan(0);
    expect(screen.getByText("20/05/2026")).toBeInTheDocument();
    expect(screen.getByText("Sim")).toBeInTheDocument();
  });

  it("oculta as colunas de cessação no relatório de designações", () => {
    renderResultado({ data: [registro], tipo: "DESIGNACAO" });

    expect(screen.queryByText("Data da cessação")).not.toBeInTheDocument();
    expect(screen.queryByText("Cessação por remoção")).not.toBeInTheDocument();
  });

  it("exibe só as colunas visíveis", () => {
    renderResultado({ data: [registro], colunasVisiveis: ["dre", "nome_titular"] });

    expect(screen.getByText("José Victor Ferreira")).toBeInTheDocument();
    expect(screen.queryByText("Tatiane Cristina Marques")).not.toBeInTheDocument();
  });

  it("exibe a mensagem de busca sem dados e desabilita as ações", () => {
    renderResultado({ data: [] });

    expect(screen.getByTestId("relatorio-sem-dados")).toBeInTheDocument();
    expect(screen.getByText("Não encontramos dados para esta busca")).toBeInTheDocument();
    expect(
      screen.getByText("Experimente remover alguns filtros ou selecionar outros critérios de busca.")
    ).toBeInTheDocument();
    expect(screen.queryByTestId("tabela-relatorio")).not.toBeInTheDocument();
    expect(screen.queryByTestId("relatorio-vazio")).not.toBeInTheDocument();
    expect(screen.getByTestId("btn-exportar-excel")).toBeDisabled();
    expect(screen.getByTestId("btn-configurar-exibicao")).toBeDisabled();
  });

  it("chama onExportar ao clicar em exportar", () => {
    const { onExportar } = renderResultado({ data: [registro] });

    fireEvent.click(screen.getByTestId("btn-exportar-excel"));
    expect(onExportar).toHaveBeenCalledTimes(1);
  });

  it("marca uma coluna em Configurar exibição", async () => {
    const { onChangeColunas } = renderResultado({ data: [registro], colunasVisiveis: ["nome_titular"] });

    fireEvent.click(screen.getByTestId("btn-configurar-exibicao"));
    fireEvent.click(await screen.findByLabelText("DRE"));

    expect(onChangeColunas).toHaveBeenCalledWith(["nome_titular", "dre"]);
  });
});
