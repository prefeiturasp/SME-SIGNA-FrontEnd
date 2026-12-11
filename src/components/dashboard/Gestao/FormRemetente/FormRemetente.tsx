'use client'

import React from 'react';
import { Alert } from 'antd';
import { TriangleAlert } from 'lucide-react';
import { useFormContext, type Control, type FieldPath } from 'react-hook-form';
import FundoBranco from '@/components/dashboard/FundoBranco/QuadroBranco';
import { DateRangePickerField, InputField } from '@/components/ui/FieldsForm';
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Textarea } from '@/components/ui/textarea';
import type { FormSchemaRemetenteData } from './FormSchemaRemetente';

const TituloSecao: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <h2 className="text-[20px] font-bold pb-4">{children}</h2>
);

interface TextareaFieldProps {
  control: Control<FormSchemaRemetenteData>;
  name: FieldPath<FormSchemaRemetenteData>;
  label: string;
}

const TextareaField: React.FC<TextareaFieldProps> = ({ control, name, label }) => (
  <FormField
    control={control}
    name={name}
    render={({ field }) => (
      <FormItem>
        <FormLabel className="text-[#313131] font-bold">{label}</FormLabel>
        <FormControl>
          <Textarea
            rows={3}
            value={typeof field.value === 'string' ? field.value : ''}
            onChange={(event) => field.onChange(event.target.value)}
            onBlur={field.onBlur}
            data-testid={`input-${name}`}
          />
        </FormControl>
        <FormMessage />
      </FormItem>
    )}
  />
);

/** Seções da tela "Edição de remetentes". */
const FormRemetente: React.FC = () => {
  const { register, control } = useFormContext<FormSchemaRemetenteData>();

  return (
    <>
      <FundoBranco className="mt-8">
        <Alert
          className="mb-4"
          title="Portarias já geradas não serão alteradas."
          type="warning"
          showIcon
          icon={<TriangleAlert style={{ color: '#B7A100' }} className="w-[20px] h-[20px]" />}
          data-testid="alerta-portarias-geradas"
        />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center bg-[#F1F5F9] rounded-lg p-4">
          <div>
            <p className="text-[18px] font-bold pb-1">Período de vigência</p>
            <p className="text-[14px]">
              As alterações ficarão vigentes até a data final selecionada. Para manter as alterações por
              tempo indeterminado, deixe o campo de data em branco.
            </p>
          </div>
          <div data-testid="input-periodo">
            <DateRangePickerField
              control={control}
              name="periodo"
              label="Selecione o período de vigência"
              placeholder="00/00/0000"
            />
          </div>
        </div>
      </FundoBranco>

      <FundoBranco className="mt-4">
        <TituloSecao>Identificação do remetente</TituloSecao>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-4">
          <div className="md:col-span-2">
            <InputField
              register={register}
              control={control}
              name="nome_assinante"
              label="Nome completo"
              dataTestId="input-nome_assinante"
              maxLength={255}
            />
          </div>
          <InputField
            register={register}
            control={control}
            name="cargo"
            label="Cargo"
            dataTestId="input-cargo"
            maxLength={255}
          />
          <InputField
            register={register}
            control={control}
            name="orgao"
            label="Assinatura/órgão"
            dataTestId="input-orgao"
            maxLength={255}
          />
          <InputField
            register={register}
            control={control}
            name="descricao_introducao"
            label="Descrição do cargo para introduções"
            dataTestId="input-descricao_introducao"
            maxLength={255}
          />
          <InputField
            register={register}
            control={control}
            name="setor_responsavel"
            label="Setor responsável"
            dataTestId="input-setor_responsavel"
            maxLength={255}
          />
        </div>
      </FundoBranco>

      <FundoBranco className="mt-4">
        <TituloSecao>Texto para documentos</TituloSecao>
        <div className="flex flex-col gap-2">
          <TextareaField control={control} name="cabecalho_laudas" label="Cabeçalho para laudas" />
          <TextareaField control={control} name="cabecalho_laudas_2" label="Cabeçalho 2 para laudas" />
          <TextareaField control={control} name="cabecalho_folhas_info" label="Cabeçalho para folhas info" />
        </div>
      </FundoBranco>

      <FundoBranco className="mt-4 mb-4">
        <TituloSecao>Textos para ofícios</TituloSecao>
        <div className="flex flex-col gap-2">
          <TextareaField control={control} name="cabecalho_oficios" label="Cabeçalho para ofícios" />
          <TextareaField control={control} name="rodape_oficios" label="Rodapé para ofícios" />
        </div>
      </FundoBranco>
    </>
  );
};

export default FormRemetente;
