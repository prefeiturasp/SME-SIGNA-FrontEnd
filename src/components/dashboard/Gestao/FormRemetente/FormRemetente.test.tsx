import { act, fireEvent, render, screen } from "@testing-library/react";
import { useEffect } from "react";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { FormProvider, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import FormRemetente from "./FormRemetente";
import { useImpedimentos } from "@/hooks/useTiposImpedimentos";

vi.mock("@/hooks/useTiposImpedimentos", () => ({ useImpedimentos: vi.fn() }));

const IMPEDIMENTOS = [
  { value: 4, label: "Por férias" },
  { value: 2, label: "Por licença médica" },
];

const mockImpedimentos = (estado: { isLoading?: boolean; isError?: boolean } = {}) =>
  vi.mocked(useImpedimentos).mockReturnValue({
    data: estado.isLoading || estado.isError ? undefined : IMPEDIMENTOS,
    isLoading: !!estado.isLoading,
    isError: !!estado.isError,
  } as never);
import FormSchemaRemetente, { type FormSchemaRemetenteData } from "./FormSchemaRemetente";

const valores: FormSchemaRemetenteData = {
  periodo: null,
  motivo: null,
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
  beforeEach(() => {
    mockImpedimentos();
  });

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

  describe("motivo do período", () => {
    const comPeriodo = async () => {
      await act(async () => {
        formRef.setValue("periodo", { from: new Date(2099, 0, 1), to: new Date(2099, 0, 10) });
      });
    };

    it("fica desabilitado até o período estar completo", async () => {
      render(<Wrapper />);
      const motivo = screen.getByTestId("select-motivo");

      expect(screen.getByText("Motivo")).toBeInTheDocument();
      expect(motivo).toBeDisabled();
      expect(motivo).toHaveTextContent("Selecione o período primeiro");

      await act(async () => {
        formRef.setValue("periodo", { from: new Date(2099, 0, 1) });
      });
      expect(motivo).toBeDisabled();

      await comPeriodo();
      expect(motivo).toBeEnabled();
      expect(motivo).toHaveTextContent("Selecione o motivo");
    });

    const escolher = async (opcao: string) => {
      // O Select do Radix usa APIs de ponteiro e rolagem que o jsdom não tem.
      for (const [nome, valor] of [
        ["hasPointerCapture", () => false],
        ["releasePointerCapture", () => {}],
        ["scrollIntoView", () => {}],
      ] as const) {
        if (!(nome in Element.prototype)) {
          Object.defineProperty(Element.prototype, nome, { value: valor, writable: true });
        }
      }

      await act(async () => {
        fireEvent.keyDown(screen.getByTestId("select-motivo"), { key: "Enter" });
      });
      await act(async () => {
        fireEvent.keyDown(screen.getByRole("option", { name: opcao }), { key: "Enter" });
      });
    };

    it("escolhe o motivo na lista de impedimentos e volta para sem motivo", async () => {
      render(<Wrapper />);
      await comPeriodo();

      await escolher("Por férias");
      expect(formRef.getValues("motivo")).toBe("4");
      expect(formRef.getFieldState("motivo").isDirty).toBe(true);

      await escolher("Sem motivo");
      expect(formRef.getValues("motivo")).toBeNull();
    });

    it("mostra o motivo escolhido pela lista de impedimentos", async () => {
      render(<Wrapper />);
      await comPeriodo();

      await act(async () => {
        formRef.setValue("motivo", "4");
      });

      expect(screen.getByTestId("select-motivo")).toHaveTextContent("Por férias");
    });

    it("é limpo quando o período é apagado", async () => {
      render(<Wrapper />);
      await comPeriodo();
      await act(async () => {
        formRef.setValue("motivo", "4");
      });

      await act(async () => {
        formRef.setValue("periodo", null);
      });

      expect(formRef.getValues("motivo")).toBeNull();
      expect(screen.getByTestId("select-motivo")).toBeDisabled();
    });

    it("fica desabilitado enquanto a lista carrega", async () => {
      mockImpedimentos({ isLoading: true });
      render(<Wrapper />);
      await comPeriodo();

      expect(screen.getByTestId("select-motivo")).toBeDisabled();
    });

    it("avisa quando a lista não carrega", async () => {
      mockImpedimentos({ isError: true });
      render(<Wrapper />);
      await comPeriodo();

      const motivo = screen.getByTestId("select-motivo");
      expect(motivo).toBeDisabled();
      expect(motivo).toHaveTextContent("Não foi possível carregar os motivos");
    });

    it("mostra o erro de validação do motivo", async () => {
      render(<Wrapper />);

      await act(async () => {
        formRef.setError("motivo", {
          type: "server",
          message: "Informe o período de vigência do motivo.",
        });
      });

      expect(screen.getByText("Informe o período de vigência do motivo.")).toBeInTheDocument();
    });
  });
});
