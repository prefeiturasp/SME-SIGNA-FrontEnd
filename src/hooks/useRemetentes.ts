import { useQuery } from "@tanstack/react-query";
import { fetchRemetentesAction } from "@/actions/remetentes";

export function useRemetentes() {
  return useQuery({
    queryKey: ["get-remetentes"],
    queryFn: async () => {
      const response = await fetchRemetentesAction();
      if (!response.success) throw new Error(response.error);
      return response.data;
    },
    refetchOnWindowFocus: false,
  });
}
