import type { CodigosUnidadesTextoSei } from "@/actions/textos-sei";
import type { DesignacaoResponse } from "@/types/designacao";

type DesignacaoComUnidades = Partial<
    Pick<
        DesignacaoResponse,
        | "codigo_hierarquico"
        | "ue"
        | "indicado_codigo_ue_cargo_base"
        | "indicado_codigo_ue_lotacao"
        | "indicado_possui_cargo_sobreposto"
    >
>;

/** Códigos das unidades de uma designação já gravada, para a prévia do texto SEI. */
export function codigosUnidadesDaDesignacao(
    designacao: DesignacaoComUnidades | null | undefined
): Required<CodigosUnidadesTextoSei> {
    return {
        codigo_hierarquico: designacao?.codigo_hierarquico ?? "",
        ue: designacao?.ue ?? "",
        indicado_codigo_ue_cargo_base: designacao?.indicado_codigo_ue_cargo_base ?? "",
        indicado_codigo_ue_lotacao: designacao?.indicado_codigo_ue_lotacao ?? "",
        indicado_possui_cargo_sobreposto: designacao?.indicado_possui_cargo_sobreposto ?? false,
    };
}
