"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import PageHeader from "@/components/dashboard/PageHeader/PageHeader";
import { Button } from "@/components/ui/button";
import FundoBranco from "@/components/dashboard/FundoBranco/QuadroBranco";
import { FormProvider } from "react-hook-form";
import type { FieldErrors } from "react-hook-form";
import FormCargosBasePrincipal from "@/components/dashboard/Gestao/FormCargosBase/FormCargosBasePrincipal";
import FormCargosBaseSecundario from "@/components/dashboard/Gestao/FormCargosBase/FormCargosBaseSecundario";
import FormCargosBaseModulo from "@/components/dashboard/Gestao/FormCargosBase/FormCargosBaseModulo";
import StepperCargoBase from "@/components/dashboard/Gestao/FormCargosBase/StepperCargoBase";
import { useCriarEditarCargosBase } from "@/hooks/useCriarEditarCargosBase";
import { useBuscarTiposUnidadeEducacional } from "@/hooks/useBuscarTiposUnidadeEducacional";
import FullPageLoader from "@/components/ui/FullPageLoader";
import type { createFormSchemaCargosBaseData } from "@/components/dashboard/Gestao/FormCargosBase/createFormSchemaCargosBase";

type CampoCargoBase = keyof createFormSchemaCargosBaseData;

const CAMPOS_PASSO_INFORMACOES: CampoCargoBase[] = [
  "codigo_cargo",
  "descricao_completa",
  "descricao_eol",
  "grupamento",
  "descricao_resumida",
  "situacao_funcional",
  "status",
  "provimento",
];

const CAMPOS_PASSO_UTILIZACAO: CampoCargoBase[] = [
  "quantidade_maxima_de_dias_de_licenca",
  "data_fim_periodo",
];

const CAMPOS_PASSO_MODULO: CampoCargoBase[] = ["modulo"];

const CAMPOS_POR_PASSO: CampoCargoBase[][] = [
  CAMPOS_PASSO_INFORMACOES,
  CAMPOS_PASSO_UTILIZACAO,
  CAMPOS_PASSO_MODULO,
];

const ULTIMO_PASSO = CAMPOS_POR_PASSO.length - 1;

export default function CriarEditarCargoBase() {
  const searchParams = useSearchParams();
  const id = searchParams.get("id");
  const codigoCargo = searchParams.get("codigo_cargo");
  const [passoAtual, setPassoAtual] = useState(0);

  const {
    form,
    onSubmitForm,
    CargosBaseOpcoes,
    isLoadingEditarCargosBase,
    isLoadingCargosBase,
    isPending,
  } = useCriarEditarCargosBase(id ? Number(id) : null, codigoCargo ?? undefined);

  const { isLoading: isLoadingTiposUe } = useBuscarTiposUnidadeEducacional();

  const router = useRouter();
  const isLoading = isLoadingEditarCargosBase || isLoadingCargosBase;
  const isCarregandoTela = isLoading || isLoadingTiposUe;
  const isUltimoPasso = passoAtual === ULTIMO_PASSO;

  const avancarPasso = async () => {
    const campos = CAMPOS_POR_PASSO[passoAtual];
    const valido = await form.trigger(campos);
    if (valido) {
      setPassoAtual((passo) => Math.min(passo + 1, ULTIMO_PASSO));
    }
  };

  const voltarPasso = () => {
    setPassoAtual((passo) => Math.max(passo - 1, 0));
  };

  const irParaPassoComErro = (erros: FieldErrors<createFormSchemaCargosBaseData>) => {
    const passoComErro = CAMPOS_POR_PASSO.findIndex((campos) =>
      campos.some((campo) => campo in erros)
    );
    if (passoComErro >= 0) {
      setPassoAtual(passoComErro);
    }
  };

  return (
    <FormProvider {...form}>
      {isCarregandoTela ? <FullPageLoader /> : null}
      <form
        aria-busy={isCarregandoTela}
        onSubmit={(e) => {
          if (!isUltimoPasso) {
            e.preventDefault();
            void avancarPasso();
            return;
          }
          void form.handleSubmit(onSubmitForm, irParaPassoComErro)(e);
        }}
      >
        <PageHeader
          showBackButton={false}
          title={
            id ? "Editar cargo base" : "Cadastrar cargo base"
          }
          breadcrumbs={[
            { title: "Início", href: "/" },
            { title: "Gestão", href: "/pages/gestao/cargos-base" },
            { title: "Cargos base", href: "/pages/gestao/cargos-base" },
            { title: id ? "Editar cargo base" : "Cadastrar cargo base", href: "/" },
          ]}
          createButton={
            <div className="flex justify-end gap-2">
              <Button
                size="lg"
                type="button"
                variant="default"
                className="gap-2"
                onClick={() => router.push("/pages/gestao/cargos-base")}
                data-testid="btn-voltar"
              >
                <span className="font-bold">Cancelar</span>
              </Button>
              <Button
                size="lg"
                type="button"
                variant="destructive"
                className="font-bold"
                onClick={voltarPasso}
                disabled={passoAtual === 0}
                data-testid="btn-anterior"
              >
                Anterior
              </Button>
              {isUltimoPasso ? (
                <Button
                  key="btn-submit"
                  size="lg"
                  className="font-bold"
                  variant="destructive"
                  data-testid="botao-cadastrar-cargo"
                  type="submit"
                  disabled={isLoading || isPending}
                >
                  {id ? "Salvar" : "Cadastrar cargo"}
                </Button>
              ) : (
                <Button
                  key="btn-proximo"
                  size="lg"
                  className="font-bold"
                  variant="destructive"
                  data-testid="btn-proximo"
                  type="button"
                  onClick={() => void avancarPasso()}
                  disabled={isLoading}
                >
                  Próximo
                </Button>
              )}
            </div>
          }
        />

        <div className="w-full flex flex-col gap-4 mb-4 mt-8">
          <FundoBranco className="w-full">
            <StepperCargoBase current={passoAtual} className="w-full lg:w-1/2" />
          </FundoBranco>

          <FundoBranco className={passoAtual === 0 ? "w-full" : "hidden"}>
            <FormCargosBasePrincipal CargosBaseOpcoes={CargosBaseOpcoes} isEditing={id !== null} isLoading={isLoading}/>
          </FundoBranco>

          <FundoBranco className={passoAtual === 1 ? "w-full" : "hidden"}>
            <FormCargosBaseSecundario/>
          </FundoBranco>

          <FundoBranco className={passoAtual === 2 ? "w-full" : "hidden"}>
            <FormCargosBaseModulo/>
          </FundoBranco>
        </div>
      </form>
    </FormProvider>
  );
}
