"use client";

import { FormProvider } from "react-hook-form";

import PageHeader from "@/components/dashboard/PageHeader/PageHeader";
import FundoBranco from "@/components/dashboard/FundoBranco/QuadroBranco";
import FiltroDeRelatorios from "@/components/dashboard/Relatorios/FiltroDeRelatorios/FiltroDeRelatorios";
import ResultadoDoRelatorio from "@/components/dashboard/Relatorios/ResultadoDoRelatorio/ResultadoDoRelatorio";
import { useRelatorios } from "@/hooks/useRelatorios";

export default function Relatorios() {
  const {
    filterForm,
    onSubmitFilterForm,
    handleClear,
    handleTrocarTipo,
    handleExportar,
    resultado,
    tipoGerado,
    isPending,
    exportando,
    colunasVisiveis,
    setColunasVisiveis,
  } = useRelatorios();

  return (
    <>
      <PageHeader
        showBackButton={false}
        title="Relatório de designação de cargo"
        breadcrumbs={[
          { title: "Início", href: "/" },
          { title: "Designação" },
          { title: "Relatórios" },
        ]}
      />

      <FundoBranco className="mb-4">
        <FormProvider {...filterForm}>
          <form onSubmit={filterForm.handleSubmit(onSubmitFilterForm)}>
            <FiltroDeRelatorios
              onClear={handleClear}
              onTrocarTipo={handleTrocarTipo}
              isLoading={isPending}
            />
          </form>
        </FormProvider>
      </FundoBranco>

      <FundoBranco className="mb-4">
        <ResultadoDoRelatorio
          data={resultado}
          tipo={tipoGerado}
          isLoading={isPending}
          exportando={exportando}
          colunasVisiveis={colunasVisiveis}
          onChangeColunas={setColunasVisiveis}
          onExportar={handleExportar}
        />
      </FundoBranco>
    </>
  );
}
