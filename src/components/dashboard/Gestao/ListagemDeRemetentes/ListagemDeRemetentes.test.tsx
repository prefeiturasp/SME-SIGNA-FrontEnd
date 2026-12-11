import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import ListagemDeRemetentes from "./ListagemDeRemetentes";
import type { Remetente } from "@/types/gestao";

// A tabela do antd usa ResizeObserver, que o jsdom não implementa.
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
} as unknown as typeof ResizeObserver;

const remetentes: Remetente[] = [
  {
    id: 1,
    tipo: "CHEFE_GABINETE",
    tipo_display: "Chefe de Gabinete",
    cargo: "Chefe de Gabinete",
    orgao: "Secretaria Municipal de Educação",
    nome_assinante: "Ana Paula de Oliveira",
    descricao_introducao: "",
    setor_responsavel: "",
    cabecalho_laudas: "",
    cabecalho_laudas_2: "",
    cabecalho_folhas_info: "",
    cabecalho_oficios: "",
    rodape_oficios: "",
    criado_em: "2026-12-07T10:00:00Z",
    atualizado_em: "2026-12-07T10:00:00Z",
  },
  {
    id: 2,
    tipo: "COORDENADOR_COGEP",
    tipo_display: "Coordenador COGEP",
    cargo: "Diretor de divisão",
    orgao: "Núcleo de Movimentação de Pessoal",
    nome_assinante: "Carlos Eduardo Martins",
    descricao_introducao: "",
    setor_responsavel: "",
    cabecalho_laudas: "",
    cabecalho_laudas_2: "",
    cabecalho_folhas_info: "",
    cabecalho_oficios: "",
    rodape_oficios: "",
    criado_em: "2026-12-07T10:00:00Z",
    atualizado_em: "2026-12-07T10:00:00Z",
  },
  {
    id: 3,
    tipo: "SECRETARIO_MUNICIPAL",
    tipo_display: "Secretário(a) Municipal",
    cargo: "Secretário Municipal de Educação",
    orgao: "",
    nome_assinante: "Mariana Lopes Ferreira",
    descricao_introducao: "",
    setor_responsavel: "",
    cabecalho_laudas: "",
    cabecalho_laudas_2: "",
    cabecalho_folhas_info: "",
    cabecalho_oficios: "",
    rodape_oficios: "",
    criado_em: "2026-12-07T10:00:00Z",
    atualizado_em: "2026-12-07T10:00:00Z",
  },
];

const linhaDoRemetente = (id: number) =>
  document.querySelector(`tr[data-row-key="${id}"]`) as HTMLElement;

describe("ListagemDeRemetentes", () => {
  it("exibe as colunas da tabela", () => {
    render(<ListagemDeRemetentes data={remetentes} />);

    const colunas = screen
      .getAllByRole("columnheader")
      .map((coluna) => coluna.textContent);
    expect(colunas).toEqual(["Remetente", "Cargo", "Nome de quem assina", ""]);
  });

  it("exibe uma linha por remetente com lápis de edição", () => {
    render(<ListagemDeRemetentes data={remetentes} />);

    const linha = within(linhaDoRemetente(2));
    expect(linha.getByText("Coordenador COGEP")).toBeInTheDocument();
    expect(linha.getByText("Diretor de divisão")).toBeInTheDocument();
    expect(linha.getByText("Carlos Eduardo Martins")).toBeInTheDocument();
    remetentes.forEach(({ id }) => {
      expect(screen.getByTestId(`editar-remetente-${id}`)).toBeInTheDocument();
    });
  });

  it("exibe o órgão abaixo do cargo quando houver", () => {
    render(<ListagemDeRemetentes data={remetentes} />);

    expect(screen.getByTestId("orgao-1")).toHaveTextContent(
      "Secretaria Municipal de Educação"
    );
    expect(screen.getByTestId("orgao-2")).toHaveTextContent(
      "Núcleo de Movimentação de Pessoal"
    );
  });

  it("não exibe o órgão quando o remetente não tem", () => {
    render(<ListagemDeRemetentes data={remetentes} />);

    expect(screen.queryByTestId("orgao-3")).not.toBeInTheDocument();
    expect(
      within(linhaDoRemetente(3)).getByText("Secretário Municipal de Educação")
    ).toBeInTheDocument();
  });

  it("chama onEditar com o remetente ao clicar no lápis", () => {
    const onEditar = vi.fn();
    render(<ListagemDeRemetentes data={remetentes} onEditar={onEditar} />);

    const lapis = screen.getByTestId("editar-remetente-2");
    fireEvent.click(lapis);

    expect(onEditar).toHaveBeenCalledWith(remetentes[1]);
    expect(lapis).toHaveClass("cursor-pointer");
  });

  it("exibe o lápis sem ação quando não há onEditar", () => {
    render(<ListagemDeRemetentes data={remetentes} />);

    const lapis = screen.getByTestId("editar-remetente-1");
    fireEvent.click(lapis);

    expect(lapis).not.toHaveClass("cursor-pointer");
  });
});
