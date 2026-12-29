"use server";

import axios from "axios";
import { cookies } from "next/headers";

import { toAxiosError } from "@/lib/axios-error";
import type {
  AlteracaoRemetente,
  EditarRemetentePayload,
  Remetente,
} from "@/types/gestao";
import { fetchWithClient } from "./http";

const URL_REMETENTES = "/gestao/remetentes/";

type ResultadoDaBusca<T> =
  | { success: true; data: T }
  | { success: false; error: string };

export type ErrosCamposRemetente = Partial<
  Record<keyof EditarRemetentePayload, string>
>;

export type EditarRemetenteResult =
  | { success: true; data: Remetente }
  | {
      success: false;
      error: string;
      /** Erros de validação do backend (400), um por campo. */
      errosCampos?: ErrosCamposRemetente;
    };

export const fetchRemetentesAction = async (): Promise<
  ResultadoDaBusca<Remetente[]>
> =>
  fetchWithClient<Remetente[]>(
    URL_REMETENTES,
    {},
    "Erro ao buscar os remetentes"
  );

export const fetchRemetenteByIdAction = async (
  id: number
): Promise<ResultadoDaBusca<Remetente>> =>
  fetchWithClient<Remetente>(
    `${URL_REMETENTES}${id}/`,
    {},
    "Erro ao buscar o remetente"
  );

export const fetchHistoricoRemetenteAction = async (
  id: number
): Promise<ResultadoDaBusca<AlteracaoRemetente[]>> =>
  fetchWithClient<AlteracaoRemetente[]>(
    `${URL_REMETENTES}${id}/historico/`,
    {},
    "Erro ao buscar o histórico do remetente"
  );

function extrairErrosCampos(data: unknown): ErrosCamposRemetente | undefined {
  if (!data || typeof data !== "object") return undefined;

  const erros: ErrosCamposRemetente = {};
  for (const [campo, valor] of Object.entries(data)) {
    const mensagem = Array.isArray(valor) ? valor[0] : valor;
    if (typeof mensagem === "string" && mensagem) {
      erros[campo as keyof EditarRemetentePayload] = mensagem;
    }
  }

  return Object.keys(erros).length ? erros : undefined;
}

export const editarRemetenteAction = async (
  id: number,
  payload: EditarRemetentePayload
): Promise<EditarRemetenteResult> => {
  const API_URL = process.env.NEXT_PUBLIC_API_URL;
  const cookieStore = await cookies();
  const authToken = cookieStore.get("auth_token")?.value;

  try {
    const response = await axios.patch<Remetente>(
      `${API_URL}${URL_REMETENTES}${id}/`,
      payload,
      {
        headers: {
          "Content-Type": "application/json",
          ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
        },
      }
    );

    return { success: true, data: response.data };
  } catch (err) {
    const error = toAxiosError<Record<string, unknown>>(err);
    const errosCampos =
      error.response?.status === 400
        ? extrairErrosCampos(error.response.data)
        : undefined;

    return {
      success: false,
      error: error.message || "Erro ao editar o remetente",
      ...(errosCampos ? { errosCampos } : {}),
    };
  }
};
