import { useMutation, useQuery } from "@tanstack/react-query";
import { getImpedimentosAction } from "@/actions/tipos-impedimentos";

export function useFetchImpedimentos() {
  return useMutation({
    mutationFn: async () => {
      const response = await getImpedimentosAction();

      if (!response.success) {
        throw new Error(
          response.error || "Erro ao buscar tipos de impedimento"
        );
      }

      return response.data;
    },
  });
}

/** Lista de impedimentos, carregada uma vez e reaproveitada entre telas. */
export function useImpedimentos() {
  return useQuery({
    queryKey: ["impedimentos"],
    queryFn: async () => {
      const response = await getImpedimentosAction();

      if (!response.success) {
        throw new Error(
          response.error || "Erro ao buscar tipos de impedimento"
        );
      }

      return response.data;
    },
    staleTime: Infinity,
    refetchOnWindowFocus: false,
  });
}
