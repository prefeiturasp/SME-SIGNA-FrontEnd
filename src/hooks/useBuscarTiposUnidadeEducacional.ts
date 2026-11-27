import { useQuery } from "@tanstack/react-query";
import { fetchTiposUnidadeEducacionalAction } from "@/actions/cargos-base";

export const CHAVE_TIPOS_UNIDADE_EDUCACIONAL = "get-tipos-unidade-educacional";

export function useBuscarTiposUnidadeEducacional() {
  return useQuery({
    queryKey: [CHAVE_TIPOS_UNIDADE_EDUCACIONAL],
    queryFn: async () => {
      const response = await fetchTiposUnidadeEducacionalAction();
      if (!response.success) {
        throw new Error(response.error);
      }
      return response.data;
    },
    refetchOnWindowFocus: false,
  });
}
