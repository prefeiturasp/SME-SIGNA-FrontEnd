"use client";

import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import dayjs from "dayjs";

import {
  editarRemetenteAction,
  fetchRemetenteByIdAction,
  type EditarRemetenteResult,
  type ErrosCamposRemetente,
} from "@/actions/remetentes";
import FormSchemaRemetente, {
  type FormSchemaRemetenteData,
} from "@/components/dashboard/Gestao/FormRemetente/FormSchemaRemetente";
import { useAppNotification } from "@/components/providers/NotificationProvider";
import type { EditarRemetentePayload, Remetente } from "@/types/gestao";

export const URL_LISTAGEM_REMETENTES = "/pages/gestao/gestao-de-remetentes";

export const urlEdicaoRemetente = (id: number) =>
  `/pages/gestao/editar-remetente?id=${id}`;

export class ErroEditarRemetente extends Error {
  readonly errosCampos?: ErrosCamposRemetente;

  constructor(resultado: Extract<EditarRemetenteResult, { success: false }>) {
    super(resultado.error);
    this.name = "ErroEditarRemetente";
    this.errosCampos = resultado.errosCampos;
  }
}

export const defaultValuesRemetente: FormSchemaRemetenteData = {
  periodo: null,
  motivo: null,
  nome_assinante: "",
  cargo: "",
  orgao: "",
  descricao_introducao: "",
  setor_responsavel: "",
  cabecalho_laudas: "",
  cabecalho_laudas_2: "",
  cabecalho_folhas_info: "",
  cabecalho_oficios: "",
  rodape_oficios: "",
};

/**
 * Dados atuais do remetente; o período e o motivo começam vazios (tempo
 * indeterminado).
 */
export const remetenteParaFormulario = (
  remetente: Remetente
): FormSchemaRemetenteData => ({
  periodo: null,
  motivo: null,
  nome_assinante: remetente.nome_assinante ?? "",
  cargo: remetente.cargo ?? "",
  orgao: remetente.orgao ?? "",
  descricao_introducao: remetente.descricao_introducao ?? "",
  setor_responsavel: remetente.setor_responsavel ?? "",
  cabecalho_laudas: remetente.cabecalho_laudas ?? "",
  cabecalho_laudas_2: remetente.cabecalho_laudas_2 ?? "",
  cabecalho_folhas_info: remetente.cabecalho_folhas_info ?? "",
  cabecalho_oficios: remetente.cabecalho_oficios ?? "",
  rodape_oficios: remetente.rodape_oficios ?? "",
});

const paraDataApi = (data?: Date) =>
  data ? dayjs(data).format("YYYY-MM-DD") : null;

export const formularioParaPayload = ({
  periodo,
  motivo,
  ...campos
}: FormSchemaRemetenteData): EditarRemetentePayload => ({
  ...campos,
  data_inicio: paraDataApi(periodo?.from),
  data_fim: paraDataApi(periodo?.to),
  motivo: motivo ? Number(motivo) : null,
});

/** Converte um `id` da query string em número válido ou `null`. */
export const parseIdRemetente = (id: string | null): number | null => {
  if (!id) return null;
  const numero = Number(id);
  return Number.isInteger(numero) && numero > 0 ? numero : null;
};

export function useBuscarRemetenteById(id: number | null) {
  return useQuery({
    queryKey: ["get-remetente-by-id", id],
    queryFn: async () => {
      const response = await fetchRemetenteByIdAction(id as number);
      if (!response.success) throw new Error(response.error);
      return response.data;
    },
    refetchOnWindowFocus: false,
    staleTime: 0,
    gcTime: 0,
    enabled: !!id,
  });
}

export function useSalvarRemetente() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      id,
      payload,
    }: {
      id: number;
      payload: EditarRemetentePayload;
    }) => {
      const response = await editarRemetenteAction(id, payload);
      if (response.success) return response.data;
      throw new ErroEditarRemetente(response);
    },
    // A listagem precisa refletir os dados atualizados.
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ["get-remetentes"] }),
  });
}

const MENSAGEM_ERRO_SALVAR =
  "Não conseguimos salvar as alterações. Por favor, tente novamente.";

export function useEditarRemetente(id: number | null) {
  const router = useRouter();
  const notification = useAppNotification();
  const salvar = useSalvarRemetente();

  const {
    data: remetente,
    isLoading: isLoadingRemetente,
    isError: isErrorRemetente,
  } = useBuscarRemetenteById(id);

  const form = useForm<FormSchemaRemetenteData>({
    resolver: zodResolver(FormSchemaRemetente),
    defaultValues: { ...defaultValuesRemetente },
    mode: "onChange",
  });

  useEffect(() => {
    if (remetente) form.reset(remetenteParaFormulario(remetente));
  }, [remetente, form]);

  useEffect(() => {
    if (isErrorRemetente) {
      notification.error({
        title: "Erro!",
        description:
          "Não conseguimos carregar o remetente. Por favor, tente novamente.",
        clearPrevious: true,
      });
    }
  }, [isErrorRemetente, notification]);

  const onSubmitForm = async (values: FormSchemaRemetenteData) => {
    if (!id) return;

    try {
      await salvar.mutateAsync({ id, payload: formularioParaPayload(values) });

      notification.success({
        title: "Tudo certo por aqui!",
        description: "As alterações foram salvas.",
      });
      router.push(URL_LISTAGEM_REMETENTES);
    } catch (error) {
      if (error instanceof ErroEditarRemetente && error.errosCampos) {
        for (const [campo, mensagem] of Object.entries(error.errosCampos)) {
          const nome =
            campo === "data_inicio" || campo === "data_fim" ? "periodo" : campo;
          form.setError(nome as keyof FormSchemaRemetenteData, {
            type: "server",
            message: mensagem,
          });
        }
      }

      notification.error({
        title: "Erro!",
        description: MENSAGEM_ERRO_SALVAR,
        clearPrevious: true,
      });
    }
  };

  return {
    form,
    remetente,
    onSubmitForm,
    isLoadingRemetente,
    isPending: salvar.isPending,
  };
}
