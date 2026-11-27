"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useTransition } from "react";
import { useForm } from "react-hook-form";

import formSchemaSelecaoDeCargo, {
  formSchemaSelecaoDeCargoData,
} from "@/components/dashboard/Gestao/ModalSelecaoDeCargo/formSchemaSelecaoDeCargo";
import { useAppNotification } from "@/components/providers/NotificationProvider";
import type { ICargoType } from "@/types/cargos";
import { useBuscarCargosBase } from "./useBuscarCargosBase";

 

export const defaultValuesSelecaoDeCargo: formSchemaSelecaoDeCargoData = {
  codigo_cargo: "",
};

export interface UseModalSelecaoDeCargoParams {
  onConfirm?: (values: formSchemaSelecaoDeCargoData, cargo: ICargoType | undefined) => void;
  onClose?: () => void;
}

export function useModalSelecaoDeCargo({ onConfirm, onClose }: UseModalSelecaoDeCargoParams = {}) {
  const { error: notifyError } = useAppNotification();
  const [isPending, startTransition] = useTransition();

  const filterForm = useForm<formSchemaSelecaoDeCargoData>({
    resolver: zodResolver(formSchemaSelecaoDeCargo),
    defaultValues: { ...defaultValuesSelecaoDeCargo },
    mode: "onChange",
  });

 
  const { data: cargosOpcoes = [], isLoading: isLoadingCargos, isError } = useBuscarCargosBase();


  useEffect(() => {
    if (!isError) {
      return;
    }

    notifyError({
      title: "Erro ao buscar os cargos, por favor, tente novamente mais tarde!",
      clearPrevious: true,
    });
  }, [isError, notifyError]);

  const onSubmitFilterForm = (values: formSchemaSelecaoDeCargoData) => {
    const cargo = cargosOpcoes.find(
      (item: ICargoType) => String(item.codigoCargo) === values.codigo_cargo
    );

    startTransition(() => {
      onConfirm?.(values, cargo);
      onClose?.();
    });
  };

  return {
    filterForm,
    onSubmitFilterForm,
    cargosOpcoes,
    isLoadingCargos,
    isPending,
    defaultValues: defaultValuesSelecaoDeCargo,
  };
}
