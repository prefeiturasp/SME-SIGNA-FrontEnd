"use client";

import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { FormProvider } from "react-hook-form";
import PageHeader from "@/components/dashboard/PageHeader/PageHeader";
import FundoBranco from "@/components/dashboard/FundoBranco/QuadroBranco";
import SimpleTableHeader, { SimpleHeaderWithBorder } from "@/components/dashboard/SimpleTableHeader/SimpleTableHeader";
import { Button } from "@/components/ui/button";
import FiltroDeUnidades from "@/components/dashboard/Gestao/FiltroDeUnidades/FiltroDeUnidades";
import ListagemDeUnidades from "@/components/dashboard/Gestao/ListagemDeUnidades/ListagemDeUnidades";
import { useVisualizarUnidades } from "@/hooks/useVisualizarUnidades";

export default function Unidades() {
  const router = useRouter();
  const {
    isPending,
    resultado,
    onPageChange,
    page,
    filterForm,
    onSubmitFilterForm,
    handleClear,
  } = useVisualizarUnidades();

  return (
    <>
      <PageHeader
        showBackButton={false}
        title="Unidades"
        breadcrumbs={[
          { title: "Início", href: "/" },
          { title: "Designações", href: "/" },
          { title: "Unidades", href: "" },
        ]}
      />

      <FundoBranco className="mb-4 mt-8">
        <SimpleTableHeader
          title="Cadastro de unidades"
          subtitle="Gerencie o nome oficial das unidades escolares e administrativas utilizado nos textos publicados (lauda e texto SEI)."
        />

        <div className="flex flex-col gap-8">
          <SimpleHeaderWithBorder
            title="Cadastre uma nova unidade"
            subtitle="Inclua uma unidade que ainda não esteja na lista para que seu nome oficial seja usado na emissão dos atos."
            buttonRight={
              <Button
                size="lg"
                className="w-full flex items-center justify-center gap-2"
                variant="destructive"
                data-testid="botao-cadastrar-unidade"
                onClick={() => router.push("/pages/gestao/criar-editar-unidade")}
              >
                Cadastrar nova unidade
                <Plus />
              </Button>
            }
          />

          <FormProvider {...filterForm}>
            <form onSubmit={filterForm.handleSubmit(onSubmitFilterForm)}>
              <FiltroDeUnidades onClear={handleClear} />
            </form>
          </FormProvider>

          <ListagemDeUnidades
            onPageChange={onPageChange}
            data={resultado?.results ?? []}
            total={resultado?.count ?? 0}
            page={page}
            isLoading={isPending}
          />
        </div>
      </FundoBranco>
    </>
  );
}
