"use client";

import { useMemo } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Alert } from "antd";
import { TriangleAlert } from "lucide-react";
import { FormProvider } from "react-hook-form";
import PageHeader from "@/components/dashboard/PageHeader/PageHeader";
import FundoBranco from "@/components/dashboard/FundoBranco/QuadroBranco";
import SimpleTableHeader from "@/components/dashboard/SimpleTableHeader/SimpleTableHeader";
import { Button } from "@/components/ui/button";
import FullPageLoader from "@/components/ui/FullPageLoader";
import FormUnidade from "@/components/dashboard/Gestao/FormUnidade/FormUnidade";
import {
  parseIdUnidade,
  URL_LISTAGEM_UNIDADES,
  useCriarEditarUnidade,
} from "@/hooks/useCriarEditarUnidade";

export default function CriarEditarUnidade() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const id = parseIdUnidade(searchParams.get("id"));
  const editando = id !== null;

  const codigoDre = searchParams.get("codigo_dre");
  const codigoUe = searchParams.get("codigo_ue");
  const origemEol = useMemo(() => (codigoDre && codigoUe ? { codigoDre, codigoUe } : null), [codigoDre, codigoUe]);

  const {
    form,
    onSubmitForm,
    isLoadingUnidade,
    isLoadingCodigoHierarquico,
    codigoHierarquicoDoEol,
    vindoDoEol,
    isPending,
  } = useCriarEditarUnidade(id, origemEol);

  const titulo = editando ? "Editar unidade" : "Cadastrar unidade";

  return (
    <FormProvider {...form}>
      {isLoadingUnidade ? <FullPageLoader /> : null}
      <form aria-busy={isLoadingUnidade} onSubmit={form.handleSubmit(onSubmitForm)}>
        <PageHeader
          showBackButton={false}
          title={titulo}
          breadcrumbs={[
            { title: "Início", href: "/" },
            { title: "Designações", href: "/" },
            { title: "Unidades", href: URL_LISTAGEM_UNIDADES },
            { title: titulo, href: "" },
          ]}
          createButton={
            <>
              <Button
                size="lg"
                type="button"
                variant="default"
                className="gap-2"
                onClick={() => router.push(URL_LISTAGEM_UNIDADES)}
                data-testid="btn-voltar"
              >
                <span className="font-bold">Cancelar</span>
              </Button>

              <Button
                size="lg"
                type="submit"
                className="w-full flex items-center justify-center gap-2"
                variant="destructive"
                data-testid="botao-salvar-unidade"
                disabled={isPending || isLoadingUnidade}
              >
                {editando ? "Salvar" : "Cadastrar unidade"}
              </Button>
            </>
          }
        />

        <FundoBranco className="mb-4 mt-8">
          <SimpleTableHeader
            title="Informações gerais"
            subtitle="Preencha os dados da unidade. O nome oficial e o artigo são usados nos textos publicados (lauda e texto SEI)."
          />

          {vindoDoEol ? (
            <div className="mb-6">
              <Alert
                title={<span className="font-bold text-[14px]">Revise o nome da unidade</span>}
                description="Os dados foram trazidos do EOL, onde o nome costuma vir abreviado e em caixa alta. Ajuste o nome para o nome oficial, que será usado nos textos publicados, e confira o artigo."
                type="warning"
                showIcon
                icon={<TriangleAlert style={{ color: "#B7A100" }} className="w-[20px] h-[20px]" />}
              />
            </div>
          ) : null}

          <FormUnidade
            codigoUeBloqueado={vindoDoEol}
            codigoHierarquicoBloqueado={editando || codigoHierarquicoDoEol}
            isLoadingCodigoHierarquico={isLoadingCodigoHierarquico}
          />
        </FundoBranco>
      </form>
    </FormProvider>
  );
}
