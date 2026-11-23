import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import createFormSchemaCargosBase, { createFormSchemaCargosBaseData, editFormSchemaCargosBase } from "@/components/dashboard/Gestao/FormCargosBase/createFormSchemaCargosBase";
import { useBuscarCargosBase, useBuscarCargosBaseById } from "./useBuscarCargosBase";
import { useRouter } from "next/navigation";
import { useAppNotification } from "@/components/providers/NotificationProvider";
import { useEffect, useMemo } from "react";
import dayjs from "dayjs";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { criarCargosBaseAction, editarCargosBaseAction } from "@/actions/cargos-base";
import { CargosBaseCriarEditar, CargosBaseResponse } from "@/types/gestao";
import { ICargoType } from "@/types/cargos";
import { CHAVE_DESCRICAO_CARGO_BASE } from "./useBuscarDescricoesCargosBase";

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
        throw new Error(response.error);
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
        throw new Error(response.error);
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
};





// A API pode devolver null em campos de texto opcionais; o formulário (zod) espera string.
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
  };
};

export function useCriarEditarCargosBase(id: number | null = null, defaultValues: createFormSchemaCargosBaseData = defaultValuesCreateEdit) {

  const router = useRouter();
  const notification = useAppNotification();
  const { data: cargosEolDisponiveis = [], isLoading: isLoadingCargosBase } = useBuscarCargosBase();
  const {
    data: cargoBase,
    isLoading: isLoadingEditarCargosBase,
    isError: isErrorCargoBase,
  } = useBuscarCargosBaseById(id ?? 0);

  // Na edição o cargo já está cadastrado, então ele é filtrado da lista do EOL.
  // Ele volta como opção para o combobox exibir o código/nome do cargo editado.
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

  const isPending = false;

  const form = useForm<createFormSchemaCargosBaseData>({
    // O cast unifica os tipos: na edição descricao_eol é opcional, mas sai do payload em onSubmitForm.
    resolver: zodResolver((id ? editFormSchemaCargosBase : createFormSchemaCargosBase) as typeof createFormSchemaCargosBase),
    defaultValues: { ...defaultValues },
    mode: "onChange",
  });

  useEffect(() => {
    if (cargoBase) {
      form.reset(cargoBaseParaFormulario(cargoBase));
    }
  }, [cargoBase]);

  useEffect(() => {
    if (id && isErrorCargoBase) {
      notification.error({
        title: "Erro!",
        description: "Não conseguimos carregar o cargo base. Por favor, tente novamente.",
        clearPrevious: true,
      });
    }
  }, [id, isErrorCargoBase]);


  const onSubmitForm = async (values: createFormSchemaCargosBaseData) => {
    try {
      const data_fim_periodo_formatada = values.data_fim_periodo ? dayjs(values.data_fim_periodo).format("YYYY-MM-DD"): null;
      let successMessage = "O cargo base foi criado.";
      if (id) {             
        const partialValues: Partial<createFormSchemaCargosBaseData> = {
          ...values,
        };

        delete partialValues["descricao_eol"];
        delete partialValues["codigo_cargo"];

        

        await editarCargosBase.mutateAsync({
          id,
          values: { ...partialValues, data_fim_periodo: data_fim_periodo_formatada},
        });
        successMessage = "As alterações foram salvas.";
      } else {
        await criarCargosBase.mutateAsync({
          values: { ...values, data_fim_periodo: data_fim_periodo_formatada},
        });
      }

      notification.success({
        title: "Tudo certo por aqui!",
        description: successMessage,
      });

      router.push("/pages/gestao/cargos-base");

    } catch (error) {
      console.log("error: ", error);
      let message = "Não conseguimos criar o cargo base. Por favor, tente novamente.";

      if (id) {
        message = "Não conseguimos salvar as alterações. Por favor, tente novamente.";
      }

      if (error instanceof Error) {
        message = error.message;
      }

      notification.error({
        title: "Erro!",
        description: message,
        clearPrevious: true,
      });

    }
  };


  const quantidadeMaximaDeDiasDeLicenca = form.watch("quantidade_maxima_de_dias_de_licenca");
  const pesquisarLicencasNoSigpec = form.watch("pesquisar_licencas_no_sigpec");

  useEffect(() => {
    void form.trigger(["quantidade_maxima_de_dias_de_licenca", "pesquisar_licencas_no_sigpec"]);
  }, [quantidadeMaximaDeDiasDeLicenca, pesquisarLicencasNoSigpec, form]);


  return {
    isLoadingCargosBase,
    CargosBaseOpcoes: CargosBaseOpcoes,
    isPending,
    form,
    onSubmitForm,
    isLoadingEditarCargosBase
  };
} 