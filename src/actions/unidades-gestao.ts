"use server";

import axios from "axios";
import { cookies } from "next/headers";

import { toAxiosError } from "@/lib/axios-error";
import type {
  OpcoesFiltroUnidades,
  UnidadeGestao,
  UnidadeGestaoCampos,
  UnidadesGestaoFiltros,
  UnidadesGestaoPaginada,
} from "@/types/gestao";

import { fetchWithClient } from "./http";

const URL_UNIDADES = "/gestao/unidades/";

export type ErrosCamposUnidade = Partial<Record<keyof UnidadeGestaoCampos, string>>;

export type SalvarUnidadeResult =
  | { success: true; data: UnidadeGestao }
  | {
      success: false;
      error: string;
      /** Erros de validação do backend (400), um por campo do formulário. */
      errosCampos?: ErrosCamposUnidade;
    };

const CAMPOS_UNIDADE: (keyof UnidadeGestaoCampos)[] = [
  "nome",
  "codigo_hierarquico",
  "dre",
  "tipo_ue",
  "codigo_ue",
  "distrito",
  "artigo",
  "observacoes",
  "codigo_hierarquico_ate_2018",
];

function primeiraMensagem(valor: unknown): string | undefined {
  if (typeof valor === "string") return valor || undefined;
  if (Array.isArray(valor)) {
    for (const item of valor) {
      const msg = primeiraMensagem(item);
      if (msg) return msg;
    }
    return undefined;
  }
  if (valor && typeof valor === "object") {
    return primeiraMensagem(Object.values(valor));
  }
  return undefined;
}

function extrairErrosCampos(data: unknown): ErrosCamposUnidade | undefined {
  if (!data || typeof data !== "object") return undefined;

  const erros: ErrosCamposUnidade = {};
  for (const campo of CAMPOS_UNIDADE) {
    const mensagem = primeiraMensagem((data as Record<string, unknown>)[campo]);
    if (mensagem) erros[campo] = mensagem;
  }

  return Object.keys(erros).length ? erros : undefined;
}

async function salvarUnidade(
  metodo: "post" | "patch",
  url: string,
  payload: Partial<UnidadeGestaoCampos>,
  mensagemPadrao: string
): Promise<SalvarUnidadeResult> {
  const API_URL = process.env.NEXT_PUBLIC_API_URL;
  const cookieStore = await cookies();
  const authToken = cookieStore.get("auth_token")?.value;

  try {
    const response = await axios[metodo]<UnidadeGestao>(`${API_URL}${url}`, payload, {
      headers: {
        "Content-Type": "application/json",
        ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
      },
    });

    return { success: true, data: response.data };
  } catch (err) {
    const error = toAxiosError<Record<string, unknown>>(err);
    const status = error.response?.status;
    const data = error.response?.data;

    if (status === 500) {
      return { success: false, error: "Erro interno no servidor" };
    }

    const errosCampos = status === 400 ? extrairErrosCampos(data) : undefined;
    const mensagem = (data && primeiraMensagem(data)) || error.message || mensagemPadrao;

    return { success: false, error: mensagem, ...(errosCampos ? { errosCampos } : {}) };
  }
}

export const fetchUnidadesGestaoAction = async (
  filtros: UnidadesGestaoFiltros,
  page?: number
) =>
  fetchWithClient<UnidadesGestaoPaginada>(
    URL_UNIDADES,
    { ...filtros, page: page ?? 1 },
    "Erro ao buscar as unidades"
  );

export const fetchOpcoesFiltroUnidadesAction = async () =>
  fetchWithClient<OpcoesFiltroUnidades>(
    `${URL_UNIDADES}opcoes-filtro/`,
    {},
    "Erro ao buscar as opções de filtro das unidades"
  );

export const fetchUnidadeGestaoByIdAction = async (id: number) =>
  fetchWithClient<UnidadeGestao>(`${URL_UNIDADES}${id}/`, {}, "Erro ao buscar a unidade");

export const criarUnidadeGestaoAction = async (
  payload: UnidadeGestaoCampos
): Promise<SalvarUnidadeResult> =>
  salvarUnidade("post", URL_UNIDADES, payload, "Erro ao cadastrar a unidade");

export const editarUnidadeGestaoAction = async (
  id: number,
  payload: Partial<UnidadeGestaoCampos>
): Promise<SalvarUnidadeResult> =>
  salvarUnidade("patch", `${URL_UNIDADES}${id}/`, payload, "Erro ao editar a unidade");
