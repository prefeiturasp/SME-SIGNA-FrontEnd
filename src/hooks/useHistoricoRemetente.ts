"use client";

import { useQuery } from "@tanstack/react-query";

import { fetchHistoricoRemetenteAction } from "@/actions/remetentes";

/**
 * Histórico de alterações do remetente. Só busca com o painel aberto e
 * busca de novo a cada abertura, para refletir as últimas edições.
 */
export function useHistoricoRemetente(id: number | null, aberto: boolean) {
  return useQuery({
    queryKey: ["get-historico-remetente", id],
    queryFn: async () => {
      const response = await fetchHistoricoRemetenteAction(id as number);
      if (!response.success) throw new Error(response.error);
      return response.data;
    },
    enabled: !!id && aberto,
    refetchOnWindowFocus: false,
    staleTime: 0,
    gcTime: 0,
  });
}
