"use server";

import type { Remetente } from "@/types/gestao";
import { fetchWithClient } from "./http";

type ResultadoDaBusca<T> =
  | { success: true; data: T }
  | { success: false; error: string };

export const fetchRemetentesAction = async (): Promise<
  ResultadoDaBusca<Remetente[]>
> =>
  fetchWithClient<Remetente[]>(
    "/gestao/remetentes/",
    {},
    "Erro ao buscar os remetentes"
  );
