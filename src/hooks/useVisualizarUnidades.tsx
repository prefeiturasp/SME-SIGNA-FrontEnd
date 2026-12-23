"use client";

import { useCallback, useEffect, useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import { fetchUnidadesGestaoAction } from "@/actions/unidades-gestao";
import filterFormSchemaUnidades, {
  filterFormSchemaUnidadesData,
} from "@/components/dashboard/Gestao/FiltroDeUnidades/filterFormSchemaUnidades";
import { useAppNotification } from "@/components/providers/NotificationProvider";
import { UnidadesGestaoFiltros, UnidadesGestaoPaginada } from "@/types/gestao";

const defaultValuesFilters: filterFormSchemaUnidadesData = {
  nome: "",
  codigo_hierarquico: "",
  codigo_ue: "",
  dre: [],
  tipo_ue: [],
};

/** Monta os parâmetros da API; DRE e tipo de UE vão separados por vírgula. */
export const montarFiltrosUnidades = (
  values: filterFormSchemaUnidadesData
): UnidadesGestaoFiltros => ({
  nome: values.nome?.trim(),
  codigo_hierarquico: values.codigo_hierarquico?.trim(),
  codigo_ue: values.codigo_ue?.trim(),
  dre: values.dre?.join(","),
  tipo_ue: values.tipo_ue?.join(","),
});

export function useVisualizarUnidades(
  defaultValues: filterFormSchemaUnidadesData = defaultValuesFilters
) {
  const [resultado, setResultado] = useState<UnidadesGestaoPaginada | null>(null);
  const { error: notifyError } = useAppNotification();
  const [isPending, startTransition] = useTransition();
  const [page, setPage] = useState(1);

  const filterForm = useForm<filterFormSchemaUnidadesData>({
    resolver: zodResolver(filterFormSchemaUnidades),
    defaultValues: { ...defaultValues },
    mode: "onChange",
  });

  const buscar = useCallback(
    (values: filterFormSchemaUnidadesData, novaPagina?: number) => {
      startTransition(async () => {
        const response = await fetchUnidadesGestaoAction(montarFiltrosUnidades(values), novaPagina);
        if (response.success) {
          setPage(novaPagina ?? 1);
          setResultado(response.data);
        } else {
          console.error(response.error);
          notifyError({
            title: "Erro ao buscar unidades!",
            clearPrevious: true,
          });
        }
      });
    },
    [notifyError]
  );

  const onPageChange = (novaPagina: number) => {
    buscar(filterForm.getValues(), novaPagina);
  };

  const handleClear = () => {
    filterForm.reset(defaultValues);
    buscar(defaultValues);
  };

  const onSubmitFilterForm = (values: filterFormSchemaUnidadesData) => {
    buscar(values, 1);
  };

  useEffect(() => {
    buscar(filterForm.getValues());
  }, [buscar, filterForm]);

  return {
    isPending,
    filterForm,
    page,
    resultado,
    onPageChange,
    handleClear,
    onSubmitFilterForm,
  };
}
