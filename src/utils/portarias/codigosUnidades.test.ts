import { describe, it, expect } from "vitest";
import type { DesignacaoResponse } from "@/types/designacao";
import { codigosUnidadesDaDesignacao } from "./codigosUnidades";

describe("codigosUnidadesDaDesignacao", () => {
    it("monta os códigos das unidades a partir da designação", () => {
        const designacao = {
            codigo_hierarquico: "093100",
            ue: "019261",
            indicado_codigo_ue_cargo_base: "094765",
            indicado_codigo_ue_lotacao: "019261",
            indicado_possui_cargo_sobreposto: true,
        } as DesignacaoResponse;

        expect(codigosUnidadesDaDesignacao(designacao)).toEqual({
            codigo_hierarquico: "093100",
            ue: "019261",
            indicado_codigo_ue_cargo_base: "094765",
            indicado_codigo_ue_lotacao: "019261",
            indicado_possui_cargo_sobreposto: true,
        });
    });

    it("usa string vazia e false quando os valores vêm nulos", () => {
        const designacao = {
            codigo_hierarquico: null,
            ue: null,
            indicado_codigo_ue_cargo_base: null,
            indicado_codigo_ue_lotacao: null,
            indicado_possui_cargo_sobreposto: null,
        } as unknown as DesignacaoResponse;

        expect(codigosUnidadesDaDesignacao(designacao)).toEqual({
            codigo_hierarquico: "",
            ue: "",
            indicado_codigo_ue_cargo_base: "",
            indicado_codigo_ue_lotacao: "",
            indicado_possui_cargo_sobreposto: false,
        });
    });

    it.each([undefined, null])("usa os padrões quando a designação é %s", (designacao) => {
        expect(codigosUnidadesDaDesignacao(designacao)).toEqual({
            codigo_hierarquico: "",
            ue: "",
            indicado_codigo_ue_cargo_base: "",
            indicado_codigo_ue_lotacao: "",
            indicado_possui_cargo_sobreposto: false,
        });
    });
});
