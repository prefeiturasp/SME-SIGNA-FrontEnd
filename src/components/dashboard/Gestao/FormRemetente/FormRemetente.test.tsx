import { act, fireEvent, render, screen } from "@testing-library/react";
import { useEffect } from "react";
import { beforeAll, describe, expect, it } from "vitest";
import { FormProvider, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import FormRemetente from "./FormRemetente";
import FormSchemaRemetente, { type FormSchemaRemetenteData } from "./FormSchemaRemetente";

const valores: FormSchemaRemetenteData = {
  periodo: null,
  nome_assinante: "Ana Paula de Oliveira",
  cargo: "Chefe de Gabinete",
  orgao: "Secretaria Municipal de Educação",
  descricao_introducao: "A Chefe de Gabinete",
  setor_responsavel: "SME-Núcleo Administrativo",
  cabecalho_laudas: "PORTARIAS EXPEDIDAS PELA CHEFE DE GABINETE",
  cabecalho_laudas_2: "DESPACHOS EXPEDIDOS PELA CHEFE DE GABINETE",
  cabecalho_folhas_info: "GABINETE DO SECRETÁRIO",
  cabecalho_oficios: "GABINETE DO SECRETÁRIO",
  rodape_oficios: "Rua Exemplo, 100 – Centro\nTelefone: (00) 0000-0000",
};

let formRef: ReturnType<typeof useForm<FormSchemaRemetenteData>>;

const Wrapper = () => {
  const form = useForm<FormSchemaRemetenteData>({
    resolver: zodResolver(FormSchemaRemetente),
    defaultValues: valores,
    mode: "onChange",
  });
  useEffect(() => {
    formRef = form;
  }, [form]);
  return (
    <FormProvider {...form}>
      <FormRemetente />
    </FormProvider>
  );
};

describe("FormRemetente", () => {
  beforeAll(() => {
    // O RangePicker do antd usa ResizeObserver, que o jsdom não tem.
    if (!globalThis.ResizeObserver) {
      globalThis.ResizeObserver = class {
        observe() {}
        unobserve() {}
        disconnect() {}
      };
    }
  });

  it("mostra o alerta sobre portarias já geradas", () => {
    render(<Wrapper />);

    expect(screen.getByText("Portarias já geradas não serão alteradas.")).toBeInTheDocument();
  });

  it("mostra a seção do período de vigência, vazio", () => {
    render(<Wrapper />);

    expect(screen.getByText("Período de vigência")).toBeInTheDocument();
    expect(
      screen.getByText(
        /As alterações ficarão vigentes até a data final selecionada\. Para manter as alterações por\s+tempo indeterminado, deixe o campo de data em branco\./
      )
    ).toBeInTheDocument();
    expect(screen.getByText("Selecione o período de vigência")).toBeInTheDocument();
    expect(screen.getAllByPlaceholderText("00/00/0000")).toHaveLength(2);
    screen.getAllByPlaceholderText("00/00/0000").forEach((input) => expect(input).toHaveValue(""));
  });

  it.each([
    ["Identificação do remetente"],
    ["Texto para documentos"],
    ["Textos para ofícios"],
  ])("mostra a seção %s", (titulo) => {
    render(<Wrapper />);

    expect(screen.getByRole("heading", { name: titulo })).toBeInTheDocument();
  });

  it.each([
    ["Nome completo", "input-nome_assinante", valores.nome_assinante],
    ["Cargo", "input-cargo", valores.cargo],
    ["Assinatura/órgão", "input-orgao", valores.orgao],
    ["Descrição do cargo para introduções", "input-descricao_introducao", valores.descricao_introducao],
    ["Setor responsável", "input-setor_responsavel", valores.setor_responsavel],
    ["Cabeçalho para laudas", "input-cabecalho_laudas", valores.cabecalho_laudas],
    ["Cabeçalho 2 para laudas", "input-cabecalho_laudas_2", valores.cabecalho_laudas_2],
    ["Cabeçalho para folhas info", "input-cabecalho_folhas_info", valores.cabecalho_folhas_info],
    ["Cabeçalho para ofícios", "input-cabecalho_oficios", valores.cabecalho_oficios],
    ["Rodapé para ofícios", "input-rodape_oficios", valores.rodape_oficios],
  ])("campo %s vem preenchido com o dado atual", (rotulo, testId, valor) => {
    render(<Wrapper />);

    expect(screen.getByText(rotulo)).toBeInTheDocument();
    expect(screen.getByTestId(testId)).toHaveValue(valor);
  });

  it("os textos para documentos e ofícios são de várias linhas", () => {
    render(<Wrapper />);

    expect(screen.getByTestId("input-rodape_oficios").tagName).toBe("TEXTAREA");
    expect(screen.getByTestId("input-cabecalho_laudas").tagName).toBe("TEXTAREA");
  });

  it("alterar um texto atualiza o formulário", async () => {
    render(<Wrapper />);

    await act(async () => {
      fireEvent.change(screen.getByTestId("input-cabecalho_oficios"), {
        target: { value: "NOVO CABEÇALHO" },
      });
    });

    expect(formRef.getValues("cabecalho_oficios")).toBe("NOVO CABEÇALHO");
    expect(formRef.getFieldState("cabecalho_oficios").isDirty).toBe(true);
  });

  it("mostra o erro de validação do texto", async () => {
    render(<Wrapper />);

    await act(async () => {
      formRef.setError("rodape_oficios", { type: "server", message: "Texto inválido." });
    });

    expect(screen.getByText("Texto inválido.")).toBeInTheDocument();
  });
});
