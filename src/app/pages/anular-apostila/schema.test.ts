import { describe, expect, it } from "vitest";
import formSchemaAnularApostila from "./schema";

const payloadValido = {
  apostila_insubsistencia: {
    portaria: "123",
    ano: "2026",
    numero_sei: "SEI-123",
  },
};

const mensagensDeErro = (resultado: ReturnType<typeof formSchemaAnularApostila.safeParse>) =>
  resultado.success ? [] : resultado.error.issues.map((issue) => issue.message);

const caminhosDeErro = (resultado: ReturnType<typeof formSchemaAnularApostila.safeParse>) =>
  resultado.success ? [] : resultado.error.issues.map((issue) => issue.path);

describe("formSchemaAnularApostila", () => {
  it("valida payload com os campos obrigatórios e doc preenchido", () => {
    const result = formSchemaAnularApostila.safeParse({
      apostila_insubsistencia: {
        ...payloadValido.apostila_insubsistencia,
        doc: new Date("2026-01-10"),
      },
    });

    expect(result.success).toBe(true);
  });

  it("aceita payload sem doc", () => {
    const result = formSchemaAnularApostila.safeParse(payloadValido);

    expect(result.success).toBe(true);
  });

  it("aceita doc explicitamente undefined", () => {
    const result = formSchemaAnularApostila.safeParse({
      apostila_insubsistencia: {
        ...payloadValido.apostila_insubsistencia,
        doc: undefined,
      },
    });

    expect(result.success).toBe(true);
  });

  it("retorna erro quando campos obrigatórios não são enviados", () => {
    const result = formSchemaAnularApostila.safeParse({
      apostila_insubsistencia: {},
    });

    expect(result.success).toBe(false);
    expect(mensagensDeErro(result)).toContain("Invalid input: expected string, received undefined");
  });

  it("retorna erro quando portaria, ano e numero_sei são vazios", () => {
    const result = formSchemaAnularApostila.safeParse({
      apostila_insubsistencia: {
        portaria: "",
        ano: "",
        numero_sei: "",
      },
    });

    expect(result.success).toBe(false);
    expect(mensagensDeErro(result)).toEqual([
      "Campo obrigatório",
      "Campo obrigatório",
      "Campo obrigatório",
    ]);
  });

  it("retorna erro quando o objeto apostila_insubsistencia não é enviado", () => {
    const result = formSchemaAnularApostila.safeParse({});

    expect(result.success).toBe(false);
    expect(caminhosDeErro(result)[0]).toEqual(["apostila_insubsistencia"]);
  });

  it("aceita campos opcionais doc, observacao e texto_para_apostila", () => {
    const result = formSchemaAnularApostila.safeParse({
      apostila_insubsistencia: {
        portaria: "50",
        ano: "2026",
        numero_sei: "SEI-999",
        doc: new Date("2026-02-20"),
        observacao: "Texto",
        texto_para_apostila: "conteúdo",
      },
    });

    expect(result.success).toBe(true);
  });

  it("retorna erro quando doc não é Date", () => {
    const result = formSchemaAnularApostila.safeParse({
      apostila_insubsistencia: {
        ...payloadValido.apostila_insubsistencia,
        doc: "DOC-INVALIDO",
      },
    });

    expect(result.success).toBe(false);
  });

  it("retorna erro quando doc é null", () => {
    const result = formSchemaAnularApostila.safeParse({
      apostila_insubsistencia: {
        ...payloadValido.apostila_insubsistencia,
        doc: null,
      },
    });

    expect(result.success).toBe(false);
    expect(caminhosDeErro(result)[0]).toEqual(["apostila_insubsistencia", "doc"]);
  });

  it("recusa portaria com letras", () => {
    const result = formSchemaAnularApostila.safeParse({
      apostila_insubsistencia: {
        ...payloadValido.apostila_insubsistencia,
        portaria: "12A",
      },
    });

    expect(result.success).toBe(false);
    expect(mensagensDeErro(result)).toContain("A Portaria deve conter apenas números");
  });

  it("recusa portaria com mais dígitos que o permitido", () => {
    const result = formSchemaAnularApostila.safeParse({
      apostila_insubsistencia: {
        ...payloadValido.apostila_insubsistencia,
        portaria: "12345678901",
      },
    });

    expect(result.success).toBe(false);
    expect(mensagensDeErro(result)).toEqual(["A Portaria deve ter no máximo 10 dígitos"]);
  });

  it("recusa portaria acima do teto do integer", () => {
    const result = formSchemaAnularApostila.safeParse({
      apostila_insubsistencia: {
        ...payloadValido.apostila_insubsistencia,
        portaria: "9999999999",
      },
    });

    expect(result.success).toBe(false);
    expect(mensagensDeErro(result)).toEqual(["A Portaria deve ser no máximo 2.147.483.647"]);
  });

  it("aceita portaria no limite do integer", () => {
    const result = formSchemaAnularApostila.safeParse({
      apostila_insubsistencia: {
        ...payloadValido.apostila_insubsistencia,
        portaria: "2147483647",
      },
    });

    expect(result.success).toBe(true);
  });
});
