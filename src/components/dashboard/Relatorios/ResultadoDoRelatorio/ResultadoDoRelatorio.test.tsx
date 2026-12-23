import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import ResultadoDoRelatorio from "./ResultadoDoRelatorio";
import { StatusAtosAdministrativos } from "@/types/designacao";
import { ColunaRelatorio, RelatorioRegistro } from "@/types/relatorio";
import {
  COLUNAS_RELATORIO,
  CONFIGURACAO_DE_EXIBICAO_PADRAO,
} from "@/utils/relatorios/relatorio";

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

const TODAS_AS_COLUNAS = COLUNAS_RELATORIO.map(({ key }) => key);

const comColunas = (colunas: ColunaRelatorio[]) => ({ colunas, agruparPor: null });

const renderResultado = (props: Partial<React.ComponentProps<typeof ResultadoDoRelatorio>> = {}) => {
  const handlers = { onAplicarConfiguracao: vi.fn(), onExportar: vi.fn() };
  render(
    <ResultadoDoRelatorio
      data={null}
      tipo={props.tipo ?? (props.data ? "DESIGNACAO" : null)}
      isLoading={false}
      exportando={false}
      configuracao={CONFIGURACAO_DE_EXIBICAO_PADRAO}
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
    expect(screen.getByTestId("btn-configurar-exibicao")).toBeEnabled();
  });

  it("exibe as colunas de cessação só no relatório de cessações", () => {
    renderResultado({ data: [cessacao], tipo: "CESSACAO", configuracao: comColunas(TODAS_AS_COLUNAS) });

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
    renderResultado({ data: [registro], configuracao: comColunas(["dre", "nome_titular"]) });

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

  it("mantém a exportação desabilitada mesmo com registros, até o backend ter o endpoint", () => {
    const { onExportar } = renderResultado({ data: [registro] });

    const botao = screen.getByTestId("btn-exportar-excel");
    expect(botao).toBeDisabled();
    fireEvent.click(botao);
    expect(onExportar).not.toHaveBeenCalled();
  });

  it("abre o modal com as colunas obrigatórias travadas e o aplicar desabilitado", async () => {
    renderResultado({ data: [registro] });

    fireEvent.click(screen.getByTestId("btn-configurar-exibicao"));

    expect(await screen.findByText("Configuração de exibição")).toBeInTheDocument();
    expect(screen.getByLabelText("DRE")).toBeDisabled();
    expect(screen.getByLabelText("DRE")).toBeChecked();
    expect(screen.getByLabelText("Tipo de impedimento")).toBeEnabled();
    expect(screen.getByLabelText("Tipo de impedimento")).not.toBeChecked();
    expect(screen.queryByLabelText("Cessação por remoção")).not.toBeInTheDocument();
    expect(screen.getByTestId("btn-aplicar-configuracao")).toBeDisabled();
  });

  it("aplica a coluna opcional marcada e fecha o modal", async () => {
    const { onAplicarConfiguracao } = renderResultado({ data: [registro] });

    fireEvent.click(screen.getByTestId("btn-configurar-exibicao"));
    fireEvent.click(await screen.findByLabelText("Tipo de impedimento"));
    fireEvent.click(screen.getByTestId("btn-aplicar-configuracao"));

    expect(onAplicarConfiguracao).toHaveBeenCalledWith({
      ...CONFIGURACAO_DE_EXIBICAO_PADRAO,
      colunas: [...CONFIGURACAO_DE_EXIBICAO_PADRAO.colunas, "tipo_impedimento"],
    });
    await waitFor(() => expect(screen.queryByText("Configuração de exibição")).not.toBeInTheDocument());
  });

  it("descarta as alterações ao cancelar", async () => {
    const { onAplicarConfiguracao } = renderResultado({ data: [registro] });

    fireEvent.click(screen.getByTestId("btn-configurar-exibicao"));
    fireEvent.click(await screen.findByLabelText("Tipo de impedimento"));
    fireEvent.click(screen.getByTestId("btn-cancelar-configuracao"));
    await waitFor(() => expect(screen.queryByText("Configuração de exibição")).not.toBeInTheDocument());

    fireEvent.click(screen.getByTestId("btn-configurar-exibicao"));

    expect(await screen.findByLabelText("Tipo de impedimento")).not.toBeChecked();
    expect(onAplicarConfiguracao).not.toHaveBeenCalled();
  });

  it("mostra a remoção como opcional no relatório de cessações", async () => {
    renderResultado({ data: [cessacao], tipo: "CESSACAO" });

    fireEvent.click(screen.getByTestId("btn-configurar-exibicao"));

    expect(await screen.findByLabelText("Cessação por remoção")).toBeEnabled();
    expect(screen.getByLabelText("Data da cessação")).toBeDisabled();
  });

  it("usa o rótulo do status quando o backend não envia o display", () => {
    renderResultado({
      data: [
        { ...registro, situacao_doc: StatusAtosAdministrativos.PUBLICADO, situacao_doc_display: null },
        { ...registro, id: 3, situacao_doc: "OUTRO" as StatusAtosAdministrativos, situacao_doc_display: null },
      ],
    });

    expect(screen.getByText("Publicado")).toBeInTheDocument();
    expect(screen.getByText("OUTRO")).toBeInTheDocument();
  });

  it("exibe 'Não' para cessação que não foi por remoção", () => {
    renderResultado({
      data: [{ ...cessacao, remocao: false }],
      tipo: "CESSACAO",
      configuracao: comColunas(TODAS_AS_COLUNAS),
    });

    expect(screen.getByText("Não")).toBeInTheDocument();
  });

  it("usa as colunas de designação quando o tipo não foi informado", () => {
    render(
      <ResultadoDoRelatorio
        data={[registro]}
        tipo={null}
        isLoading={false}
        exportando={false}
        configuracao={CONFIGURACAO_DE_EXIBICAO_PADRAO}
        onAplicarConfiguracao={vi.fn()}
        onExportar={vi.fn()}
      />
    );

    expect(screen.getByTestId("tabela-relatorio")).toBeInTheDocument();
    expect(screen.queryByText("Data da cessação")).not.toBeInTheDocument();
  });

  it("desabilita a exportação enquanto exporta", () => {
    renderResultado({ data: [registro], exportando: true });

    const botao = screen.getByTestId("btn-exportar-excel");
    expect(botao).toBeDisabled();
    expect(botao.querySelector(".animate-spin")).toBeInTheDocument();
  });

  it.each([
    ["relatorio-vazio", null],
    ["relatorio-sem-dados", []],
  ] as const)("exibe o carregamento no estado %s", (testId, data) => {
    renderResultado({ data: data as RelatorioRegistro[] | null, isLoading: true });

    expect(screen.getByTestId(testId).querySelector(".animate-spin")).toBeInTheDocument();
  });
});
