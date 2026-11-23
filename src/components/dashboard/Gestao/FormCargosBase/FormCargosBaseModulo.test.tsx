import { render, screen } from "@testing-library/react";
import { FormProvider, useForm } from "react-hook-form";
import { describe, expect, it } from "vitest";
import FormCargosBaseModulo from "./FormCargosBaseModulo";

function Wrapper({ valores }: Readonly<{ valores: Record<string, string> }>) {
  const form = useForm({ defaultValues: valores });
  return (
    <FormProvider {...form}>
      <FormCargosBaseModulo />
    </FormProvider>
  );
}

describe("FormCargosBaseModulo", () => {
  it("mostra o título e o subtítulo do passo de módulo do cargo", () => {
    render(<Wrapper valores={{ codigo_cargo: "", descricao_eol: "", descricao_completa: "" }} />);

    expect(screen.getByText("Módulo do cargo")).toBeInTheDocument();
    expect(
      screen.getByText(
        "Configure os valores utilizados no cálculo do módulo para cada critério. Adicione as faixas ou os tipos de unidade e informe o valor correspondente.",
      ),
    ).toBeInTheDocument();
  });

  it("mostra o selo do cargo selecionado", () => {
    render(<Wrapper valores={{ codigo_cargo: "3360", descricao_eol: "DIRETOR DE ESCOLA", descricao_completa: "" }} />);

    expect(screen.getByTestId("selo-cargo")).toHaveTextContent("Cargo: 3360 - DIRETOR DE ESCOLA");
  });
});
