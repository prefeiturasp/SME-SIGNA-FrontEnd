"use server";

import axios from "axios";
import { cookies } from "next/headers";

import { ICargoType } from "@/types/cargos";
import { toAxiosError } from "@/lib/axios-error";

import { fetchWithClient } from "./http";
import { CargosBaseCriarEditar, CargosBaseResponse } from "@/types/gestao";
import {
  ErroCampoModulo,
  ModuloCargo,
  TipoUnidadeEducacional,
} from "@/types/modulo-cargo";
import {
  interpretarErrosModulo,
  mensagemErroModulo,
} from "@/utils/gestao/moduloCargo";

type CorpoErroCargoBase = {
  detail?: string;
  field?: string;
  codes?: Record<string, unknown>;
  [campo: string]: unknown;
};

export type SalvarCargoBaseResult =
  | { success: true; data: CargosBaseResponse }
  | {
      success: false;
      error: string;
      field?: string;
      /** Erros por campo do módulo (400), prontos para `form.setError`. */
      errosModulo?: ErroCampoModulo[];
    };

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

function montarResultadoErro(
  err: unknown,
  mensagemPadrao: string,
): Extract<SalvarCargoBaseResult, { success: false }> {
  const error = toAxiosError<CorpoErroCargoBase>(err);
  const status = error.response?.status;
  const data = error.response?.data;

  if (status === 500) {
    return { success: false, error: "Erro interno no servidor" };
  }

  const errosModulo = status === 400 ? interpretarErrosModulo(data) : null;
  if (errosModulo) {
    return {
      success: false,
      error: mensagemErroModulo(errosModulo),
      errosModulo,
    };
  }

  if (data?.detail) {
    return { success: false, error: data.detail, field: data.field };
  }

  const mensagem = data ? primeiraMensagem(data) : undefined;
  return {
    success: false,
    error: mensagem || error.message || mensagemPadrao,
  };
}

async function salvarCargoBase(
  metodo: "post" | "patch",
  url: string,
  payload: Partial<CargosBaseCriarEditar>,
  mensagemPadrao: string,
): Promise<SalvarCargoBaseResult> {
  const API_URL = process.env.NEXT_PUBLIC_API_URL;
  const cookieStore = await cookies();
  const authToken = cookieStore.get("auth_token")?.value;

  try {
    const response = await axios[metodo]<CargosBaseResponse>(
      `${API_URL}${url}`,
      payload,
      {
        headers: {
          "Content-Type": "application/json",
          ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
        },
      },
    );

    return { success: true, data: response.data };
  } catch (err) {
    return montarResultadoErro(err, mensagemPadrao);
  }
}

/**
 * Cadastra o cargo base com os passos 1, 2 e 3. O `modulo` é obrigatório:
 * cargo e módulo são gravados juntos no backend (se algo falhar, nada é
 * gravado). Em erro de validação do módulo, `errosModulo` traz os campos.
 */
export async function criarCargosBaseAction(
  payload: CargosBaseCriarEditar,
): Promise<SalvarCargoBaseResult> {
  return salvarCargoBase(
    "post",
    "/gestao/cargos-base/",
    payload,
    "Erro ao criar cargo base",
  );
}

/**
 * Edita o cargo base. O `modulo` é opcional: se enviado, substitui o módulo
 * inteiro (cada linha precisa vir completa); se omitido, o módulo atual é
 * mantido. Em erro de validação do módulo, `errosModulo` traz os campos.
 */
export async function editarCargosBaseAction(
  id: number,
  payload: Partial<CargosBaseCriarEditar>,
): Promise<SalvarCargoBaseResult> {
  return salvarCargoBase(
    "patch",
    `/gestao/cargos-base/${id}/`,
    payload,
    "Erro ao editar cargo base",
  );
}

export const fetchCargosBaseAction = async (
): Promise<
  | { success: true; data: ICargoType[] }
  | { success: false; error: string }
> => {
  return fetchWithClient<ICargoType[]>(
    `/gestao/cargos-eol/`,
    {},
    "Erro ao buscar as insubsistencias"
  );
};

/** Cargo base por id, já com o `modulo`. */
export async function fetchCargosBaseActionByIdAction(id: number) {
  return fetchWithClient<CargosBaseResponse>(
    `/gestao/cargos-base/${id}/`,
    {},
    "Erro ao buscar o cargo base"
  );
}

/** Só o módulo do cargo base, com todos os critérios presentes. */
export async function fetchModuloCargoBaseAction(id: number) {
  return fetchWithClient<ModuloCargo>(
    `/gestao/cargos-base/${id}/modulo/`,
    {},
    "Erro ao buscar o módulo do cargo"
  );
}

/** Opções do campo "Tipos de UE", em ordem alfabética. */
export async function fetchTiposUnidadeEducacionalAction() {
  return fetchWithClient<TipoUnidadeEducacional[]>(
    "/gestao/tipos-unidade-educacional/",
    {},
    "Erro ao buscar os tipos de unidade educacional"
  );
}
