import { act, renderHook } from "@testing-library/react";
import { moduloFormParaPayload, moduloFormVazio } from "@/utils/gestao/moduloCargo";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useCriarEditarCargosBase } from "./useCriarEditarCargosBase";
import createFormSchemaCargosBase, { createFormSchemaCargosBaseData } from "@/components/dashboard/Gestao/FormCargosBase/createFormSchemaCargosBase";
import { criarCargosBaseAction, editarCargosBaseAction } from "@/actions/cargos-base";

const {
  useFormMock,
  formResetMock,
  zodResolverMock,
  pushMock,
  successNotificationMock,
  errorNotificationMock,
  formWatchMock,
  formTriggerMock,
  formGetValuesMock,
  formSetValueMock,
} = vi.hoisted(() => ({
  useFormMock: vi.fn(),
  formResetMock: vi.fn(),
  zodResolverMock: vi.fn(() => "resolver-mock"),
  pushMock: vi.fn(),
  successNotificationMock: vi.fn(),
  errorNotificationMock: vi.fn(),
  formWatchMock: vi.fn(),
  formTriggerMock: vi.fn(),
  formGetValuesMock: vi.fn(),
  formSetValueMock: vi.fn(),
}));
vi.spyOn(console, "error").mockImplementation(() => undefined);

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: pushMock,
  }),
}));

vi.mock("react-hook-form", () => ({
  useForm: useFormMock,
  useWatch: ({ name }: { name: string }) => formWatchMock(name),
}));

vi.mock("@hookform/resolvers/zod", () => ({
  zodResolver: zodResolverMock,
}));

vi.mock("@tanstack/react-query", () => ({
  useMutation: ({
    mutationFn,
    onSuccess,
  }: {
    mutationFn: (params: unknown) => Promise<unknown>;
    onSuccess?: () => void;
  }) => ({
    isPending: false,
    mutateAsync: async (params: unknown) => {
      const result = await mutationFn(params);
      onSuccess?.();
      return result;
    },
  }),
  useQueryClient: () => ({ invalidateQueries: vi.fn() }),
}));

vi.mock("@/actions/cargos-base", () => ({
  criarCargosBaseAction: vi.fn(),
  editarCargosBaseAction: vi.fn(),
}));

vi.mock("./useBuscarCargosBase", () => ({
  useBuscarCargosBase: vi.fn(),
  useBuscarCargosBaseById: vi.fn(),
}));

const notificationMock = {
  success: successNotificationMock,
  error: errorNotificationMock,
};

vi.mock("@/components/providers/NotificationProvider", () => ({
  useAppNotification: () => notificationMock,
}));

describe("useCriarEditarCargosBase", () => {
  beforeEach(async () => {
    vi.clearAllMocks();
    formWatchMock.mockImplementation((name: string) => {
      if (name === "quantidade_maxima_de_dias_de_licenca") {
        return "15";
      }

      if (name === "pesquisar_licencas_no_sigpec") {
        return false;
      }

      return undefined;
    });

    useFormMock.mockReturnValue({
      reset: formResetMock,
      watch: formWatchMock,
      trigger: formTriggerMock,
      getValues: formGetValuesMock,
      setValue: formSetValueMock,
      mockedForm: true,
    });

    const { useBuscarCargosBase, useBuscarCargosBaseById } = await import("./useBuscarCargosBase");
    vi.mocked(useBuscarCargosBase).mockReturnValue({
      data: [{ codigoCargo: 10, nomeCargo: "Cargo 10" }],
      isLoading: true,
    } as never);
    vi.mocked(useBuscarCargosBaseById).mockReturnValue({
      data: undefined,
      isLoading: false,
    } as never);
  });

  it("inicializa formulário e expõe estado da listagem de cargos base", () => {
    const { result } = renderHook(() => useCriarEditarCargosBase());

    expect(zodResolverMock).toHaveBeenCalledWith(createFormSchemaCargosBase);
    expect(useFormMock).toHaveBeenCalledWith(
      expect.objectContaining({
        resolver: "resolver-mock",
        defaultValues: {
          grupamento: "",
          codigo_cargo: "",
          descricao_resumida: "",
          descricao_completa: "",
          descricao_eol: "",
          provimento: "",
          situacao_funcional: "",
          status: "",
          utilizado_para_funcoes: false,
          utilizado_para_designacoes: false,
          utilizado_para_ste: false,
          utilizado_para_permutas: false,
          cargo_base_ficticio: false,
          testar_laudo: false,
          pesquisar_licencas_no_sigpec: false,
          quantidade_maxima_de_dias_de_licenca: "0",
          permite_substituicao: false,
          possui_periodo_fechado: false,
          data_fim_periodo: null,
          modulo: moduloFormVazio(),
        },
        mode: "onChange",
      }),
    );

    expect(result.current.form).toEqual({
      reset: formResetMock,
      watch: formWatchMock,
      trigger: formTriggerMock,
      getValues: formGetValuesMock,
      setValue: formSetValueMock,
      mockedForm: true,
    });
    expect(result.current.CargosBaseOpcoes).toEqual([{ codigoCargo: 10, nomeCargo: "Cargo 10" }]);
    expect(result.current.isLoadingCargosBase).toBe(true);
    expect(result.current.isLoadingEditarCargosBase).toBe(false);
    expect(result.current.isPending).toBe(false);
  });

  it("permite sobrescrever valores padrão no useForm", () => {
    const customDefaults: createFormSchemaCargosBaseData = {
      grupamento: "2",
      codigo_cargo: "9",
      descricao_resumida: "Resumo",
      descricao_completa: "Completa",
      descricao_eol: "Completa",
      situacao_funcional: "1",
      status: "3",
      utilizado_para_funcoes: true,
      utilizado_para_designacoes: true,
      utilizado_para_ste: true,
      utilizado_para_permutas: false,
      cargo_base_ficticio: true,
      testar_laudo: false,
      pesquisar_licencas_no_sigpec: true,
      quantidade_maxima_de_dias_de_licenca: "10",
      permite_substituicao: true,
      possui_periodo_fechado: true,
      data_fim_periodo: new Date(2026, 0, 31),
      modulo: moduloFormVazio(),
    };

    renderHook(() => useCriarEditarCargosBase(null, undefined, customDefaults));

    expect(useFormMock).toHaveBeenCalledWith(
      expect.objectContaining({
        defaultValues: customDefaults,
      }),
    );
  });

  it("pré-seleciona o cargo recebido por parâmetro", () => {
    renderHook(() => useCriarEditarCargosBase(null, "3360"));

    expect(useFormMock).toHaveBeenCalledWith(
      expect.objectContaining({
        defaultValues: expect.objectContaining({ codigo_cargo: "3360" }),
      }),
    );
  });

  it("ignora codigoCargo vazio e mantém o código padrão", () => {
    renderHook(() => useCriarEditarCargosBase(null, ""));

    expect(useFormMock).toHaveBeenCalledWith(
      expect.objectContaining({
        defaultValues: expect.objectContaining({ codigo_cargo: "" }),
      }),
    );
  });

  it("reseta o formulário com dados do cargo base no modo edição", async () => {
    const cargoBase = {
      grupamento: "2",
      codigo_cargo: "9",
      descricao_resumida: "Resumo",
      descricao_completa: "Completa",
      descricao_eol: "Completa",
      situacao_funcional: "1",
      status: "3",
      utilizado_para_funcoes: true,
      utilizado_para_designacoes: false,
      utilizado_para_ste: true,
      utilizado_para_permutas: false,
      cargo_base_ficticio: false,
      testar_laudo: true,
      pesquisar_licencas_no_sigpec: true,
      quantidade_maxima_de_dias_de_licenca: 20,
      permite_substituicao: true,
      possui_periodo_fechado: true,
      data_fim_periodo: "2026-01-31",
    };

    const { useBuscarCargosBaseById } = await import("./useBuscarCargosBase");
    vi.mocked(useBuscarCargosBaseById).mockReturnValue({
      data: cargoBase,
      isLoading: false,
    } as never);

    renderHook(() => useCriarEditarCargosBase(12));

    expect(formResetMock).toHaveBeenCalledWith({
      ...cargoBase,
      provimento: "",
      data_fim_periodo: new Date("2026/01/31"),
      quantidade_maxima_de_dias_de_licenca: "20",
      modulo: moduloFormVazio(),
    });
  });

  it("notifica sucesso e navega após criar cargo base", async () => {
    vi.mocked(criarCargosBaseAction).mockResolvedValueOnce({
      success: true,
      data: { id: 123 },
    } as never);

    const { result } = renderHook(() => useCriarEditarCargosBase());
    const payload = {
      codigo_cargo: "1",
      grupamento: "2",
      descricao_resumida: "Resumo",
      descricao_completa: "Completa",
      descricao_eol: "Completa",
      situacao_funcional: "1",
      status: "3",
      utilizado_para_funcoes: true,
      utilizado_para_designacoes: false,
      utilizado_para_outros: false,
      utilizado_para_ste: true,
      utilizado_para_permutas: false,
      cargo_base_ficticio: false,
      testar_laudo: false,
      pesquisar_licencas_no_sigpec: true,
      quantidade_maxima_de_dias_de_licenca: "10",
      permite_substituicao: false,
      possui_periodo_fechado: false,
      data_fim_periodo: null,
      modulo: moduloFormVazio(),
    };

    await act(async () => {
      await result.current.onSubmitForm(payload);
    });

    expect(criarCargosBaseAction).toHaveBeenCalledWith({ ...payload, modulo: moduloFormParaPayload(payload.modulo) });
    expect(successNotificationMock).toHaveBeenCalledWith({
      title: "Tudo certo por aqui!",
      description: "O cargo base foi criado.",
    });
    expect(pushMock).toHaveBeenCalledWith("/pages/gestao/cargos-base");
  });

  it("notifica erro quando a criação do cargo base falha", async () => {
    vi.mocked(criarCargosBaseAction).mockResolvedValueOnce({
      success: false,
      error: "erro de API",
    } as never);

    const { result } = renderHook(() => useCriarEditarCargosBase());

    await act(async () => {
      await result.current.onSubmitForm({
        codigo_cargo: "1",
        grupamento: "2",
        descricao_resumida: "Resumo",
        descricao_completa: "Completa",
        descricao_eol: "Completa",
        situacao_funcional: "1",
        status: "3",
        utilizado_para_funcoes: true,
        utilizado_para_designacoes: false,
        utilizado_para_ste: true,
        utilizado_para_permutas: false,
        cargo_base_ficticio: false,
        testar_laudo: false,
        pesquisar_licencas_no_sigpec: true,
        quantidade_maxima_de_dias_de_licenca: "10",
        permite_substituicao: false,
        possui_periodo_fechado: false,
        data_fim_periodo: null,
        modulo: moduloFormVazio(),
      });
    });

    expect(errorNotificationMock).toHaveBeenCalledWith({
      title: "Erro!",
      description: "erro de API",
      clearPrevious: true,
    });
  });

  it("remove campos não editáveis e notifica sucesso ao editar cargo base", async () => {
    vi.mocked(editarCargosBaseAction).mockResolvedValueOnce({
      success: true,
      data: { id: 77 },
    } as never);

    const { result } = renderHook(() => useCriarEditarCargosBase(77));
    const payload = {
      codigo_cargo: "1",
      grupamento: "2",
      descricao_resumida: "Resumo",
      descricao_completa: "Completa",
      descricao_eol: "Completa",
      situacao_funcional: "1",
      status: "3",
      utilizado_para_funcoes: true,
      utilizado_para_designacoes: false,
      utilizado_para_outros: false,
      utilizado_para_ste: true,
      utilizado_para_permutas: false,
      cargo_base_ficticio: false,
      testar_laudo: false,
      pesquisar_licencas_no_sigpec: true,
      quantidade_maxima_de_dias_de_licenca: "10",
      permite_substituicao: false,
      possui_periodo_fechado: false,
      data_fim_periodo: null,
      modulo: moduloFormVazio(),
    };

    await act(async () => {
      await result.current.onSubmitForm(payload);
    });

    expect(editarCargosBaseAction).toHaveBeenCalledWith(77, {
      grupamento: "2",
      descricao_resumida: "Resumo",
      descricao_completa: "Completa",
      situacao_funcional: "1",
      status: "3",
      utilizado_para_funcoes: true,
      utilizado_para_designacoes: false,
      utilizado_para_outros: false,
      utilizado_para_ste: true,
      utilizado_para_permutas: false,
      cargo_base_ficticio: false,
      testar_laudo: false,
      pesquisar_licencas_no_sigpec: true,
      quantidade_maxima_de_dias_de_licenca: "10",
      permite_substituicao: false,
      possui_periodo_fechado: false,
      data_fim_periodo: null,
      modulo: moduloFormParaPayload(moduloFormVazio()),
    });
    expect(successNotificationMock).toHaveBeenCalledWith({
      title: "Tudo certo por aqui!",
      description: "As alterações foram salvas.",
    });
    expect(pushMock).toHaveBeenCalledWith("/pages/gestao/cargos-base");
  });

  it("notifica erro quando a edição falha", async () => {
    vi.mocked(editarCargosBaseAction).mockResolvedValueOnce({
      success: false,
      error: "erro de API",
    } as never);

    const { result } = renderHook(() => useCriarEditarCargosBase(88));

    await act(async () => {
      await result.current.onSubmitForm({
        codigo_cargo: "1",
        grupamento: "2",
        descricao_resumida: "Resumo",
        descricao_completa: "Completa",
        descricao_eol: "Completa",
        situacao_funcional: "1",
        status: "3",
        utilizado_para_funcoes: true,
        utilizado_para_designacoes: false,
        utilizado_para_ste: true,
        utilizado_para_permutas: false,
        cargo_base_ficticio: false,
        testar_laudo: false,
        pesquisar_licencas_no_sigpec: true,
        quantidade_maxima_de_dias_de_licenca: "10",
        permite_substituicao: false,
        possui_periodo_fechado: false,
        data_fim_periodo: null,
        modulo: moduloFormVazio(),
      });
    });

    expect(errorNotificationMock).toHaveBeenCalledWith({
      title: "Erro!",
      description: "erro de API",
      clearPrevious: true,
    });
  });
});
