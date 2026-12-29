import { describe, it, expect } from "vitest";
import {
    montarTrechoSubstituicao,
    montarTrechoFinal,
    montarAutoridade,
    montarTrechoAfastamento,
} from "./regrasPortaria";
import type { DesignacaoData, Titular } from "@/types/designacao";

describe("montarTrechoSubstituicao", () => {

    it("retorna texto para cargo vago com data string", () => {
        const data: DesignacaoData = {
            tipo_cargo: "vago",
            a_partir_de: "2025-03-01"
        };

        const resultado = montarTrechoSubstituicao(data);

        expect(resultado).toContain("cargo vago");
        expect(resultado).toContain("a partir de");
    });

    it("aceita data como objeto Date", () => {
        const data: DesignacaoData = {
            tipo_cargo: "vago",
            a_partir_de: new Date("2025-03-01")
        };

        const resultado = montarTrechoSubstituicao(data);

        expect(resultado).toContain("cargo vago");
    });

    it("retorna string vazia quando não há titular", () => {
        const data: DesignacaoData = {
            tipo_cargo: "substituicao",
            a_partir_de: "2025-03-01"
        };

        const resultado = montarTrechoSubstituicao(data);

        expect(resultado).toBe("");
    });

    it("retorna substituição padrão quando não há impedimento", () => {
        const data: DesignacaoData = {
            tipo_cargo: "substituicao",
            a_partir_de: "2025-03-01",
            // vinculo aqui é o texto exibido na portaria (ex.: "Efetivo"), não o
            // código numérico do tipo Titular — daí o cast.
            dadosTitular: {
                nome_civil: "Maria Souza",
                rf: "123456",
                vinculo: "Efetivo",
                cargo_base: "Diretora",
                tipo_vinculo: "efetivo"
            } as unknown as Titular,
        };

        const resultado = montarTrechoSubstituicao(data);

        expect(resultado).toContain("em substituição a MARIA SOUZA, Registro nº 123.456, Vínculo Efetivo, Diretora, efetivo, a partir de 01/03/2025");
        expect(resultado).toContain("a partir de");
    });

    it("usa ____ quando dados do titular estão ausentes", () => {
        const data: DesignacaoData = {
            tipo_cargo: "substituicao",
            a_partir_de: "2025-03-01",
            dadosTitular: {}
        };

        const resultado = montarTrechoSubstituicao(data);

        expect(resultado).toContain("____");
    });

    it("retorna texto para licença médica", () => {
        const data: DesignacaoData = {
            impedimento_substituicao: "2",
            a_partir_de: "2025-03-01",
            designacao_data_final: "2025-03-10",
            dadosTitular: {
                nome_civil: "Maria Souza",
                rf: "123456",
                vinculo: "Efetivo",
                cargo_base: "Diretora",
                tipo_vinculo: "efetivo"
            } as unknown as Titular,
        };

        const resultado = montarTrechoSubstituicao(data);

        expect(resultado).toContain("licença médica");
        expect(resultado).toContain("no período de");
    });

    it("retorna texto para férias", () => {
        const data: DesignacaoData = {
            impedimento_substituicao: "4",
            a_partir_de: "2025-03-01",
            designacao_data_final: "2025-03-10",
            dadosTitular: {
                nome_civil: "Maria Souza",
                rf: "123456",
                vinculo: "Efetivo",
                cargo_base: "Diretora",
                tipo_vinculo: "efetivo"
            } as unknown as Titular,
        };

        const resultado = montarTrechoSubstituicao(data);

        expect(resultado).toContain("férias");
    });

    it("retorna texto com impedimento e período para substituição com impedimento legal", () => {
        const data: DesignacaoData = {
            impedimento_substituicao: "2",
            impedimento_label: "Licença Médica",
            a_partir_de: "2026-03-25",
            designacao_data_final: "2026-04-13",
            dadosTitular: {
                nome_civil: "Clarice Botelho Cunha de Carvalho",
                rf: "6105611",
                vinculo: 4,
                cargo_base: "Coordenador Pedagógico",
                tipo_vinculo: "efetivo"
            }
        };

        const resultado = montarTrechoSubstituicao(data);

        expect(resultado).toContain("por licença médica");
        expect(resultado).toContain("no período de");
        expect(resultado).toContain("25/03/2026");
        expect(resultado).toContain("13/04/2026");
    });


    it("aceita data em texto com horário", () => {
        const data: DesignacaoData = {
            tipo_cargo: "vago",
            a_partir_de: "2025-03-01T12:00:00"
        };

        const resultado = montarTrechoSubstituicao(data);

        expect(resultado).toBe("cargo vago, previsto na Lei 14.660/2007, a partir de 01/03/2025");
    });

    it("inclui o motivo do impedimento quando há período definido e label", () => {
        const data: DesignacaoData = {
            impedimento_substituicao: "7",
            impedimento_label: "Licença Prêmio",
            a_partir_de: "2025-03-01",
            designacao_data_final: "2025-03-10",
            dadosTitular: {
                nome_civil: "Maria Souza",
                rf: "123456",
                vinculo: "Efetivo",
                cargo_base: "Diretora",
                tipo_vinculo: "efetivo"
            } as unknown as Titular,
        };

        const resultado = montarTrechoSubstituicao(data);

        expect(resultado).toContain(", licença prêmio, no período de 01/03/2025 a 10/03/2025");
    });

    it("omite o motivo do impedimento quando há período definido sem label", () => {
        const data: DesignacaoData = {
            impedimento_substituicao: "7",
            a_partir_de: "2025-03-01",
            designacao_data_final: "2025-03-10",
            dadosTitular: {
                nome_civil: "Maria Souza",
                rf: "123456",
                vinculo: "Efetivo",
                cargo_base: "Diretora",
                tipo_vinculo: "efetivo"
            } as unknown as Titular,
        };

        const resultado = montarTrechoSubstituicao(data);

        expect(resultado).toContain("efetivo no período de 01/03/2025 a 10/03/2025");
    });
});

describe("montarTrechoFinal", () => {

    it("retorna texto para cargo vago", () => {
        const data: DesignacaoData = { tipo_cargo: "vago" };

        const resultado = montarTrechoFinal(data);

        expect(resultado).toBe(
            "portando diploma de Pedagogia e experiência de 3 anos no Magistério."
        );
    });

    it("retorna texto para licença médica", () => {
        const data: DesignacaoData = { impedimento_substituicao: "2" };

        const resultado = montarTrechoFinal(data);

        expect(resultado).toContain("6 anos de experiência");
    });

    it("retorna texto para férias", () => {
        const data: DesignacaoData = { impedimento_substituicao: "4" };

        const resultado = montarTrechoFinal(data);

        expect(resultado).toContain("Auxiliar Técnico de Educação");
    });

    it("retorna texto padrão quando não há regra específica", () => {
        const data: DesignacaoData = {
            tipo_cargo: "substituicao",
            impedimento_substituicao: "1"
        };

        const resultado = montarTrechoFinal(data);

        expect(resultado).toBe(
            "portando diploma de Pedagogia e experiência de 3 anos no Magistério."
        );
    });

    it("retorna texto padrão para substituição com impedimento legal e período definido", () => {
        const data: DesignacaoData = {
            impedimento_substituicao: "2",
            designacao_data_final: "2026-04-13"
        };

        const resultado = montarTrechoFinal(data);

        expect(resultado).toBe(
            "portando diploma de Pedagogia e experiência de 3 anos no Magistério."
        );
    });

    it("retorna texto padrão para qualquer impedimento com período definido", () => {
        const data: DesignacaoData = {
            impedimento_substituicao: "5",
            impedimento_label: "Licença Prêmio",
            designacao_data_final: "2026-06-30"
        };

        const resultado = montarTrechoFinal(data);

        expect(resultado).toBe(
            "portando diploma de Pedagogia e experiência de 3 anos no Magistério."
        );
    });

});

describe("montarAutoridade", () => {

    it("retorna Chefe de Gabinete quando impedimento for férias", () => {
        const data: DesignacaoData = { impedimento_substituicao: "4" };

        const resultado = montarAutoridade(data);

        expect(resultado).toContain("Chefe de Gabinete");
    });

    it("retorna Secretário Municipal de Educação no caso padrão", () => {
        const data: DesignacaoData = {};

        const resultado = montarAutoridade(data);

        expect(resultado).toContain("Secretário Municipal de Educação");
    });

});

describe("montarTrechoAfastamento", () => {

    it("retorna string vazia quando com_afastamento não está definido", () => {
        const data: DesignacaoData = {};
        expect(montarTrechoAfastamento(data)).toBe("");
    });

    it("retorna string vazia quando com_afastamento é 'nao'", () => {
        const data: DesignacaoData = { com_afastamento: "nao", motivo_afastamento: "algum motivo" };
        expect(montarTrechoAfastamento(data)).toBe("");
    });

    it("retorna string vazia quando com_afastamento é false", () => {
        const data: DesignacaoData = { com_afastamento: false, motivo_afastamento: "algum motivo" };
        expect(montarTrechoAfastamento(data)).toBe("");
    });

    it("retorna string vazia quando com_afastamento é 'sim' mas motivo está vazio", () => {
        const data: DesignacaoData = { com_afastamento: "sim", motivo_afastamento: "" };
        expect(montarTrechoAfastamento(data)).toBe("");
    });

    it("retorna string vazia quando com_afastamento é true mas motivo está vazio", () => {
        const data: DesignacaoData = { com_afastamento: true, motivo_afastamento: "" };
        expect(montarTrechoAfastamento(data)).toBe("");
    });

    it("retorna o motivo com vírgula prefixada quando com_afastamento é 'sim'", () => {
        const data: DesignacaoData = {
            com_afastamento: "sim",
            motivo_afastamento: "com afastamento total, nos termos do inciso IV do artigo 66 da Lei 14.660/07, do cargo Professor Educação Infantil, vínculo 2.",
        };
        const resultado = montarTrechoAfastamento(data);
        expect(resultado).toBe(", com afastamento total, nos termos do inciso IV do artigo 66 da Lei 14.660/07, do cargo Professor Educação Infantil, vínculo 2.");
    });

    it("retorna o motivo com vírgula prefixada quando com_afastamento é true (booleano)", () => {
        const data: DesignacaoData = {
            com_afastamento: true,
            motivo_afastamento: "com afastamento parcial, nos termos do art. 66.",
        };
        const resultado = montarTrechoAfastamento(data);
        expect(resultado).toBe(", com afastamento parcial, nos termos do art. 66.");
    });

    it("remove espaços extras do motivo antes de retornar", () => {
        const data: DesignacaoData = {
            com_afastamento: "sim",
            motivo_afastamento: "  com afastamento total  ",
        };
        expect(montarTrechoAfastamento(data)).toBe(", com afastamento total");
    });

});