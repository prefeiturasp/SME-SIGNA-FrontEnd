import { describe, expect, it } from "vitest";
import {
  excedeNumeroPortaria,
  NUMERO_PORTARIA_MAX,
  NUMERO_PORTARIA_MAX_DIGITOS,
  NUMERO_PORTARIA_MAX_LABEL,
} from "./numeroPortaria";

describe("limites de numero_portaria", () => {
  it("usa o teto de um integer do Postgres", () => {
    expect(NUMERO_PORTARIA_MAX).toBe(2147483647);
    expect(NUMERO_PORTARIA_MAX_DIGITOS).toBe(10);
    expect(NUMERO_PORTARIA_MAX_LABEL).toBe("2.147.483.647");
  });
});

describe("excedeNumeroPortaria", () => {
  it.each(["1", "123", "2147483647"])(
    "não acusa valor dentro do limite: %s",
    (valor) => {
      expect(excedeNumeroPortaria(valor)).toBe(false);
    }
  );

  it.each(["2147483648", "9999999999"])(
    "acusa valor numérico acima do teto: %s",
    (valor) => {
      expect(excedeNumeroPortaria(valor)).toBe(true);
    }
  );

  it.each(["", "12a", "-1", "1.5", "12 3"])(
    "não acusa valor que não é puramente numérico: '%s'",
    (valor) => {
      expect(excedeNumeroPortaria(valor)).toBe(false);
    }
  );

  it("não acusa valor com mais dígitos que o limite", () => {
    expect(excedeNumeroPortaria("12345678901")).toBe(false);
  });
});
