'use client'

import { Table } from 'antd';
import type { TableProps } from 'antd';
import { Remetente } from '@/types/gestao';
import Editar from '@/assets/icons/Editar';

interface ListagemDeRemetentesProps {
  data: Remetente[];
  isLoading?: boolean;
  /** Edição do remetente; sem ela, o lápis é exibido sem ação. */
  onEditar?: (remetente: Remetente) => void;
}

const ListagemDeRemetentes: React.FC<ListagemDeRemetentesProps> = ({
  data,
  isLoading = false,
  onEditar,
}) => {
  const columns: TableProps<Remetente>['columns'] = [
    { title: 'Remetente', dataIndex: 'tipo_display', key: 'tipo_display', width: '30%' },
    {
      title: 'Cargo',
      key: 'cargo',
      width: '35%',
      render: (record: Remetente) => (
        <div className="flex flex-col">
          <span>{record.cargo}</span>
          {record.orgao && (
            <span
              className="text-[#9CA3B9]"
              data-testid={`orgao-${record.id}`}
            >
              {record.orgao}
            </span>
          )}
        </div>
      ),
    },
    { title: 'Nome de quem assina', dataIndex: 'nome_assinante', key: 'nome_assinante' },
    {
      title: '',
      key: 'action',
      width: 50,
      render: (record: Remetente) => (
        <Editar
          data-testid={`editar-remetente-${record.id}`}
          aria-label={`Editar ${record.tipo_display}`}
          className={`w-4 h-4 text-[#6F777C] ${onEditar ? 'cursor-pointer' : ''}`}
          onClick={onEditar ? () => onEditar(record) : undefined}
        />
      ),
    },
  ];

  return (
    <Table<Remetente>
      className="tabela-principal w-full"
      scroll={{ x: '100%' }}
      loading={isLoading}
      columns={columns}
      dataSource={data}
      rowKey={(record) => record.id.toString()}
      pagination={false}
    />
  );
};

export default ListagemDeRemetentes;
