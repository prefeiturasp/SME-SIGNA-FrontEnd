"use client";

import React, { useEffect, useMemo } from "react";
import { useFormContext, useWatch } from "react-hook-form";
import { DatePicker, Tooltip } from "antd";
import dayjs from "dayjs";
import { Info, Search, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { InputField } from "@/components/ui/FieldsForm";
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { MultiSelectCheckbox } from "@/components/ui/multi-select-checkbox";
import { cn } from "@/lib/utils";
import { useOpcoesFiltroRelatorio } from "@/hooks/useOpcoesFiltroRelatorio";
import { OpcaoRelatorio, TipoConsultaRelatorio } from "@/types/relatorio";
import {
  OPCOES_CESSACAO_POR_REMOCAO,
  SITUACOES_DOC,
  TIPOS_CONSULTA,
  gerarAnosPortaria,
  periodoDesabilitado,
  possuiFiltros,
} from "@/utils/relatorios/relatorio";
import { SchemaFiltroDeRelatoriosData } from "./schemaFiltroDeRelatorios";

type CampoMultiplo =
  | "cessacao_por_remocao"
  | "codigos_dre"
  | "tipos_unidade"
  | "codigos_ue"
  | "cargos"
  | "status_publicacao"
  | "anos_portaria"
  | "tipos_impedimento"
  | "titulos";

interface MultiSelectFormFieldProps {
  name: CampoMultiplo;
  label: string;
  options: OpcaoRelatorio[];
  searchable?: boolean;
  selectAllLabel?: string;
  showSelectAll?: boolean;
  disabled?: boolean;
  isLoading?: boolean;
  onValueChange?: (value: string[]) => void;
}

const MultiSelectFormField: React.FC<MultiSelectFormFieldProps> = ({
  name,
  label,
  options,
  searchable,
  selectAllLabel,
  showSelectAll,
  disabled,
  isLoading,
  onValueChange,
}) => {
  const { control } = useFormContext<SchemaFiltroDeRelatoriosData>();

  return (
    <FormField
      control={control}
      name={name}
      render={({ field }) => (
        <FormItem>
          <FormLabel className="text-[#313131] font-bold">{label}</FormLabel>
          <FormControl>
            <MultiSelectCheckbox
              data-testid={`select-${name}`}
              options={options}
              value={field.value ?? []}
              onChange={(value) => {
                field.onChange(value);
                onValueChange?.(value);
              }}
              searchable={searchable}
              selectAllLabel={selectAllLabel}
              showSelectAll={showSelectAll}
              disabled={disabled}
              isLoading={isLoading}
            />
          </FormControl>
          <FormMessage showBlankSpace={false} />
        </FormItem>
      )}
    />
  );
};

export const TOOLTIP_PERIODO =
  "Informe apenas a data inicial para definir um período até ulterior deliberação (sem data de término). Para um período fechado, informe as datas inicial e final.";

interface Props {
  onClear: () => void;
  onTrocarTipo: (tipo: TipoConsultaRelatorio) => void;
  isLoading?: boolean;
}

const FiltroDeRelatorios: React.FC<Props> = ({ onClear, onTrocarTipo, isLoading = false }) => {
  const { control, register, setValue, getValues } = useFormContext<SchemaFiltroDeRelatoriosData>();
  const valores = useWatch({ control }) as Partial<SchemaFiltroDeRelatoriosData>;

  const tipo = valores.tipo ?? "DESIGNACAO";
  const codigosDre = useMemo(() => valores.codigos_dre ?? [], [valores.codigos_dre]);
  const semPeriodo = periodoDesabilitado(valores.status_publicacao);
  const temFiltros = possuiFiltros(valores);

  const {
    opcoesDre,
    opcoesTipoUnidade,
    opcoesUe,
    opcoesCargo,
    opcoesImpedimento,
    opcoesTitulo,
    carregando,
  } = useOpcoesFiltroRelatorio(codigosDre);

  const anosPortaria = useMemo(() => gerarAnosPortaria(), []);

  // Mantém só as unidades que ainda pertencem às DREs selecionadas.
  useEffect(() => {
    if (carregando.ue) return;
    const selecionadas = getValues("codigos_ue") ?? [];
    const validas = new Set(opcoesUe.map((opt) => opt.value));
    const restantes = selecionadas.filter((codigo) => validas.has(codigo));
    if (restantes.length !== selecionadas.length) {
      setValue("codigos_ue", restantes, { shouldDirty: true });
    }
  }, [opcoesUe, carregando.ue, getValues, setValue]);

  // "Aguardando publicação" não tem data de publicação: descarta o período.
  useEffect(() => {
    if (semPeriodo && getValues("periodo")) {
      setValue("periodo", null, { shouldDirty: true });
    }
  }, [semPeriodo, getValues, setValue]);

  return (
    <>
      <p className="text-[20px] font-bold pt-1 pb-1">Filtros</p>
      <p className="text-[14px] font-normal pt-1 pb-6">Utilize os filtros para gerar os relatórios.</p>

      <div className="mb-6">
        <p className="text-[14px] font-bold text-[#313131] mb-2">Tipo de consulta</p>
        <div
          role="tablist"
          aria-label="Tipo de consulta"
          className="inline-flex rounded-lg border border-[#dadada] bg-white p-1"
        >
          {TIPOS_CONSULTA.map((opcao) => {
            const ativo = tipo === opcao.value;
            return (
              <button
                key={opcao.value}
                type="button"
                role="tab"
                aria-selected={ativo}
                data-testid={`tipo-consulta-${opcao.value}`}
                onClick={() => !ativo && onTrocarTipo(opcao.value)}
                className={cn(
                  "min-w-[130px] rounded-md px-6 py-1.5 text-[14px] transition-colors",
                  ativo ? "bg-[#B22B2A] font-bold text-white" : "text-[#313131] hover:bg-[#F5F5F5]"
                )}
              >
                {opcao.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="w-full grid grid-cols-1 md:grid-cols-3 gap-x-4 gap-y-2">
        {tipo === "CESSACAO" && (
          <MultiSelectFormField
            name="cessacao_por_remocao"
            label="Cessação por remoção"
            options={OPCOES_CESSACAO_POR_REMOCAO}
            showSelectAll={false}
          />
        )}

        <MultiSelectFormField
          name="codigos_dre"
          label="Diretoria Regional de Educação (DRE)"
          options={opcoesDre}
          isLoading={carregando.dre}
          searchable
        />

        <InputField
          register={register}
          control={control}
          name="numero_sei"
          label="Número SEI"
          placeholder="1234.5678/9012345-6"
          data-testid="input-numero-sei"
          mask="9999.9999/9999999-9"
          showBlankSpace={false}
        />

        <MultiSelectFormField
          name="tipos_unidade"
          label="Tipo de unidade"
          options={opcoesTipoUnidade}
          isLoading={carregando.tipoUnidade}
        />

        <MultiSelectFormField
          name="codigos_ue"
          label="Unidade Educacional"
          options={opcoesUe}
          isLoading={carregando.ue}
          disabled={codigosDre.length === 0}
          searchable
        />

        <InputField
          register={register}
          control={control}
          name="nome_substituto"
          label="Nome do substituto"
          placeholder="Exemplo: João da Silva"
          data-testid="input-nome-substituto"
          showBlankSpace={false}
        />

        <InputField
          register={register}
          control={control}
          name="rf_substituto"
          label="RF do substituto"
          placeholder="123456"
          data-testid="input-rf-substituto"
          apenasNumeros
          maxLength={7}
          showBlankSpace={false}
        />

        <InputField
          register={register}
          control={control}
          name="nome_titular"
          label="Nome do titular"
          placeholder="Exemplo: João da Silva"
          data-testid="input-nome-titular"
          showBlankSpace={false}
        />

        <InputField
          register={register}
          control={control}
          name="rf_titular"
          label="RF do titular"
          placeholder="123456"
          data-testid="input-rf-titular"
          apenasNumeros
          maxLength={7}
          showBlankSpace={false}
        />

        <MultiSelectFormField
          name="cargos"
          label="Cargo"
          options={opcoesCargo}
          isLoading={carregando.cargo}
          searchable
          selectAllLabel="Selecionar todos"
        />

        <MultiSelectFormField
          name="status_publicacao"
          label="Situação do DOC"
          options={SITUACOES_DOC}
        />

        <InputField
          register={register}
          control={control}
          name="numero_portaria"
          label="Número da portaria"
          placeholder="1234567"
          data-testid="input-numero-portaria"
          apenasNumeros
          showBlankSpace={false}
        />

        <MultiSelectFormField
          name="anos_portaria"
          label="Ano da portaria"
          options={anosPortaria}
          selectAllLabel="Selecionar todos"
        />

        <FormField
          control={control}
          name="periodo"
          render={({ field }) => (
            <FormItem>
              <FormLabel
                className={cn(
                  "font-bold",
                  semPeriodo ? "text-[#9CA3B9]" : "text-[#313131]"
                )}
              >
                Período da designação
                <Tooltip title={TOOLTIP_PERIODO} placement="top">
                  <Info
                    className="ml-1 inline-block h-3.5 w-3.5 align-middle text-[#B22B2A]"
                    aria-label="Informações sobre o período"
                    data-testid="tooltip-periodo"
                  />
                </Tooltip>
              </FormLabel>
              <FormControl>
                <DatePicker.RangePicker
                  data-testid="input-periodo"
                  format="DD/MM/YYYY"
                  size="large"
                  placeholder={["00/00/0000", "00/00/0000"]}
                  allowEmpty={[false, true]}
                  disabled={semPeriodo}
                  value={
                    field.value?.from
                      ? [dayjs(field.value.from), field.value.to ? dayjs(field.value.to) : null]
                      : null
                  }
                  onChange={(datas) =>
                    field.onChange(
                      datas?.[0] ? { from: datas[0].toDate(), to: datas[1]?.toDate() } : null
                    )
                  }
                  onBlur={field.onBlur}
                  style={{ display: "flex", width: "100%", height: 40 }}
                />
              </FormControl>
              <p className={cn("text-[12px]", semPeriodo ? "text-[#9CA3B9]" : "text-[#42474A]")}>
                O período não restringe os registros que aguardam publicação.
              </p>
            </FormItem>
          )}
        />

        <MultiSelectFormField
          name="tipos_impedimento"
          label="Tipo de impedimento"
          options={opcoesImpedimento}
          isLoading={carregando.impedimento}
          searchable
        />

        {/* Desabilitado nas duas consultas: a aplicação ainda não tem o título para
            provimento do cargo (não é cadastrado nem gravado na designação). */}
        <MultiSelectFormField
          name="titulos"
          label="Título para provimento do cargo"
          options={opcoesTitulo}
          isLoading={carregando.titulo}
          disabled
          searchable
        />
      </div>

      <div className="flex justify-end gap-2 mt-6">
        <Button
          type="button"
          variant="outline"
          className="gap-2"
          disabled={!temFiltros}
          onClick={onClear}
          data-testid="btn-limpar-filtros"
        >
          <span className="font-bold">Limpar filtros</span>
          <X width={16} height={16} />
        </Button>
        <Button
          type="submit"
          variant="destructive"
          className="gap-2"
          disabled={!temFiltros || isLoading}
          data-testid="btn-gerar-relatorio"
        >
          <span className="font-bold">Gerar relatório</span>
          <Search width={16} height={16} />
        </Button>
      </div>
    </>
  );
};

export default FiltroDeRelatorios;
