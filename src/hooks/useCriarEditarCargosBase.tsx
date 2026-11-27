import { useForm, useWatch, type Path } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import createFormSchemaCargosBase, { createFormSchemaCargosBaseData, editFormSchemaCargosBase } from "@/components/dashboard/Gestao/FormCargosBase/createFormSchemaCargosBase";
import { useBuscarCargosBase, useBuscarCargosBaseById } from "./useBuscarCargosBase";
import { useRouter } from "next/navigation";
import { useAppNotification } from "@/components/providers/NotificationProvider";
import { useEffect, useMemo, useRef } from "react";
import dayjs from "dayjs";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { criarCargosBaseAction, editarCargosBaseAction, type SalvarCargoBaseResult } from "@/actions/cargos-base";
import { CargosBaseCriarEditar, CargosBaseResponse } from "@/types/gestao";
import type { ErroCampoModulo } from "@/types/modulo-cargo";
import {
  agruparErrosModuloPorCampo,
  moduloFormParaPayload,
  moduloFormVazio,
  moduloParaFormulario,
} from "@/utils/gestao/moduloCargo";
import { ICargoType } from "@/types/cargos";
import { CHAVE_DESCRICAO_CARGO_BASE } from "./useBuscarDescricoesCargosBase";

export class ErroSalvarCargoBase extends Error {
  readonly errosModulo?: ErroCampoModulo[];

  constructor(resultado: Extract<SalvarCargoBaseResult, { success: false }>) {
    super(resultado.error);
    this.name = "ErroSalvarCargoBase";
    this.errosModulo = resultado.errosModulo;
  }
}

export const useCriarCargosBase = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      values
    }: {
      values: CargosBaseCriarEditar;
    }) => {
      const response = await criarCargosBaseAction(values);

      if (!response.success) {
        throw new ErroSalvarCargoBase(response);
      }
      return response.data;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["get-cargos"] });
      void queryClient.invalidateQueries({ queryKey: [CHAVE_DESCRICAO_CARGO_BASE] });
    },
  });
};


export const useEditarCargosBase = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      id,
      values
    }: {
      id: number;
      values: Partial<CargosBaseCriarEditar>;
    }) => {
      const response = await editarCargosBaseAction(id, values);

      if (!response.success) {
        throw new ErroSalvarCargoBase(response);
      }
      return response.data;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["get-cargos"] });
      void queryClient.invalidateQueries({ queryKey: [CHAVE_DESCRICAO_CARGO_BASE] });
    },
  });
};

const defaultValuesCreateEdit: createFormSchemaCargosBaseData = {
  grupamento: "",
  codigo_cargo: "",
  descricao_resumida: "",
  descricao_completa: "",
  descricao_eol: "",
  provimento: "",
  situacao_funcional: "",
  status: "",
  utilizado_para_funcoes: false,
  utilizado_para_designacoes: false,
  utilizado_para_ste: false,
  utilizado_para_permutas: false,
  cargo_base_ficticio: false,
  testar_laudo: false,
  pesquisar_licencas_no_sigpec: false,
  quantidade_maxima_de_dias_de_licenca: '0',
  permite_substituicao: false,
  possui_periodo_fechado: false,
  data_fim_periodo: null,
  modulo: moduloFormVazio(),
};

export const cargoBaseParaFormulario = (
  cargoBase: CargosBaseResponse
): createFormSchemaCargosBaseData => {
  const data_fim_periodo = cargoBase.data_fim_periodo
    ? new Date(cargoBase.data_fim_periodo.toString().replaceAll("-", "/"))
    : null;

  return {
    ...defaultValuesCreateEdit,
    ...cargoBase,
    codigo_cargo: cargoBase.codigo_cargo?.toString() ?? "",
    grupamento: cargoBase.grupamento ?? "",
    descricao_resumida: cargoBase.descricao_resumida ?? "",
    descricao_completa: cargoBase.descricao_completa ?? "",
    descricao_eol: cargoBase.descricao_eol ?? "",
    provimento: cargoBase.provimento ?? "",
    situacao_funcional: cargoBase.situacao_funcional ?? "",
    status: cargoBase.status ?? "",
    data_fim_periodo,
    quantidade_maxima_de_dias_de_licenca:
      cargoBase.quantidade_maxima_de_dias_de_licenca?.toString() ?? "0",
    modulo: moduloParaFormulario(cargoBase.modulo),
  };
};

const montarPayloadCargoBase = (values: createFormSchemaCargosBaseData) => {
  const { modulo: moduloFormulario, ...valoresSemModulo } = values;
  const modulo = moduloFormulario ? moduloFormParaPayload(moduloFormulario) : undefined;
  const data_fim_periodo = values.data_fim_periodo
    ? dayjs(values.data_fim_periodo).format("YYYY-MM-DD")
    : null;

  return {
    valoresSemModulo,
    extras: {
      data_fim_periodo,
      ...(modulo ? { modulo } : {}),
    },
  };
};

const mensagemErroSalvarCargoBase = (error: unknown, editando: boolean) => {
  if (error instanceof Error) {
    return error.message;
  }
  return editando
    ? "Não conseguimos salvar as alterações. Por favor, tente novamente."
    : "Não conseguimos criar o cargo base. Por favor, tente novamente.";
};

export function useCriarEditarCargosBase(id: number | null = null, codigoCargo?: string, defaultValues: createFormSchemaCargosBaseData = defaultValuesCreateEdit) {

  const router = useRouter();
  const notification = useAppNotification();
  const { data: cargosEolDisponiveis = [], isLoading: isLoadingCargosBase } = useBuscarCargosBase();
  const {
    data: cargoBase,
    isLoading: isLoadingEditarCargosBase,
    isError: isErrorCargoBase,
  } = useBuscarCargosBaseById(id ?? 0);

  const CargosBaseOpcoes = useMemo<ICargoType[]>(() => {
    if (!id || !cargoBase?.codigo_cargo) {
      return cargosEolDisponiveis;
    }
    const codigo = cargoBase.codigo_cargo.toString();
    const jaListado = cargosEolDisponiveis.some(
      (cargo) => cargo.codigoCargo.toString() === codigo
    );
    if (jaListado) {
      return cargosEolDisponiveis;
    }
    return [
      {
        codigoCargo: Number(codigo),
        nomeCargo: cargoBase.descricao_eol || cargoBase.descricao_completa || codigo,
      },
      ...cargosEolDisponiveis,
    ];
  }, [id, cargoBase, cargosEolDisponiveis]);

  const criarCargosBase = useCriarCargosBase();
  const editarCargosBase = useEditarCargosBase();

  const isPending = criarCargosBase.isPending || editarCargosBase.isPending;

  // O cargo escolhido na listagem chega por `?codigo_cargo=...` e já entra como
  // valor inicial do formulário de cadastro.
  const valoresIniciais = useMemo<createFormSchemaCargosBaseData>(
    () => ({ ...defaultValues, codigo_cargo: codigoCargo || defaultValues.codigo_cargo }),
    [codigoCargo, defaultValues]
  );

  const form = useForm<createFormSchemaCargosBaseData>({
    resolver: zodResolver((id ? editFormSchemaCargosBase : createFormSchemaCargosBase) as typeof createFormSchemaCargosBase),
    defaultValues: valoresIniciais,
    mode: "onChange",
  });

  useEffect(() => {
    if (cargoBase) {
      form.reset(cargoBaseParaFormulario(cargoBase));
    }
  }, [cargoBase, form]);

  // O código pode chegar pela querystring antes da lista do EOL carregar. Quando
  // a lista chega, o nome do cargo preenche as descrições — mesmo efeito da
  // seleção manual no combobox — sem sobrescrever algo já digitado pelo usuário.
  const descricoesDoCargoDaUrlAplicadas = useRef(false);

  useEffect(() => {
    if (id || !codigoCargo || descricoesDoCargoDaUrlAplicadas.current) return;

    const nomeCargo = cargosEolDisponiveis.find(
      (cargo) => cargo.codigoCargo.toString() === codigoCargo
    )?.nomeCargo;

    if (!nomeCargo) return;

    descricoesDoCargoDaUrlAplicadas.current = true;

    if (!form.getValues("descricao_completa")) {
      form.setValue("descricao_completa", nomeCargo, { shouldValidate: true });
    }

    if (!form.getValues("descricao_eol")) {
      form.setValue("descricao_eol", nomeCargo, { shouldValidate: true });
    }
  }, [id, codigoCargo, cargosEolDisponiveis, form]);

  useEffect(() => {
    if (id && isErrorCargoBase) {
      notification.error({
        title: "Erro!",
        description: "Não conseguimos carregar o cargo base. Por favor, tente novamente.",
        clearPrevious: true,
      });
    }
  }, [id, isErrorCargoBase, notification]);

  const aplicarErrosModulo = (errosModulo: ErroCampoModulo[]) => {
    for (const { campo, mensagem } of agruparErrosModuloPorCampo(errosModulo)) {
      form.setError(campo as Path<createFormSchemaCargosBaseData>, { type: "server", message: mensagem });
    }
  };

  const onSubmitForm = async (values: createFormSchemaCargosBaseData) => {
    try {
      const { valoresSemModulo, extras } = montarPayloadCargoBase(values);
      let successMessage = "O cargo base foi criado.";
      if (id) {
        const partialValues: Partial<Omit<createFormSchemaCargosBaseData, "modulo">> = {
          ...valoresSemModulo,
        };

        delete partialValues["descricao_eol"];
        delete partialValues["codigo_cargo"];

        await editarCargosBase.mutateAsync({
          id,
          values: { ...partialValues, ...extras },
        });
        successMessage = "As alterações foram salvas.";
      } else {
        await criarCargosBase.mutateAsync({
          values: { ...valoresSemModulo, ...extras },
        });
      }

      notification.success({
        title: "Tudo certo por aqui!",
        description: successMessage,
      });

      router.push("/pages/gestao/cargos-base");
    } catch (error) {
      const message = mensagemErroSalvarCargoBase(error, Boolean(id));

      notification.error({
        title: "Erro!",
        description: message,
        clearPrevious: true,
      });

      if (error instanceof ErroSalvarCargoBase && error.errosModulo?.length) {
        aplicarErrosModulo(error.errosModulo);
      }
    }
  };

  const quantidadeMaximaDeDiasDeLicenca = useWatch({ control: form.control, name: "quantidade_maxima_de_dias_de_licenca" });
  const pesquisarLicencasNoSigpec = useWatch({ control: form.control, name: "pesquisar_licencas_no_sigpec" });

  useEffect(() => {
    void form.trigger(["quantidade_maxima_de_dias_de_licenca", "pesquisar_licencas_no_sigpec"]);
  }, [quantidadeMaximaDeDiasDeLicenca, pesquisarLicencasNoSigpec, form]);

  return {
    isLoadingCargosBase,
    CargosBaseOpcoes,
    isPending,
    form,
    onSubmitForm,
    isLoadingEditarCargosBase
  };
}