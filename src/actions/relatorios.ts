"use server";

import { fetchWithClient } from "@/actions/http";
import {
  OpcaoRelatorio,
  RelatorioFiltrosParams,
  RelatorioRegistro,
  TipoConsultaRelatorio,
} from "@/types/relatorio";
import { ENDPOINTS_RELATORIO, endpointRelatorio } from "@/utils/relatorios/relatorio";

/** Registros do relatório de designações ou de cessações conforme os filtros. */
export async function fetchRelatorioAction(
  tipo: TipoConsultaRelatorio,
  filtros: RelatorioFiltrosParams
) {
  return fetchWithClient<RelatorioRegistro[]>(
    endpointRelatorio(tipo),
    filtros,
    "Erro ao gerar o relatório"
  );
}

/** Opções do filtro "Título para provimento do cargo" (vêm do cadastro). */
export async function fetchTitulosProvimentoAction() {
  return fetchWithClient<OpcaoRelatorio[]>(
    ENDPOINTS_RELATORIO.titulos,
    {},
    "Erro ao buscar os títulos para provimento do cargo"
  );
}
