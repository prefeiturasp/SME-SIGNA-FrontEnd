'use client'

import React from 'react';
import { Table } from 'antd';
import type { TableProps } from 'antd';
import dayjs from 'dayjs';
import { X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from '@/components/ui/sheet';
import { useHistoricoRemetente } from '@/hooks/useHistoricoRemetente';
import type { AlteracaoRemetente } from '@/types/gestao';

interface HistoricoRemetenteProps {
  remetenteId: number | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

type LinhaHistorico = AlteracaoRemetente & { chave: string };

const columns: TableProps<LinhaHistorico>['columns'] = [
  {
    title: 'Data',
    dataIndex: 'data_alteracao',
    key: 'data_alteracao',
    width: 110,
    render: (data: string) => dayjs(data).format('DD/MM/YYYY'),
  },
  {
    title: 'Alteração',
    key: 'alteracao',
    render: (linha: LinhaHistorico) => (
      <div className="flex flex-col">
        <span>{linha.alteracao}</span>
        {linha.detalhe ? (
          <span className="text-[12px] text-[#9CA3B9]" data-testid="detalhe-alteracao">
            {linha.detalhe}
          </span>
        ) : null}
      </div>
    ),
  },
  {
    title: 'Responsável',
    dataIndex: 'responsavel',
    key: 'responsavel',
    width: '35%',
    render: (responsavel: string | null) => responsavel || '-',
  },
];

/**
 * Painel lateral "Histórico do remetente", aberto pela tela de edição.
 * Fecha pelo "X" ou pelo botão "Fechar" sem mexer no formulário da tela,
 * que continua montado por baixo com as alterações ainda não salvas.
 */
const HistoricoRemetente: React.FC<HistoricoRemetenteProps> = ({
  remetenteId,
  open,
  onOpenChange,
}) => {
  const { data = [], isLoading, isError } = useHistoricoRemetente(remetenteId, open);

  // A mesma edição pode gerar várias linhas com a mesma data.
  const linhas: LinhaHistorico[] = data.map((alteracao, indice) => ({
    ...alteracao,
    chave: `${alteracao.data_alteracao}-${indice}`,
  }));

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        hideClose
        className="w-full sm:max-w-[640px] p-0 gap-0 flex flex-col"
        data-testid="historico-remetente"
      >
        <div className="flex items-center justify-between border-b border-[#E5E7EB] px-6 py-4">
          <SheetTitle className="text-[16px] font-bold text-[#313131]">
            Histórico do remetente
          </SheetTitle>
          <SheetClose asChild>
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="h-9 w-9"
              aria-label="Fechar histórico"
              data-testid="btn-fechar-historico-x"
            >
              <X className="h-5 w-5" />
            </Button>
          </SheetClose>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-6">
          <SheetDescription className="text-[14px] text-[#313131] pb-6">
            Confira as alterações realizadas nas informações do remetente.
          </SheetDescription>

          {isError ? (
            <p className="text-[14px] text-[#B22B2A]" data-testid="erro-historico">
              Não conseguimos carregar o histórico. Por favor, tente novamente.
            </p>
          ) : (
            <Table<LinhaHistorico>
              className="tabela-principal w-full"
              loading={isLoading}
              columns={columns}
              dataSource={linhas}
              rowKey="chave"
              pagination={false}
              size="small"
              locale={{ emptyText: 'Nenhuma alteração registrada.' }}
              data-testid="tabela-historico"
            />
          )}
        </div>

        <div className="flex justify-end px-6 py-4">
          <SheetClose asChild>
            <Button
              type="button"
              size="lg"
              variant="destructive"
              data-testid="btn-fechar-historico"
            >
              <span className="font-bold">Fechar</span>
            </Button>
          </SheetClose>
        </div>
      </SheetContent>
    </Sheet>
  );
};

export default HistoricoRemetente;
