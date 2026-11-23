"use client";

import React from "react";
import { useFormContext, useWatch } from "react-hook-form";

interface Props {
  readonly title: string;
  readonly subtitle: string;
}

/**
 * Cabeçalho dos cards do cadastro de cargo base: título e subtítulo à esquerda
 * e, quando há cargo do EOL selecionado, o selo "Cargo: código - nome" à direita.
 */
const CabecalhoPassoCargoBase: React.FC<Props> = ({ title, subtitle }) => {
  const { control } = useFormContext();
  const codigoCargo = useWatch({ control, name: "codigo_cargo" });
  const descricaoEol = useWatch({ control, name: "descricao_eol" });
  const descricaoCompleta = useWatch({ control, name: "descricao_completa" });
  const nomeCargo = descricaoEol || descricaoCompleta;

  return (
    <div className="flex flex-col-reverse md:flex-row md:items-start md:justify-between gap-2 pb-6">
      <div>
        <p className="text-[20px] font-bold pt-1 pb-1">{title}</p>
        <p className="text-[14px] font-normal pt-1">{subtitle}</p>
      </div>
      {codigoCargo && (
        <span
          className="self-start shrink-0 md:whitespace-nowrap rounded-[4px] border border-[#DADADA] bg-[#F5F5F5] px-2 py-0.5 text-[14px] text-[#42474A]"
          data-testid="selo-cargo"
        >
          Cargo:{" "}
          <strong className="font-bold">
            {codigoCargo}
            {nomeCargo ? ` - ${nomeCargo}` : ""}
          </strong>
        </span>
      )}
    </div>
  );
};

export default CabecalhoPassoCargoBase;
