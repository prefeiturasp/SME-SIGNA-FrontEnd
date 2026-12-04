import { useQuery } from "@tanstack/react-query";
import { fetchOpcoesFiltroUnidadesAction } from "@/actions/unidades-gestao";

export const CHAVE_OPCOES_FILTRO_UNIDADES = "get-opcoes-filtro-unidades";

/** DREs e tipos de UE cadastrados, para as opções dos filtros de unidades. */
export function useBuscarOpcoesFiltroUnidades() {
  return useQuery({
    queryKey: [CHAVE_OPCOES_FILTRO_UNIDADES],
    queryFn: async () => {
      const response = await fetchOpcoesFiltroUnidadesAction();
      if (!response.success) {
        throw new Error(response.error);
      }
      return response.data;
    },
    refetchOnWindowFocus: false,
  });
}
