import { InputField, SelectField } from '@/components/ui/FieldsForm';
import { InfoCircleOutlined } from "@ant-design/icons";
import React from 'react';
import { useFormContext } from 'react-hook-form';
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Textarea } from '@/components/ui/textarea';
import { Tooltip } from 'antd';

export const ArtigoOpcoes = [
  { value: 'a', label: 'a — “na EMEF …”' },
  { value: 'o', label: 'o — “no CEI …”' },
];

interface FormUnidadeProps {
  /** Código da UE vindo do EOL: não pode ser trocado no cadastro. */
  codigoUeBloqueado?: boolean;
  codigoHierarquicoBloqueado?: boolean;
  /** Enquanto o EH é buscado no EOL. */
  isLoadingCodigoHierarquico?: boolean;
}

const FormUnidade: React.FC<FormUnidadeProps> = ({
  codigoUeBloqueado = false,
  codigoHierarquicoBloqueado = false,
  isLoadingCodigoHierarquico = false,
}) => {
  const { register, control } = useFormContext();

  return (
    <>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-x-4 gap-y-2">
        <div className="md:col-span-2">
          <InputField
            register={register}
            control={control}
            name="nome"
            label={<>
              <span className='required'>Nome oficial da unidade*</span>
              <Tooltip title="Nome utilizado nos textos publicados (lauda e texto SEI)." placement="right">
                <InfoCircleOutlined className='ml-2' style={{ color: "#B22B2A" }} />
              </Tooltip>
            </>}
            placeholder="Digite o nome oficial da unidade..."
            dataTestId="input-nome"
            maxLength={255}
          />
        </div>

        <InputField
          register={register}
          control={control}
          name="codigo_hierarquico"
          label="Código hierárquico (EH)*"
          placeholder={isLoadingCodigoHierarquico ? "Buscando no EOL..." : "Digite os 15 dígitos do EH..."}
          disabled={isLoadingCodigoHierarquico || codigoHierarquicoBloqueado}
          dataTestId="input-codigo_hierarquico"
          maxLength={15}
        />

        <InputField
          register={register}
          control={control}
          name="codigo_ue"
          label={<>
            <span>Código da UE (EOL)</span>
            <Tooltip title="Apenas dígitos. O X no fim indica unidade antiga cujo código foi reaproveitado." placement="right">
              <InfoCircleOutlined className='ml-2' style={{ color: "#B22B2A" }} />
            </Tooltip>
          </>}
          placeholder="Digite o código da UE..."
          disabled={codigoUeBloqueado}
          dataTestId="input-codigo_ue"
          maxLength={20}
        />

        <InputField
          register={register}
          control={control}
          name="dre"
          label="DRE*"
          placeholder="Digite a DRE..."
          dataTestId="input-dre"
          maxLength={255}
        />

        <InputField
          register={register}
          control={control}
          name="tipo_ue"
          label="Tipo de UE*"
          placeholder="Ex.: EMEF, CEI..."
          dataTestId="input-tipo_ue"
          maxLength={20}
        />

        <InputField
          register={register}
          control={control}
          name="distrito"
          label="Distrito"
          placeholder="Digite o distrito..."
          dataTestId="input-distrito"
          maxLength={100}
        />

        <SelectField
          register={register}
          control={control}
          name="artigo"
          label={<>
            <span className='required'>Artigo*</span>
            <Tooltip title="Define a preposição usada antes do nome nos textos: “na EMEF …” ou “no CEI …”." placement="right">
              <InfoCircleOutlined className='ml-2' style={{ color: "#B22B2A" }} />
            </Tooltip>
          </>}
          placeholder="Selecione"
          dataTestId="input-artigo"
          options={ArtigoOpcoes}
        />

        <InputField
          register={register}
          control={control}
          name="codigo_hierarquico_ate_2018"
          label="EH até maio de 2018"
          placeholder="Digite o EH anterior..."
          dataTestId="input-codigo_hierarquico_ate_2018"
          maxLength={50}
        />
      </div>

      <FormField
        control={control}
        name="observacoes"
        render={({ field }) => (
          <FormItem>
            <FormLabel className="text-[#313131] font-bold">
              Observações
            </FormLabel>
            <FormControl>
              <Textarea
                rows={4}
                placeholder="Digite informações adicionais..."
                value={field.value ?? ""}
                onChange={(event) => field.onChange(event.target.value)}
                data-testid="input-observacoes"
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
    </>
  );
};

export default FormUnidade;
