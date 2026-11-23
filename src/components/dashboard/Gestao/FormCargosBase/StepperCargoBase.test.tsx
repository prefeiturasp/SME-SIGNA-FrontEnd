import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import StepperCargoBase, { PASSOS_CARGO_BASE } from "./StepperCargoBase";

const itensDoStepper = (container: HTMLElement) =>
  Array.from(container.querySelectorAll(".ant-steps-item"));

describe("StepperCargoBase", () => {
  it("mostra os três passos na ordem do cadastro", () => {
    render(<StepperCargoBase current={0} />);

    expect(PASSOS_CARGO_BASE.map((passo) => passo.title)).toEqual([
      "Informações do cargo",
      "Utilização do cargo",
      "Módulo do cargo",
    ]);
    expect(screen.getByText("Informações do cargo")).toBeInTheDocument();
    expect(screen.getByText("Utilização do cargo")).toBeInTheDocument();
    expect(screen.getByText("Módulo do cargo")).toBeInTheDocument();
  });

  it("marca o passo atual, os anteriores como concluídos e os seguintes como pendentes", () => {
    const { container } = render(<StepperCargoBase current={1} />);

    const [primeiro, segundo, terceiro] = itensDoStepper(container);
    expect(primeiro).toHaveClass("ant-steps-item-finish");
    expect(segundo).toHaveClass("ant-steps-item-process");
    expect(terceiro).toHaveClass("ant-steps-item-wait");
  });

  it("aplica a classe recebida no contêiner", () => {
    render(<StepperCargoBase current={0} className="w-full lg:w-1/2" />);

    expect(screen.getByTestId("stepper-cargo-base")).toHaveClass("w-full", "lg:w-1/2");
  });
});
