import { InputField, SelectField } from '@/components/ui/FieldsForm';
import { InfoCircleOutlined } from "@ant-design/icons";
import React, { useMemo } from 'react';
import { useFormContext, useWatch } from 'react-hook-form';
import { useBuscarOpcoesFiltroUnidades } from '@/hooks/useBuscarOpcoesFiltroUnidades';
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Textarea } from '@/components/ui/textarea';
import { Tooltip } from 'antd';

export const ArtigoOpcoes = [
  { value: 'a', label: 'a — “na EMEF …”' },
  { value: 'o', label: 'o — “no CEI …”' },
];

// O fundo padrão da tooltip do antd é semitransparente e deixa o campo em
// foco aparecer por baixo do texto.
const COR_TOOLTIP = "#333638";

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
  const { data: opcoes, isLoading: isLoadingDres } = useBuscarOpcoesFiltroUnidades();
  const dreAtual = useWatch({ control, name: "dre" }) as string | undefined;

  // DREs já cadastradas. A DRE da unidade entra na lista mesmo que não esteja.
  const dresOpcoes = useMemo(() => {
    const dres = opcoes?.dres ?? [];
    const lista = dreAtual && !dres.includes(dreAtual) ? [...dres, dreAtual] : dres;
    return lista.map((dre) => ({ value: dre, label: dre }));
  }, [opcoes, dreAtual]);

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
              <Tooltip title="Nome utilizado na composição dos textos de lauda e SEI." placement="right" color={COR_TOOLTIP}>
                <InfoCircleOutlined className='ml-2' style={{ color: "#B22B2A" }} />
              </Tooltip>
            </>}
            placeholder="Exemplo: João da Silva, Prof."
            dataTestId="input-nome"
            maxLength={255}
          />
        </div>

        <InputField
          register={register}
          control={control}
          name="codigo_hierarquico"
          label="Código hierárquico (EH)*"
          placeholder={isLoadingCodigoHierarquico ? "Buscando no EOL..." : "Exemplo: 000000000000000"}
          disabled={isLoadingCodigoHierarquico || codigoHierarquicoBloqueado}
          dataTestId="input-codigo_hierarquico"
          maxLength={15}
        />

        <InputField
          register={register}
          control={control}
          name="codigo_ue"
          label={<>
            <span>Código EOL</span>
            <Tooltip title="Apenas dígitos. O X no fim indica unidade antiga cujo código foi reaproveitado." placement="right" color={COR_TOOLTIP}>
              <InfoCircleOutlined className='ml-2' style={{ color: "#B22B2A" }} />
            </Tooltip>
          </>}
          placeholder="Exemplo: 000000"
          disabled={codigoUeBloqueado}
          dataTestId="input-codigo_ue"
          maxLength={20}
        />

        <SelectField
          register={register}
          control={control}
          name="dre"
          label="DRE*"
          placeholder="Selecione"
          dataTestId="input-dre"
          options={dresOpcoes}
          isLoading={isLoadingDres}
        />

        <InputField
          register={register}
          control={control}
          name="tipo_ue"
          label="Tipo de UE*"
          placeholder="Exemplo: EMEF, CEI..."
          dataTestId="input-tipo_ue"
          maxLength={20}
        />

        <InputField
          register={register}
          control={control}
          name="distrito"
          label="Distrito"
          placeholder="Exemplo: Cidade Jardim"
          dataTestId="input-distrito"
          maxLength={100}
        />

        <SelectField
          register={register}
          control={control}
          name="artigo"
          label={<>
            <span className='required'>Artigo*</span>
            <Tooltip title="Define como o nome da unidade educacional será apresentado nos textos, por exemplo: “na EMEF” ou “no CEI”." placement="right" color={COR_TOOLTIP}>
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
          label="Estrutura hierárquica"
          placeholder="Exemplo: 000000000000000"
          description="Insira o EH válido até o ano de 2018."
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
