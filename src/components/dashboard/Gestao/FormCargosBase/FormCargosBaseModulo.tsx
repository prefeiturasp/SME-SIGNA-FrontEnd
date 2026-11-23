"use client";

import React from "react";
import CabecalhoPassoCargoBase from "./CabecalhoPassoCargoBase";

const FormCargosBaseModulo: React.FC = () => {
  return (
   
      <CabecalhoPassoCargoBase
        title="Módulo do cargo"
        subtitle="Configure os valores utilizados no cálculo do módulo para cada critério. Adicione as faixas ou os tipos de unidade e informe o valor correspondente."
      />     
  );
};

export default FormCargosBaseModulo;
