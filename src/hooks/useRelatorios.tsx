import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { fetchRelatorioAction } from "@/actions/relatorios";
import schemaFiltroDeRelatorios, {
  SchemaFiltroDeRelatoriosData,
} from "@/components/dashboard/Relatorios/FiltroDeRelatorios/schemaFiltroDeRelatorios";
import {
  ConfiguracaoDeExibicao,
  RelatorioFiltrosForm,
  RelatorioFiltrosParams,
  RelatorioRegistro,
  TipoConsultaRelatorio,
} from "@/types/relatorio";
import {
  CONFIGURACAO_DE_EXIBICAO_PADRAO,
  FILTROS_RELATORIO_PADRAO,
  colunasDoTipo,
  montarParamsRelatorio,
} from "@/utils/relatorios/relatorio";
import { exportarRelatorio } from "@/utils/export/exportarRelatorio";
import { useAppNotification } from "@/components/providers/NotificationProvider";

export const MENSAGEM_ERRO_EXPORTAR = "Não conseguimos baixar o relatório. Por favor, tente novamente.";

export function useRelatorios() {
  const notification = useAppNotification();
  const [isPending, startTransition] = useTransition();
  const [exportando, setExportando] = useState(false);
  const [resultado, setResultado] = useState<RelatorioRegistro[] | null>(null);
  // Filtros usados no último relatório gerado: a exportação usa estes,
  // e não o que estiver no formulário depois.
  const [filtrosGerados, setFiltrosGerados] = useState<{
    tipo: TipoConsultaRelatorio;
    params: RelatorioFiltrosParams;
  } | null>(null);
  const [configuracao, setConfiguracao] = useState<ConfiguracaoDeExibicao>(CONFIGURACAO_DE_EXIBICAO_PADRAO);

  const filterForm = useForm<SchemaFiltroDeRelatoriosData>({
    resolver: zodResolver(schemaFiltroDeRelatorios),
    defaultValues: FILTROS_RELATORIO_PADRAO,
    mode: "onChange",
  });

  const gerarRelatorio = (values: RelatorioFiltrosForm) => {
    const params = montarParamsRelatorio(values);

    startTransition(async () => {
      const response = await fetchRelatorioAction(values.tipo, params);

      if (!response.success) {
        notification.error({ title: "Erro ao gerar relatório", description: response.error });
        return;
      }

      setResultado(response.data);
      setFiltrosGerados({ tipo: values.tipo, params });
    });
  };

  const onSubmitFilterForm = (values: SchemaFiltroDeRelatoriosData) => {
    gerarRelatorio(values as RelatorioFiltrosForm);
  };

  const limparResultado = () => {
    setResultado(null);
    setFiltrosGerados(null);
  };

  const handleClear = () => {
    // Mantém o tipo de consulta (aba) selecionado.
    filterForm.reset({ ...FILTROS_RELATORIO_PADRAO, tipo: filterForm.getValues("tipo") });
    limparResultado();
  };

  const handleTrocarTipo = (tipo: RelatorioFiltrosForm["tipo"]) => {
    filterForm.setValue("tipo", tipo);
    // O campo só existe na consulta de cessação.
    filterForm.setValue("cessacao_por_remocao", []);
    limparResultado();
  };

  const handleExportar = async () => {
    if (!filtrosGerados) return;

    setExportando(true);
    const { tipo, params } = filtrosGerados;
    const colunasDisponiveis = new Set(colunasDoTipo(tipo).map(({ key }) => key));
    const result = await exportarRelatorio({
      tipo,
      ...params,
      colunas: configuracao.colunas.filter((coluna) => colunasDisponiveis.has(coluna)),
    });
    setExportando(false);

    if (!result.success) {
      console.error(result.error);
      notification.error({ title: "Erro!", description: MENSAGEM_ERRO_EXPORTAR });
      return;
    }

    notification.success({ title: "Tudo certo por aqui!", description: "O relatório foi baixado." });
  };

  return {
    filterForm,
    onSubmitFilterForm,
    handleClear,
    handleTrocarTipo,
    handleExportar,
    resultado,
    relatorioGerado: resultado !== null,
    /** Tipo do relatório exibido (define as colunas disponíveis). */
    tipoGerado: filtrosGerados?.tipo ?? null,
    isPending,
    exportando,
    configuracao,
    aplicarConfiguracao: setConfiguracao,
  };
}
