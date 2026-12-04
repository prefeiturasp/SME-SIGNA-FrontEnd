import { InputField, MultiSelectField } from '@/components/ui/FieldsForm';
import React from 'react';
import { useFormContext } from 'react-hook-form';
import FiltroAcoes from '../../Designacao/FiltroAcoes/FiltroAcoes';
import { useBuscarOpcoesFiltroUnidades } from '@/hooks/useBuscarOpcoesFiltroUnidades';

interface Props {
  onClear?: () => void;
}

const paraOpcoes = (valores: string[] = []) =>
  valores.map((valor) => ({ value: valor, label: valor }));

const estaPreenchido = (valor: unknown) =>
  Array.isArray(valor) ? valor.length > 0 : valor !== undefined && valor !== "" && valor !== null;

const FiltroDeUnidades: React.FC<Props> = ({ onClear }) => {
  const { register, control, watch } = useFormContext();
  const { data: opcoes, isLoading: isLoadingOpcoes } = useBuscarOpcoesFiltroUnidades();

  const watchedValues = watch([
    "nome",
    "codigo_hierarquico",
    "codigo_ue",
    "dre",
    "tipo_ue",
  ]);

  const hasFilters = watchedValues.some(estaPreenchido);

  return (
    <>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-x-4">
        <div className="md:col-span-2">
          <InputField
            register={register}
            control={control}
            name="nome"
            label="Nome da unidade"
            placeholder="Digite o nome da unidade..."
            dataTestId="input-nome"
          />
        </div>
        <InputField
          register={register}
          control={control}
          name="codigo_hierarquico"
          label="Código hierárquico (EH)"
          placeholder="Digite o EH..."
          dataTestId="input-codigo_hierarquico"
          maxLength={15}
        />
        <InputField
          register={register}
          control={control}
          name="codigo_ue"
          label="Código da UE (EOL)"
          placeholder="Digite o código da UE..."
          dataTestId="input-codigo_ue"
        />
        <MultiSelectField
          control={control}
          name="dre"
          label="DRE"
          placeholder={isLoadingOpcoes ? "Carregando..." : "Selecione"}
          dataTestId="input-dre"
          disabled={isLoadingOpcoes}
          options={paraOpcoes(opcoes?.dres)}
        />
        <MultiSelectField
          control={control}
          name="tipo_ue"
          label="Tipo de UE"
          placeholder={isLoadingOpcoes ? "Carregando..." : "Selecione"}
          dataTestId="input-tipo_ue"
          disabled={isLoadingOpcoes}
          options={paraOpcoes(opcoes?.tipos_ue)}
        />
      </div>

      <FiltroAcoes hasFilters={hasFilters} onClear={onClear} />
    </>
  );
};

export default FiltroDeUnidades;
