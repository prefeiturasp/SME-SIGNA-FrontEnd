"use client";

import React from "react";
import { Steps } from "antd";

export const PASSOS_CARGO_BASE = [
  { title: "Informações do cargo" },
  { title: "Utilização do cargo" },
  { title: "Módulo do cargo" },
];

interface Props {
  readonly current: number;
  readonly className?: string;
}

const StepperCargoBase: React.FC<Props> = ({ current, className }) => {
  return (
    <div className={className} data-testid="stepper-cargo-base">
      <Steps
        orientation="horizontal"
        titlePlacement="vertical"
        current={current}
        items={PASSOS_CARGO_BASE}
      />
    </div>
  );
};

export default StepperCargoBase;
