"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useMemo, useState } from "react";
import { useForm, useWatch } from "react-hook-form";

import { fetchUnidadesGestaoAction } from "@/actions/unidades-gestao";
import formSchemaSelecaoDeUnidadeEol, {
  formSchemaSelecaoDeUnidadeEolData,
} from "@/components/dashboard/Gestao/ModalSelecaoDeUnidadeEol/formSchemaSelecaoDeUnidadeEol";
import { useAppNotification } from "@/components/providers/NotificationProvider";
import { rotuloDreEol, rotuloUeEol, type DreEol, type UeEol } from "@/utils/gestao/unidadeEol";
import { useFetchDREs, useFetchUEs } from "./useUnidades";

export const defaultValuesSelecaoDeUnidadeEol: formSchemaSelecaoDeUnidadeEolData = {
  codigo_dre: "",
  codigo_ue: "",
};

export const MSG_UNIDADE_JA_CADASTRADA = "Esta unidade já está cadastrada.";

export interface UseModalSelecaoDeUnidadeEolParams {
  onConfirm?: (values: formSchemaSelecaoDeUnidadeEolData) => void;
  onClose?: () => void;
}

export function useModalSelecaoDeUnidadeEol({ onConfirm, onClose }: UseModalSelecaoDeUnidadeEolParams = {}) {
  const { error: notifyError } = useAppNotification();
  const [isVerificando, setIsVerificando] = useState(false);

  const form = useForm<formSchemaSelecaoDeUnidadeEolData>({
    resolver: zodResolver(formSchemaSelecaoDeUnidadeEol),
    defaultValues: { ...defaultValuesSelecaoDeUnidadeEol },
    mode: "onChange",
  });

  const codigoDre = useWatch({ control: form.control, name: "codigo_dre" });

  const { data: dres = [], isLoading: isLoadingDres, isError: isErrorDres } = useFetchDREs();
  const { data: ues = [], isLoading: isLoadingUes, isError: isErrorUes } = useFetchUEs(codigoDre);

  useEffect(() => {
    if (!isErrorDres && !isErrorUes) return;
    notifyError({
      title: "Erro ao buscar as unidades no EOL, por favor, tente novamente mais tarde!",
      clearPrevious: true,
    });
  }, [isErrorDres, isErrorUes, notifyError]);

  const dresOpcoes = useMemo(
    () => (dres as DreEol[]).map((dre) => ({ value: String(dre.codigoDRE), label: rotuloDreEol(dre) })),
    [dres]
  );
  const uesOpcoes = useMemo(
    () => (ues as UeEol[]).map((ue) => ({ value: String(ue.codigoEscola), label: rotuloUeEol(ue) })),
    [ues]
  );

  const onChangeDre = () => {
    form.setValue("codigo_ue", "");
    form.clearErrors("codigo_ue");
  };

  const handleClose = () => {
    form.reset({ ...defaultValuesSelecaoDeUnidadeEol });
    onClose?.();
  };

  const onSubmitForm = async (values: formSchemaSelecaoDeUnidadeEolData) => {
    setIsVerificando(true);
    try {
      const response = await fetchUnidadesGestaoAction({ codigo_ue: values.codigo_ue });
      if (response.success && response.data.count > 0) {
        form.setError("codigo_ue", { type: "manual", message: MSG_UNIDADE_JA_CADASTRADA });
        return;
      }
    } finally {
      setIsVerificando(false);
    }

    onConfirm?.(values);
    handleClose();
  };

  return {
    form,
    onSubmitForm,
    onChangeDre,
    handleClose,
    codigoDre,
    dresOpcoes,
    uesOpcoes,
    isLoadingDres,
    isLoadingUes,
    isVerificando,
  };
}
