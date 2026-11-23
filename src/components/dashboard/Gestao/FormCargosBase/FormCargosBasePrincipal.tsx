import { InputField, SelectField } from '@/components/ui/FieldsForm';
import React from 'react';
import { useFormContext } from 'react-hook-form';
import { InfoCircleOutlined } from "@ant-design/icons";
import { Tooltip } from 'antd';
import { FormControl, FormField, FormLabel, FormItem, FormMessage } from '@/components/ui/form';
import { Combobox } from '@/components/ui/Combobox';
import { Textarea } from '@/components/ui/textarea';
import { StatusOpcoes, CargosBaseGrupamento, SituacaoFuncionalOpcoes } from '../FiltroDeCargosBase/FiltroDeCargosBase';
import { ICargoType } from '@/types/cargos';
import CabecalhoPassoCargoBase from './CabecalhoPassoCargoBase';

interface Props {
  readonly CargosBaseOpcoes?: ICargoType[];
  readonly isEditing?: boolean;
  readonly isLoading?: boolean;
}

const FormCargosBasePrincipal: React.FC<Props> = ({ CargosBaseOpcoes = [], isEditing = false, isLoading = false }) => {
  const { register, control, setValue } = useFormContext();

  return (
    <>
      <CabecalhoPassoCargoBase
        title="Informações do cargo"
        subtitle="Dados de identificação e classificação funcional."
      />
      <div className="grid grid-cols-1 md:grid-cols-2 gap-x-4 gap-y-4">
        <div className="md:col-span-2">
          <FormField
            control={control}
            name="codigo_cargo"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="required text-[#313131] font-bold">
                  Código do cargo no EOL
                </FormLabel>
                <FormControl>
                  <Combobox
                    disabled={isEditing || isLoading}
                    options={CargosBaseOpcoes.map(
                      (cargo: ICargoType) => ({
                        label: cargo.nomeCargo,
                        value: cargo.codigoCargo.toString(),
                      })
                    )}
                    value={field.value}
                    onChange={(value) => {
                      field.onChange(value);
                      const nomeCargo = CargosBaseOpcoes.find(cargo => cargo.codigoCargo.toString() === value)?.nomeCargo || "";
                      setValue("descricao_completa", nomeCargo, { shouldValidate: true });
                      setValue("descricao_eol", nomeCargo, { shouldValidate: true });
                    }}
                    placeholder="Selecione"
                    data-testid="select-codigo-cargo-eol"
                  />
                </FormControl>
                <FormMessage showBlankSpace={false} />
              </FormItem>
            )}
          />
        </div>

        <InputField
          register={register}
          control={control}
          name="descricao_completa"
          label="Descrição Completa"
          placeholder="Digite ..."
          dataTestId="input-descricao_completa"
          type="text"
          showBlankSpace={false}
        />

        <InputField
          register={register}
          control={control}
          name="descricao_eol"
          label="Descrição EOL"
          dataTestId="input-descricao_eol"
          type="text"
          disabled
          showBlankSpace={false}
        />

        <SelectField
          register={register}
          control={control}
          name="grupamento"
          label="Grupamento"
          placeholder="Selecione"
          dataTestId="input-grupamento"
          options={CargosBaseGrupamento.map((item) => ({
            value: item.codigo,
            label: item.nome,
          }))}
          showBlankSpace={false}
        />

        <InputField
          register={register}
          control={control}
          name="descricao_resumida"
          label={
            <>
              Descrição resumida
              <Tooltip title="Aparece em listagens e resumos." placement="top">
                <InfoCircleOutlined
                  className="ml-2"
                  style={{ color: "#B22B2A" }}
                  data-testid="tooltip-descricao-resumida"
                />
              </Tooltip>
            </>
          }
          placeholder="Exemplo: Diretor"
          dataTestId="input-descricao_resumida"
          type="text"
          showBlankSpace={false}
        />

        <SelectField
          register={register}
          control={control}
          name="situacao_funcional"
          label="Situação funcional"
          placeholder="Selecione"
          dataTestId="input-situacao_funcional"
          options={SituacaoFuncionalOpcoes.map((item) => ({
            value: item.codigo,
            label: item.nome,
          }))}
          showBlankSpace={false}
        />

        <SelectField
          register={register}
          control={control}
          name="status"
          label="Status"
          placeholder="Selecione"
          dataTestId="input-status"
          options={StatusOpcoes.map((item) => ({
            value: item.codigo,
            label: item.nome,
          }))}
          showBlankSpace={false}
        />

        <div className="md:col-span-2">
          <FormField
            control={control}
            name="provimento"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-[#313131] font-bold">
                  Provimento
                </FormLabel>
                <FormControl>
                  <Textarea
                    {...field}
                    rows={4}
                    value={field.value ?? ""}
                    placeholder="Digite o provimento do cargo..."
                    data-testid="input-provimento"
                  />
                </FormControl>
                <FormMessage showBlankSpace={false} />
              </FormItem>
            )}
          />
        </div>
      </div>
    </>
  );
};

export default FormCargosBasePrincipal;
