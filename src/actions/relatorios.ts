"use server";

import { fetchWithClient, postWithClient } from "@/actions/http";
import {
  CargoRelatorio,
  OpcaoRelatorio,
  RelatorioFiltrosParams,
  RelatorioRegistro,
  TipoConsultaRelatorio,
} from "@/types/relatorio";
import { ENDPOINTS_RELATORIO, endpointRelatorio } from "@/utils/relatorios/relatorio";

/**
 * Registros do relatório de designações ou de cessações conforme os filtros.
 * Vai por POST: com muitas DREs/unidades os filtros não cabem na URL (414).
 */
export async function fetchRelatorioAction(
  tipo: TipoConsultaRelatorio,
  filtros: RelatorioFiltrosParams
) {
  return postWithClient<RelatorioRegistro[]>(
    endpointRelatorio(tipo),
    filtros,
    "Erro ao gerar o relatório"
  );
}

/** Opções do filtro "Cargo": cargos usados em designações, ativos e inativos. */
export async function fetchCargosRelatorioAction() {
  return fetchWithClient<CargoRelatorio[]>(
    ENDPOINTS_RELATORIO.cargos,
    {},
    "Erro ao buscar os cargos"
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
