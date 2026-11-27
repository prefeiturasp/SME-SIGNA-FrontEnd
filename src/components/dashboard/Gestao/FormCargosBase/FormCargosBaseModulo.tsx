"use client";

import React, { useId, useMemo } from "react";
import { Select } from "antd";
import { Trash2 } from "lucide-react";
import {
  Controller,
  get,
  useFieldArray,
  useFormContext,
  useFormState,
  type FieldPath,
} from "react-hook-form";
import CabecalhoPassoCargoBase from "./CabecalhoPassoCargoBase";
import type { createFormSchemaCargosBaseData } from "./createFormSchemaCargosBase";
import type { CriterioFaixaModulo } from "@/types/modulo-cargo";
import {
  CAMPO_ERRO_GERAL_MODULO,
  CRITERIOS_FAIXA_MODULO,
  novaFaixaModuloForm,
  novoTipoUeModuloForm,
} from "@/utils/gestao/moduloCargo";
import { useBuscarTiposUnidadeEducacional } from "@/hooks/useBuscarTiposUnidadeEducacional";

export { CRITERIOS_FAIXA_MODULO } from "@/utils/gestao/moduloCargo";

type CampoFormulario = FieldPath<createFormSchemaCargosBaseData>;

const CLASSE_INPUT =
  "flex h-10 w-full border border-[#dadada] bg-background px-3 py-2 text-sm font-medium rounded-[4px] outline-hidden focus:bg-[#E8F0FE] focus:border-[#ced4da]";

const CLASSE_INPUT_ERRO = "border-[#B22B2A]";

const somenteNumeros = (valor: string) => valor.replaceAll(/\D/g, "");

const useMensagemErro = (nome: string): string | undefined => {
  const { errors } = useFormState<createFormSchemaCargosBaseData>({
    name: nome as CampoFormulario,
  });
  const mensagem = get(errors, `${nome}.message`);
  return typeof mensagem === "string" ? mensagem : undefined;
};

const MensagemErro: React.FC<{ mensagem?: string; testId: string }> = ({ mensagem, testId }) =>
  mensagem ? (
    <p className="text-[12px] text-[#B22B2A]" data-testid={testId}>
      {mensagem}
    </p>
  ) : null;

const useLimparErroGeral = () => {
  const { clearErrors } = useFormContext<createFormSchemaCargosBaseData>();
  return () => clearErrors(CAMPO_ERRO_GERAL_MODULO as CampoFormulario);
};

const BotaoExcluir: React.FC<{ onClick: () => void; testId: string }> = ({ onClick, testId }) => (
  <button
    type="button"
    aria-label="Excluir linha"
    className="mt-9 shrink-0 self-start text-[#B22B2A] hover:opacity-80"
    onClick={onClick}
    data-testid={testId}
  >
    <Trash2 size={20} />
  </button>
);

const CampoNumero: React.FC<{
  nome: string;
  label: string;
  placeholder: string;
  testId: string;
}> = ({ nome, label, placeholder, testId }) => {
  const id = useId();
  const { control } = useFormContext<createFormSchemaCargosBaseData>();
  const mensagem = useMensagemErro(nome);
  const limparErroGeral = useLimparErroGeral();

  return (
    <div className="flex flex-col gap-2 flex-1 min-w-0">
      <label htmlFor={id} className="text-[14px] text-[#313131] font-bold">
        {label}
      </label>
      <Controller
        control={control}
        name={nome as CampoFormulario}
        render={({ field }) => (
          <input
            id={id}
            className={`${CLASSE_INPUT} ${mensagem ? CLASSE_INPUT_ERRO : ""}`}
            inputMode="numeric"
            value={typeof field.value === "string" ? field.value : ""}
            placeholder={placeholder}
            aria-invalid={!!mensagem}
            onBlur={field.onBlur}
            onChange={(e) => {
              field.onChange(somenteNumeros(e.target.value));
              limparErroGeral();
            }}
            data-testid={testId}
          />
        )}
      />
      <MensagemErro mensagem={mensagem} testId={`erro-${testId}`} />
    </div>
  );
};

const BlocoCriterio: React.FC<{
  titulo: string;
  descricao: string;
  children: React.ReactNode;
  testId: string;
}> = ({ titulo, descricao, children, testId }) => (
  <section className="rounded-[4px] border border-[#DADADA] p-4" data-testid={testId}>
    <p className="text-[18px] font-bold">{titulo}</p>
    <p className="text-[14px] pb-4">{descricao}</p>
    <div className="flex flex-col gap-4">{children}</div>
  </section>
);

const BotaoAdicionar: React.FC<{ onClick: () => void; children: React.ReactNode; testId: string }> = ({
  onClick,
  children,
  testId,
}) => (
  <button
    type="button"
    className="self-start text-[14px] font-bold text-[#B22B2A] hover:underline"
    onClick={onClick}
    data-testid={testId}
  >
    {children}
  </button>
);

const BlocoFaixas: React.FC<{ chave: CriterioFaixaModulo; titulo: string; descricao: string }> = ({
  chave,
  titulo,
  descricao,
}) => {
  const { control } = useFormContext<createFormSchemaCargosBaseData>();
  const { fields, append, remove } = useFieldArray({ control, name: `modulo.${chave}` });
  const limparErroGeral = useLimparErroGeral();

  return (
    <BlocoCriterio titulo={titulo} descricao={descricao} testId={`bloco-modulo-${chave}`}>
      {fields.map((faixa, indice) => (
        <div key={faixa.id} className="flex gap-4" data-testid={`faixa-${chave}-${indice}`}>
          <CampoNumero
            nome={`modulo.${chave}.${indice}.valor_inicial`}
            label="De"
            placeholder="Exemplo: 1"
            testId={`input-${chave}-de-${indice}`}
          />
          <CampoNumero
            nome={`modulo.${chave}.${indice}.valor_final`}
            label="Até"
            placeholder="Exemplo: 10"
            testId={`input-${chave}-ate-${indice}`}
          />
          <CampoNumero
            nome={`modulo.${chave}.${indice}.valor_modulo`}
            label="Valor do módulo"
            placeholder="Exemplo: 2"
            testId={`input-${chave}-valor-${indice}`}
          />
          <BotaoExcluir
            onClick={() => {
              remove(indice);
              limparErroGeral();
            }}
            testId={`btn-excluir-faixa-${chave}-${indice}`}
          />
        </div>
      ))}
      <BotaoAdicionar
        onClick={() => append(novaFaixaModuloForm())}
        testId={`btn-adicionar-faixa-${chave}`}
      >
        + Adicionar faixa
      </BotaoAdicionar>
    </BlocoCriterio>
  );
};

const CampoTiposUe: React.FC<{
  nome: string;
  opcoes: { value: string; label: string }[];
  carregando: boolean;
  testId: string;
}> = ({ nome, opcoes, carregando, testId }) => {
  const { control } = useFormContext<createFormSchemaCargosBaseData>();
  const mensagem = useMensagemErro(nome);
  const limparErroGeral = useLimparErroGeral();

  return (
    <div className="flex flex-col gap-2 flex-1 min-w-0">
      <span className="text-[14px] text-[#313131] font-bold">Tipos de UE</span>
      <Controller
        control={control}
        name={nome as CampoFormulario}
        render={({ field }) => (
          <Select
            mode="multiple"
            allowClear
            size="large"
            placeholder="Selecione"
            options={opcoes}
            loading={carregando}
            status={mensagem ? "error" : undefined}
            value={Array.isArray(field.value) ? (field.value as string[]) : []}
            onBlur={field.onBlur}
            onChange={(tipos: string[]) => {
              field.onChange(tipos);
              limparErroGeral();
            }}
            aria-label="Tipos de UE"
            data-testid={testId}
          />
        )}
      />
      <MensagemErro mensagem={mensagem} testId={`erro-${testId}`} />
    </div>
  );
};

const BlocoTiposUe: React.FC = () => {
  const { control } = useFormContext<createFormSchemaCargosBaseData>();
  const { fields, append, remove } = useFieldArray({
    control,
    name: "modulo.tipos_unidade_educacional",
  });
  const limparErroGeral = useLimparErroGeral();
  const { data: tiposUe = [], isLoading, isError } = useBuscarTiposUnidadeEducacional();

  const opcoes = useMemo(
    () => tiposUe.map((tipo) => ({ value: tipo.codigo, label: tipo.descricao })),
    [tiposUe]
  );

  return (
    <BlocoCriterio
      titulo="Tipo de Unidade Educacional"
      descricao="Agrupe os tipos de unidade educacional que compartilham o mesmo valor do módulo."
      testId="bloco-modulo-tipo-ue"
    >
      <MensagemErro
        mensagem={isError ? "Não conseguimos carregar os tipos de UE. Por favor, tente novamente." : undefined}
        testId="erro-carregar-tipos-ue"
      />
      {fields.map((config, indice) => (
        <div key={config.id} className="flex gap-4" data-testid={`config-ue-${indice}`}>
          <CampoTiposUe
            nome={`modulo.tipos_unidade_educacional.${indice}.tipos_ue`}
            opcoes={opcoes}
            carregando={isLoading}
            testId={`select-tipos-ue-${indice}`}
          />
          <CampoNumero
            nome={`modulo.tipos_unidade_educacional.${indice}.valor_modulo`}
            label="Valor do módulo"
            placeholder="Exemplo: 2"
            testId={`input-tipo-ue-valor-${indice}`}
          />
          <BotaoExcluir
            onClick={() => {
              remove(indice);
              limparErroGeral();
            }}
            testId={`btn-excluir-config-ue-${indice}`}
          />
        </div>
      ))}
      <BotaoAdicionar onClick={() => append(novoTipoUeModuloForm())} testId="btn-adicionar-config-ue">
        + Adicionar configuração
      </BotaoAdicionar>
    </BlocoCriterio>
  );
};

const FormCargosBaseModulo: React.FC = () => {
  const mensagemErroGeral = useMensagemErro(CAMPO_ERRO_GERAL_MODULO);

  return (
    <>
      <CabecalhoPassoCargoBase
        title="Módulo do cargo"
        subtitle="Configure os valores utilizados no cálculo do módulo para cada critério. Adicione as faixas ou os tipos de unidade e informe o valor correspondente."
      />
      <div className="flex flex-col gap-4">
        {mensagemErroGeral ? (
          <p
            role="alert"
            className="rounded-[4px] border border-[#B22B2A] bg-[#FDECEC] p-3 text-[14px] text-[#B22B2A]"
            data-testid="erro-geral-modulo"
          >
            {mensagemErroGeral}
          </p>
        ) : null}
        {CRITERIOS_FAIXA_MODULO.map((criterio) => (
          <BlocoFaixas
            key={criterio.chave}
            chave={criterio.chave}
            titulo={criterio.titulo}
            descricao={criterio.descricao}
          />
        ))}
        <BlocoTiposUe />
      </div>
    </>
  );
};

export default FormCargosBaseModulo;
