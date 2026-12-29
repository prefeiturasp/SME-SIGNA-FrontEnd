"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Clock } from "lucide-react";
import { FormProvider } from "react-hook-form";
import PageHeader from "@/components/dashboard/PageHeader/PageHeader";
import { Button } from "@/components/ui/button";
import FullPageLoader from "@/components/ui/FullPageLoader";
import FormRemetente from "@/components/dashboard/Gestao/FormRemetente/FormRemetente";
import HistoricoRemetente from "@/components/dashboard/Gestao/HistoricoRemetente/HistoricoRemetente";
import {
  parseIdRemetente,
  URL_LISTAGEM_REMETENTES,
  useEditarRemetente,
} from "@/hooks/useEditarRemetente";

export default function EditarRemetente() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const id = parseIdRemetente(searchParams.get("id"));

  const { form, remetente, onSubmitForm, isLoadingRemetente, isPending } =
    useEditarRemetente(id);
  const { isDirty } = form.formState;
  const [historicoAberto, setHistoricoAberto] = useState(false);

  return (
    <FormProvider {...form}>
      {isLoadingRemetente ? <FullPageLoader /> : null}
      <form
        aria-busy={isLoadingRemetente}
        onSubmit={form.handleSubmit(onSubmitForm)}
      >
        <PageHeader
          showBackButton={false}
          title="Edição de remetentes"
          breadcrumbs={[
            { title: "Início", href: "/" },
            { title: "Gestão", href: "/" },
            { title: "Gestão de remetentes", href: URL_LISTAGEM_REMETENTES },
            { title: "Editar remetentes", href: "" },
          ]}
          createButton={
            <>
              <Button
                size="lg"
                type="button"
                variant="destructive"
                className="gap-2"
                data-testid="btn-historico-remetente"
                disabled={!id}
                onClick={() => setHistoricoAberto(true)}
              >
                <Clock className="w-4 h-4" />
                <span className="font-bold">Histórico do remetente</span>
              </Button>

              <Button
                size="lg"
                type="button"
                variant="default"
                onClick={() => router.push(URL_LISTAGEM_REMETENTES)}
                data-testid="btn-cancelar"
              >
                <span className="font-bold">Cancelar</span>
              </Button>

              <Button
                size="lg"
                type="submit"
                variant="destructive"
                data-testid="btn-salvar-remetente"
                // Sem o remetente carregado (id inválido ou falha na busca),
                // o formulário tem só os valores padrão em branco.
                disabled={
                  !remetente || !isDirty || isPending || isLoadingRemetente
                }
              >
                Salvar
              </Button>
            </>
          }
        />

        <FormRemetente />
      </form>

      <HistoricoRemetente
        remetenteId={id}
        open={historicoAberto}
        onOpenChange={setHistoricoAberto}
      />
    </FormProvider>
  );
}
