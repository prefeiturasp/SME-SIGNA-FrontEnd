import { render, screen } from "@testing-library/react";
import { FormProvider, useForm } from "react-hook-form";
import { describe, expect, it } from "vitest";
import CabecalhoPassoCargoBase from "./CabecalhoPassoCargoBase";

function Wrapper({ valores }: Readonly<{ valores: Record<string, string> }>) {
  const form = useForm({ defaultValues: valores });
  return (
    <FormProvider {...form}>
      <CabecalhoPassoCargoBase title="Título" subtitle="Subtítulo" />
    </FormProvider>
  );
}

describe("CabecalhoPassoCargoBase", () => {
  it("mostra título e subtítulo sem selo quando não há cargo", () => {
    render(<Wrapper valores={{ codigo_cargo: "", descricao_eol: "", descricao_completa: "" }} />);

    expect(screen.getByText("Título")).toBeInTheDocument();
    expect(screen.getByText("Subtítulo")).toBeInTheDocument();
    expect(screen.queryByTestId("selo-cargo")).not.toBeInTheDocument();
  });

  it("mostra o selo com código e descrição do EOL", () => {
    render(
      <Wrapper
        valores={{
          codigo_cargo: "1234567",
          descricao_eol: "Professor do Ensino Fundamental I",
          descricao_completa: "Outra",
        }}
      />,
    );

    expect(screen.getByTestId("selo-cargo")).toHaveTextContent(
      "Cargo: 1234567 - Professor do Ensino Fundamental I",
    );
  });

  it("usa a descrição completa quando não há descrição do EOL", () => {
    render(<Wrapper valores={{ codigo_cargo: "99", descricao_eol: "", descricao_completa: "Diretor" }} />);

    expect(screen.getByTestId("selo-cargo")).toHaveTextContent("Cargo: 99 - Diretor");
  });

  it("mostra só o código quando o cargo não tem descrição", () => {
    render(<Wrapper valores={{ codigo_cargo: "99", descricao_eol: "", descricao_completa: "" }} />);

    expect(screen.getByTestId("selo-cargo").textContent).toBe("Cargo: 99");
  });
});
