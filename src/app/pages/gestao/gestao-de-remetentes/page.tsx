"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import PageHeader from "@/components/dashboard/PageHeader/PageHeader";
import FundoBranco from "@/components/dashboard/FundoBranco/QuadroBranco";
import SimpleTableHeader from "@/components/dashboard/SimpleTableHeader/SimpleTableHeader";
import ListagemDeRemetentes from "@/components/dashboard/Gestao/ListagemDeRemetentes/ListagemDeRemetentes";
import { useAppNotification } from "@/components/providers/NotificationProvider";
import { useRemetentes } from "@/hooks/useRemetentes";
import { urlEdicaoRemetente } from "@/hooks/useEditarRemetente";

export default function GestaoDeRemetentes() {
  const router = useRouter();
  const { data, isLoading, isError } = useRemetentes();
  const { error: notifyError } = useAppNotification();

  useEffect(() => {
    if (isError) {
      notifyError({
        title: "Erro ao buscar os remetentes!",
        clearPrevious: true,
      });
    }
  }, [isError, notifyError]);

  return (
    <>
      <PageHeader
        showBackButton
        showBackIcon={false}
        title="Gestão de remetentes"
        breadcrumbs={[
          { title: "Início", href: "/" },
          { title: "Gestão", href: "/" },
          { title: "Gestão de remetentes", href: "" },
        ]}
      />

      <FundoBranco className="mb-4 mt-8">
        <SimpleTableHeader
          title="Remetentes cadastrados no sistema"
          subtitle="Gerencie os dados dos remetentes utilizados nas portarias. As alterações serão aplicadas às futuras portarias de todos os atos e perfis."
        />
        <ListagemDeRemetentes
          data={data ?? []}
          isLoading={isLoading}
          onEditar={(remetente) => router.push(urlEdicaoRemetente(remetente.id))}
        />
      </FundoBranco>
    </>
  );
}
