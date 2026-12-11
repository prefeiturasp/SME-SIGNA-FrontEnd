"use client";

import { useEffect, useRef } from "react";
import { useForm, type UseFormReturn } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";

import { getDesignacaoUnidadeAction } from "@/actions/designacao-unidade";
import {
  criarUnidadeGestaoAction,
  editarUnidadeGestaoAction,
  fetchUnidadeGestaoByIdAction,
  type ErrosCamposUnidade,
  type SalvarUnidadeResult,
} from "@/actions/unidades-gestao";
import FormSchemaUnidade, {
  FormSchemaUnidadeData,
} from "@/components/dashboard/Gestao/FormUnidade/FormSchemaUnidade";
import { useAppNotification } from "@/components/providers/NotificationProvider";
import type { UnidadeGestao, UnidadeGestaoCampos } from "@/types/gestao";
import { dadosUnidadeDoEol, type DreEol, type UeEol } from "@/utils/gestao/unidadeEol";
import { CHAVE_OPCOES_FILTRO_UNIDADES, useBuscarOpcoesFiltroUnidades } from "./useBuscarOpcoesFiltroUnidades";
import { useFetchDREs, useFetchUEs } from "./useUnidades";

/** DRE e UE escolhidas no EOL (modal da listagem), vindas da query string. */
export interface OrigemEolUnidade {
  codigoDre: string;
  codigoUe: string;
}

export const URL_LISTAGEM_UNIDADES = "/pages/gestao/unidades";

export class ErroSalvarUnidade extends Error {
  readonly errosCampos?: ErrosCamposUnidade;

  constructor(resultado: Extract<SalvarUnidadeResult, { success: false }>) {
    super(resultado.error);
    this.name = "ErroSalvarUnidade";
    this.errosCampos = resultado.errosCampos;
  }
}

export function useBuscarUnidadeById(id: number) {
  return useQuery({
    queryKey: ["get-unidade-gestao-by-id", id],
    queryFn: async () => {
      const response = await fetchUnidadeGestaoByIdAction(id);
      if (!response.success) {
        throw new Error(response.error);
      }
      return response.data;
    },
    refetchOnWindowFocus: false,
    staleTime: 0,
    gcTime: 0,
    enabled: id > 0,
  });
}

/**
 * EH da UE no EOL. Usa o mesmo endpoint do passo 1 da designação, que é o
 * único que devolve o código hierárquico hoje.
 */
export function useBuscarCodigoHierarquicoEol(codigoUe: string) {
  return useQuery({
    queryKey: ["get-codigo-hierarquico-eol", codigoUe],
    queryFn: async () => {
      const response = await getDesignacaoUnidadeAction(codigoUe);
      if (!response.success) {
        throw new Error(response.error);
      }
      return response.data.codigo_hierarquico ?? "";
    },
    refetchOnWindowFocus: false,
    retry: false,
    enabled: !!codigoUe,
  });
}

/**
 * Preenche o cadastro com a DRE e a UE escolhidas no EOL, uma única vez,
 * assim que as listas do EOL e as opções já cadastradas chegam.
 */
export function usePreencherComEol(form: UseFormReturn<FormSchemaUnidadeData>, origem: OrigemEolUnidade | null) {
  const notification = useAppNotification();
  const codigoDre = origem?.codigoDre ?? "";
  const codigoUe = origem?.codigoUe ?? "";

  const { data: dres, isLoading: isLoadingDres } = useFetchDREs();
  const { data: ues, isLoading: isLoadingUes } = useFetchUEs(codigoDre);
  const { data: opcoes, isLoading: isLoadingOpcoes } = useBuscarOpcoesFiltroUnidades();
  const { data: codigoHierarquico, isLoading: isLoadingCodigoHierarquico } = useBuscarCodigoHierarquicoEol(codigoUe);

  const preenchido = useRef(false);
  const ehPreenchido = useRef(false);

  useEffect(() => {
    if (!origem || preenchido.current || !dres || !ues || isLoadingOpcoes) return;
    preenchido.current = true;

    const dre = (dres as DreEol[]).find((item) => String(item.codigoDRE) === codigoDre);
    const ue = (ues as UeEol[]).find((item) => String(item.codigoEscola) === codigoUe);

    if (!dre || !ue) {
      notification.error({
        title: "Erro!",
        description: "Não encontramos a unidade selecionada no EOL. Preencha os dados manualmente.",
        clearPrevious: true,
      });
      return;
    }

    const dados = dadosUnidadeDoEol(dre, ue, opcoes);
    for (const [campo, valor] of Object.entries(dados)) {
      form.setValue(campo as keyof FormSchemaUnidadeData, valor, {
        shouldDirty: true,
      });
    }
  }, [origem, dres, ues, opcoes, isLoadingOpcoes, codigoDre, codigoUe, form, notification]);

  useEffect(() => {
    // O campo fica bloqueado enquanto busca e depois de preenchido, então o
    // EH do EOL é a fonte da verdade.
    if (!codigoHierarquico || ehPreenchido.current) return;
    ehPreenchido.current = true;
    form.setValue("codigo_hierarquico", codigoHierarquico, {
      shouldDirty: true,
      shouldValidate: true,
    });
  }, [codigoHierarquico, form]);

  return {
    isLoadingEol: !!origem && (isLoadingDres || isLoadingUes || isLoadingOpcoes),
    isLoadingCodigoHierarquico: !!origem && isLoadingCodigoHierarquico,
    codigoHierarquicoDoEol: !!origem && !!codigoHierarquico,
  };
}

export const useSalvarUnidade = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, values }: { id: number | null; values: UnidadeGestaoCampos }) => {
      const response = id
        ? await editarUnidadeGestaoAction(id, values)
        : await criarUnidadeGestaoAction(values);

      if (response.success) {
        return response.data;
      }
      throw new ErroSalvarUnidade(response);
    },
    // Uma DRE ou um tipo de UE novo precisa aparecer nas opções do filtro.
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: [CHAVE_OPCOES_FILTRO_UNIDADES],
      });
    },
  });
};

export const defaultValuesUnidade: FormSchemaUnidadeData = {
  nome: "",
  codigo_hierarquico: "",
  dre: "",
  tipo_ue: "",
  codigo_ue: "",
  distrito: "",
  artigo: "" as FormSchemaUnidadeData["artigo"],
  observacoes: "",
  codigo_hierarquico_ate_2018: "",
};

export const unidadeParaFormulario = (unidade: UnidadeGestao): FormSchemaUnidadeData => ({
  nome: unidade.nome ?? "",
  codigo_hierarquico: unidade.codigo_hierarquico ?? "",
  dre: unidade.dre ?? "",
  tipo_ue: unidade.tipo_ue ?? "",
  codigo_ue: unidade.codigo_ue ?? "",
  distrito: unidade.distrito ?? "",
  artigo: unidade.artigo,
  observacoes: unidade.observacoes ?? "",
  codigo_hierarquico_ate_2018: unidade.codigo_hierarquico_ate_2018 ?? "",
});

/** Converte um `id` da query string em número válido ou `null`. */
export const parseIdUnidade = (id: string | null): number | null => {
  if (!id) return null;
  const numero = Number(id);
  return Number.isInteger(numero) && numero > 0 ? numero : null;
};

const mensagemErroSalvarUnidade = (error: unknown, editando: boolean) => {
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return editando
    ? "Não conseguimos salvar as alterações. Por favor, tente novamente."
    : "Não conseguimos cadastrar a unidade. Por favor, tente novamente.";
};

export function useCriarEditarUnidade(id: number | null = null, origemEol: OrigemEolUnidade | null = null) {
  const router = useRouter();
  const notification = useAppNotification();
  const salvarUnidade = useSalvarUnidade();

  const {
    data: unidade,
    isLoading: isLoadingUnidade,
    isError: isErrorUnidade,
  } = useBuscarUnidadeById(id ?? 0);

  const form = useForm<FormSchemaUnidadeData>({
    resolver: zodResolver(FormSchemaUnidade),
    defaultValues: { ...defaultValuesUnidade },
    mode: "onChange",
  });

  // Na edição a unidade já existe: os dados do EOL só servem para o cadastro.
  const { isLoadingEol, isLoadingCodigoHierarquico, codigoHierarquicoDoEol } = usePreencherComEol(
    form,
    id ? null : origemEol
  );

  useEffect(() => {
    if (unidade) {
      form.reset(unidadeParaFormulario(unidade));
    }
  }, [unidade, form]);

  useEffect(() => {
    if (id && isErrorUnidade) {
      notification.error({
        title: "Erro!",
        description: "Não conseguimos carregar a unidade. Por favor, tente novamente.",
        clearPrevious: true,
      });
    }
  }, [id, isErrorUnidade, notification]);

  // O zodResolver entrega os valores já validados e sem espaços nas pontas.
  const onSubmitForm = async (values: FormSchemaUnidadeData) => {
    try {
      await salvarUnidade.mutateAsync({ id, values });

      notification.success({
        title: "Tudo certo por aqui!",
        description: id ? "As alterações foram salvas." : "A unidade foi cadastrada.",
      });
      router.push(URL_LISTAGEM_UNIDADES);
    } catch (error) {
      if (error instanceof ErroSalvarUnidade && error.errosCampos) {
        for (const [campo, mensagem] of Object.entries(error.errosCampos)) {
          form.setError(campo as keyof FormSchemaUnidadeData, {
            type: "server",
            message: mensagem,
          });
        }
      }

      notification.error({
        title: "Erro!",
        description: mensagemErroSalvarUnidade(error, Boolean(id)),
        clearPrevious: true,
      });
    }
  };

  return {
    form,
    onSubmitForm,
    isLoadingUnidade: isLoadingUnidade || isLoadingEol,
    isLoadingCodigoHierarquico,
    codigoHierarquicoDoEol,
    vindoDoEol: !id && !!origemEol,
    isPending: salvarUnidade.isPending,
  };
}
