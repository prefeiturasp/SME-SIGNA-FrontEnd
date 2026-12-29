import { useMemo } from "react";
import { useQueries, useQuery } from "@tanstack/react-query";
import { getUEs } from "@/actions/unidades";
import { getImpedimentosAction } from "@/actions/tipos-impedimentos";
import { fetchCargosRelatorioAction, fetchTitulosProvimentoAction } from "@/actions/relatorios";
import { useFetchDREs } from "@/hooks/useUnidades";
import { useBuscarTiposUnidadeEducacional } from "@/hooks/useBuscarTiposUnidadeEducacional";
import { OpcaoRelatorio } from "@/types/relatorio";

type DRE = { codigoDRE: string; nomeDRE: string; siglaDRE: string };
type UE = { codigoEscola: string; nomeEscola: string; siglaTipoEscola: string };

export const CHAVE_IMPEDIMENTOS_RELATORIO = "relatorio-tipos-impedimento";
export const CHAVE_TITULOS_PROVIMENTO = "relatorio-titulos-provimento";
export const CHAVE_CARGOS_RELATORIO = "relatorio-cargos";

const CINCO_MINUTOS = 5 * 60 * 1000;

const ordenarPorLabel = (a: OpcaoRelatorio, b: OpcaoRelatorio) =>
  a.label.localeCompare(b.label, "pt-BR");

// Função estável: o `combine` só roda de novo quando as queries mudam.
const combinarUes = (resultados: { data?: unknown; isLoading: boolean }[]) => {
  const unicas = new Map<string, OpcaoRelatorio>();
  resultados.forEach(({ data }) =>
    ((data ?? []) as UE[]).forEach((ue) =>
      unicas.set(ue.codigoEscola, {
        value: ue.codigoEscola,
        label: `${ue.siglaTipoEscola} ${ue.nomeEscola}`.trim(),
      })
    )
  );
  return {
    opcoes: [...unicas.values()].sort(ordenarPorLabel),
    isLoading: resultados.some((resultado) => resultado.isLoading),
  };
};

/**
 * Opções dos selects da tela de relatórios. As unidades educacionais são
 * buscadas para cada DRE selecionada e exibidas juntas.
 */
export function useOpcoesFiltroRelatorio(codigosDre: string[]) {
  // Só as DREs atuais, usadas na designação.
  const dres = useFetchDREs("designacao");
  const tiposUnidade = useBuscarTiposUnidadeEducacional();

  // Endpoint próprio do relatório: traz também os cargos inativos.
  const cargos = useQuery({
    queryKey: [CHAVE_CARGOS_RELATORIO],
    queryFn: async () => {
      const response = await fetchCargosRelatorioAction();
      if (!response.success) throw new Error(response.error);
      return response.data;
    },
    staleTime: CINCO_MINUTOS,
    refetchOnWindowFocus: false,
  });

  const impedimentos = useQuery({
    queryKey: [CHAVE_IMPEDIMENTOS_RELATORIO],
    queryFn: async () => {
      const response = await getImpedimentosAction();
      if (!response.success) throw new Error(response.error);
      return response.data;
    },
    staleTime: CINCO_MINUTOS,
    refetchOnWindowFocus: false,
  });

  const titulos = useQuery({
    queryKey: [CHAVE_TITULOS_PROVIMENTO],
    queryFn: async () => {
      const response = await fetchTitulosProvimentoAction();
      if (!response.success) throw new Error(response.error);
      return response.data;
    },
    staleTime: CINCO_MINUTOS,
    retry: false,
    refetchOnWindowFocus: false,
    // A aplicação ainda não tem o título para provimento do cargo e o endpoint
    // não existe no backend. Habilitar quando o título for cadastrado.
    enabled: false,
  });

  const ues = useQueries({
    queries: codigosDre.map((dre) => ({
      queryKey: ["get-ues", dre, null],
      queryFn: () => getUEs(dre),
      refetchOnWindowFocus: false,
    })),
    combine: combinarUes,
  });

  const opcoesDre = useMemo<OpcaoRelatorio[]>(
    () =>
      ((dres.data ?? []) as DRE[]).map((dre) => ({
        value: dre.codigoDRE,
        label: `${dre.siglaDRE} - ${dre.nomeDRE}`,
        tagLabel: dre.siglaDRE,
      })),
    [dres.data]
  );

  const opcoesTipoUnidade = useMemo<OpcaoRelatorio[]>(
    () => (tiposUnidade.data ?? []).map((tipo) => ({ value: tipo.codigo, label: tipo.descricao })),
    [tiposUnidade.data]
  );

  const opcoesCargo = useMemo<OpcaoRelatorio[]>(
    () =>
      (cargos.data ?? [])
        .map((cargo) => ({
          value: String(cargo.codigoCargo),
          label: cargo.nomeCargo,
          // Inativos aparecem na lista, mas não podem ser marcados.
          ...(!cargo.ativo && { disabled: true }),
        }))
        .sort(ordenarPorLabel),
    [cargos.data]
  );

  const opcoesImpedimento = useMemo<OpcaoRelatorio[]>(
    () =>
      (impedimentos.data ?? []).map((item) => ({ value: String(item.value), label: item.label })),
    [impedimentos.data]
  );

  return {
    opcoesDre,
    opcoesTipoUnidade,
    opcoesUe: ues.opcoes,
    opcoesCargo,
    opcoesImpedimento,
    opcoesTitulo: titulos.data ?? [],
    carregando: {
      dre: dres.isLoading,
      tipoUnidade: tiposUnidade.isLoading,
      cargo: cargos.isLoading,
      ue: ues.isLoading,
      impedimento: impedimentos.isLoading,
      titulo: titulos.isLoading,
    },
  };
}
