"use client";

import React, { useMemo } from "react";
import { Popover, Table } from "antd";
import type { TableProps } from "antd";
import { FileSearch, FileSpreadsheet, Loader2, SearchX, Settings } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { formatarData } from "@/lib/utils";
import { StatusAtosAdministrativos } from "@/types/designacao";
import { ColunaRelatorio, RelatorioRegistro, TipoConsultaRelatorio } from "@/types/relatorio";
import { colunasDoTipo } from "@/utils/relatorios/relatorio";

const ROTULO_STATUS: Record<StatusAtosAdministrativos, string> = {
  [StatusAtosAdministrativos.PUBLICADO]: "Publicado",
  [StatusAtosAdministrativos.NAO_PUBLICADO]: "Aguardando publicação",
};

const COLUNAS_DATA = new Set<ColunaRelatorio>(["doc", "data_inicio", "data_fim", "data_cessacao"]);

const formatarCelula = (coluna: ColunaRelatorio, registro: RelatorioRegistro) => {
  const valor = registro[coluna];
  if (valor === null || valor === undefined || valor === "") return "-";
  if (coluna === "situacao_doc") {
    return registro.situacao_doc_display ?? ROTULO_STATUS[valor as StatusAtosAdministrativos] ?? String(valor);
  }
  if (coluna === "remocao") return valor ? "Sim" : "Não";
  if (COLUNAS_DATA.has(coluna)) return formatarData(String(valor).slice(0, 10));
  return String(valor);
};

interface EstadoVazioProps {
  icone: React.ReactNode;
  titulo: string;
  descricao: string;
  testId: string;
}

const EstadoVazio: React.FC<EstadoVazioProps> = ({ icone, titulo, descricao, testId }) => (
  <div
    className="flex flex-col items-center justify-center gap-2 rounded-md border border-dashed border-[#DADADA] px-6 py-12 text-center"
    data-testid={testId}
  >
    {icone}
    <p className="text-[18px] font-bold text-[#313131]">{titulo}</p>
    <p className="text-[14px] text-[#42474A]">{descricao}</p>
  </div>
);

const IconeEstadoVazio = ({ children }: { children: React.ReactNode }) => (
  <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#B22B2A1A] text-[#B22B2A]">
    {children}
  </span>
);

interface ConfigurarExibicaoProps {
  tipo: TipoConsultaRelatorio;
  colunasVisiveis: ColunaRelatorio[];
  onChange: (colunas: ColunaRelatorio[]) => void;
}

const ConfigurarExibicao: React.FC<ConfigurarExibicaoProps> = ({ tipo, colunasVisiveis, onChange }) => {
  const colunas = colunasDoTipo(tipo);
  const visiveisNoTipo = colunas.filter(({ key }) => colunasVisiveis.includes(key));

  const alternar = (coluna: ColunaRelatorio, marcada: boolean) => {
    // Colunas exclusivas do outro tipo continuam guardadas na seleção.
    const proximas = marcada
      ? [...colunasVisiveis, coluna]
      : colunasVisiveis.filter((key) => key !== coluna);
    onChange(proximas);
  };

  return (
    <div className="flex max-h-[360px] w-[280px] flex-col gap-2 overflow-y-auto" data-testid="configurar-exibicao">
      <p className="text-[14px] font-bold text-[#313131]">Colunas exibidas</p>
      {colunas.map(({ key, title }) => {
        const marcada = colunasVisiveis.includes(key);
        const id = `coluna-${key}`;
        return (
          <label key={key} htmlFor={id} className="flex cursor-pointer items-center gap-2 text-[14px]">
            <Checkbox
              id={id}
              checked={marcada}
              // Ao menos uma coluna precisa ficar visível.
              disabled={marcada && visiveisNoTipo.length === 1}
              onCheckedChange={(checked) => alternar(key, checked === true)}
            />
            {title}
          </label>
        );
      })}
    </div>
  );
};

interface Props {
  data: RelatorioRegistro[] | null;
  tipo: TipoConsultaRelatorio | null;
  isLoading: boolean;
  exportando: boolean;
  colunasVisiveis: ColunaRelatorio[];
  onChangeColunas: (colunas: ColunaRelatorio[]) => void;
  onExportar: () => void;
}

const ResultadoDoRelatorio: React.FC<Props> = ({
  data,
  tipo,
  isLoading,
  exportando,
  colunasVisiveis,
  onChangeColunas,
  onExportar,
}) => {
  const relatorioGerado = data !== null;
  const possuiRegistros = relatorioGerado && data.length > 0;

  const tipoExibido = tipo ?? "DESIGNACAO";

  const colunasExibidas = useMemo(
    () => colunasDoTipo(tipoExibido).filter(({ key }) => colunasVisiveis.includes(key)),
    [tipoExibido, colunasVisiveis]
  );

  const columns = useMemo<TableProps<RelatorioRegistro>["columns"]>(
    () =>
      colunasExibidas.map(({ key, title, width }) => ({
        key,
        title,
        dataIndex: key,
        width,
        render: (_: unknown, registro: RelatorioRegistro) => formatarCelula(key, registro),
      })),
    [colunasExibidas]
  );

  const larguraTotal = colunasExibidas.reduce((total, { width }) => total + width, 0);

  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-4 pb-6">
        <div>
          <p className="text-[20px] font-bold pt-1 pb-1">Resultado do relatório</p>
          <p className="text-[14px] font-normal">
            Ao selecionar os filtros e como os registros serão organizados, seu relatório será exibido aqui.
          </p>
        </div>

        <div className="flex gap-2">
          {/* Desabilitado até o backend ter o endpoint de exportação
              (/designacao/relatorios/exportar/). Ao liberar, voltar para
              `disabled={!possuiRegistros || exportando}`. */}
          <Button
            type="button"
            variant="outline"
            className="gap-2"
            disabled
            onClick={onExportar}
            data-testid="btn-exportar-excel"
          >
            <span className="font-bold">Exportar para Excel</span>
            {exportando ? (
              <Loader2 width={16} height={16} className="animate-spin" />
            ) : (
              <FileSpreadsheet width={16} height={16} />
            )}
          </Button>

          <Popover
            trigger="click"
            placement="bottomRight"
            content={<ConfigurarExibicao tipo={tipoExibido} colunasVisiveis={colunasVisiveis} onChange={onChangeColunas} />}
          >
            <Button
              type="button"
              variant="outline"
              className="gap-2"
              disabled={!possuiRegistros}
              data-testid="btn-configurar-exibicao"
            >
              <span className="font-bold">Configurar exibição</span>
              <Settings width={16} height={16} />
            </Button>
          </Popover>
        </div>
      </div>

      {possuiRegistros && (
        <Table<RelatorioRegistro>
          data-testid="tabela-relatorio"
          rowKey="id"
          columns={columns}
          dataSource={data}
          loading={isLoading}
          pagination={false}
          sticky
          scroll={{ x: larguraTotal, y: 520 }}
          size="middle"
        />
      )}

      {relatorioGerado && !possuiRegistros && (
        <EstadoVazio
          testId="relatorio-sem-dados"
          icone={
            <IconeEstadoVazio>
              {isLoading ? <Loader2 className="h-6 w-6 animate-spin" /> : <SearchX className="h-6 w-6" />}
            </IconeEstadoVazio>
          }
          titulo="Não encontramos dados para esta busca"
          descricao="Experimente remover alguns filtros ou selecionar outros critérios de busca."
        />
      )}

      {!relatorioGerado && (
        <EstadoVazio
          testId="relatorio-vazio"
          icone={
            <IconeEstadoVazio>
              {isLoading ? <Loader2 className="h-6 w-6 animate-spin" /> : <FileSearch className="h-6 w-6" />}
            </IconeEstadoVazio>
          }
          titulo="Gere um relatório"
          descricao='Selecione os filtros desejados e clique em "gerar relatório" para conferir os registros.'
        />
      )}
    </>
  );
};

export default ResultadoDoRelatorio;
