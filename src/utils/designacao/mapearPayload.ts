import type { FormDesignacaoEServidorIndicado } from "@/app/pages/designacoes/DesignacaoContext";
import type { ICargoType } from "@/types/cargos";
import type { Servidor } from "@/types/designacao-unidade";

// `unknown` porque o formulário passa por JSON.stringify/parse no localStorage.
function formatarData(valor: unknown): string | null {
    if (!valor) return null;
    if (
        typeof valor === "object" &&
        "format" in valor &&
        typeof valor.format === "function"
    )
        return valor.format("YYYY-MM-DD");
    if (valor instanceof Date) return valor.toISOString().split("T")[0];
    if (typeof valor === "string") return valor.split("T")[0];
    return null;
}

export function paraCodigoUe(valor: string | number | null | undefined): string {
    return valor == null ? "" : String(valor).trim();
}

// Os códigos do EOL podem chegar como texto; o backend espera número.
function paraCodigoNumerico<T>(valor: T): T | number {
    if (typeof valor === "string" && valor.trim() !== "" && !Number.isNaN(Number(valor))) {
        return Number(valor);
    }
    return valor;
}

type CargoTitular = Pick<Servidor, "possui_cargo_sobreposto" | "cd_cargo_base" | "cd_cargo_sobreposto_funcao_atividade">;

// Sem cargo sobreposto, `cd_cargo_sobreposto_funcao_atividade` não é código de cargo.
export function codigoCargoDoTitular(titular: CargoTitular | null | undefined) {
    return titular?.possui_cargo_sobreposto
        ? titular.cd_cargo_sobreposto_funcao_atividade
        : titular?.cd_cargo_base;
}

export function encontrarCargoDoTitular(
    titular: CargoTitular | null | undefined,
    cargosDisponiveis: ICargoType[]
): ICargoType | undefined {
    const codigo = codigoCargoDoTitular(titular);
    if (codigo === null || codigo === undefined || String(codigo).trim() === "") return undefined;
    return cargosDisponiveis.find((cargo) => cargo.codigoCargo === Number(codigo));
}

// Só para exibição. Fallback para `cargo_base` quando `cargo_sobreposto_funcao_atividade` vem nulo.
export function obterNomeCargoTitular(
    titular: Pick<Servidor, "cargo_sobreposto_funcao_atividade" | "cargo_base"> | null | undefined
): string | null | undefined {
    return titular?.cargo_sobreposto_funcao_atividade ?? titular?.cargo_base;
}

export function codigoCargoVagoSelecionado(
    cargo: FormDesignacaoEServidorIndicado["cargo_vago_selecionado"] | string
): number | undefined {
    if (!cargo) return undefined;
    if (typeof cargo === "string") return Number(cargo);
    return cargo.id;
}

export function getCargoVaga(
    form: Pick<FormDesignacaoEServidorIndicado, "tipo_cargo" | "cargo_vago_selecionado" | "dadosTitular">,
    cargosDisponiveis: ICargoType[]
): number | undefined {
    const tipo = form.tipo_cargo?.toLowerCase();

    if (tipo === "disponivel") {
        return encontrarCargoDoTitular(form.dadosTitular, cargosDisponiveis)?.codigoCargo;
    }

    if (tipo === "vago") {
        return codigoCargoVagoSelecionado(form.cargo_vago_selecionado);
    }

    return undefined;
}

export function mapearPayloadDesignacao(
    form: FormDesignacaoEServidorIndicado | null | undefined,
    cargosDisponiveis: ICargoType[] = []
) {
    if (!form) return null;

    const { servidorIndicado, a_partir_de, tipo_cargo } = form;
    if (!servidorIndicado || !a_partir_de || !tipo_cargo) return null;

    const { dadosTitular } = form;
    const titular = dadosTitular ?? null;

    const cargoVaga = getCargoVaga(form, cargosDisponiveis);

    return {
        dre_nome: form.dre_nome,
        unidade_proponente: form.ue_nome,
        dre: form.dre,
        ue: form.ue,
        funcionarios_da_unidade: form.funcionarios_da_unidade,
        codigo_hierarquico: form.codigo_hierarquico,

        indicado_nome_civil: servidorIndicado.nome_civil ?? "",
        indicado_nome_servidor: servidorIndicado.nome_servidor,
        indicado_rf: servidorIndicado.rf,
        indicado_vinculo: servidorIndicado.vinculo,
        indicado_cargo_base: servidorIndicado.cargo_base,
        indicado_codigo_cargo_base: paraCodigoNumerico(servidorIndicado.cd_cargo_base),
        indicado_lotacao: servidorIndicado.lotacao,
        indicado_cargo_sobreposto: servidorIndicado.cargo_sobreposto_funcao_atividade ?? "",
        indicado_codigo_cargo_sobreposto: paraCodigoNumerico(servidorIndicado.cd_cargo_sobreposto_funcao_atividade),
        indicado_possui_cargo_sobreposto: servidorIndicado.possui_cargo_sobreposto ?? false,
        indicado_codigo_ue_lotacao: paraCodigoUe(servidorIndicado.cd_ue_lotacao),
        indicado_codigo_ue_cargo_base: paraCodigoUe(servidorIndicado.cd_ue_cargo_base),
        indicado_local_exercicio: servidorIndicado.local_de_exercicio,
        indicado_local_servico: servidorIndicado.local_de_servico ?? "",
        indicado_categoria: servidorIndicado.categoria ?? "",

        ...(titular && {
            titular_nome_civil: titular.nome_civil ?? "",
            titular_nome_servidor: titular.nome_servidor ?? "",
            titular_rf: titular.rf,
            titular_vinculo: titular.vinculo,
            titular_cargo_base: titular.cargo_base ?? "",
            titular_codigo_cargo_base: titular.cd_cargo_base,
            titular_lotacao: titular.lotacao ?? "",
            titular_cargo_sobreposto: titular.cargo_sobreposto_funcao_atividade ?? "",
            titular_codigo_cargo_sobreposto: titular.cd_cargo_sobreposto_funcao_atividade,
            titular_local_exercicio: titular.local_de_exercicio,
            titular_local_servico: titular.local_de_servico ?? "",
        }),

        numero_portaria: Number(form.portaria_designacao),
        ano_vigente: form.ano,
        sei_numero: form.numero_sei,
        doc: form.doc,
        data_inicio: formatarData(a_partir_de),
        data_fim: formatarData(form.designacao_data_final),

        carater_excepcional: form.carater_excepcional ===  "sim",
        impedimento_substituicao: form.impedimento_substituicao != null ? Number(form.impedimento_substituicao) : null,
        com_afastamento: form.com_afastamento ===  "sim",
        motivo_afastamento: form.motivo_afastamento ?? null,
        possui_pendencia: form.possui_pendencia ===  "sim",
        pendencias: form.motivo_pendencia ?? null,

        tipo_vaga: tipo_cargo.toUpperCase(),
        cargo_vaga: cargoVaga,
        informacoes_adicionais: form.informacoes_adicionais,
        detalhe_para_quadro_de_historico_por_ano: form.detalhe_para_quadro_de_historico_por_ano,

        texto_sei: form.texto_sei ?? "",
        modelo_portaria: form.modelo_portaria ?? null,
    };
}
