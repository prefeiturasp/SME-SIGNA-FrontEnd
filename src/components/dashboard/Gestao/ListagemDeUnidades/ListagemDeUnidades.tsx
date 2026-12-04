'use client'

import { itemRender, MostrarRegistros } from '@/components/pagination/utils';
import { Pagination, Table } from 'antd';
import type { TableProps } from 'antd';
import { UnidadeGestao } from '@/types/gestao';
import SimpleTableHeader from '../../SimpleTableHeader/SimpleTableHeader';
import { formatDateAndHour } from '@/utils/formatDate';
import Editar from '@/assets/icons/Editar';
import { useRouter } from 'next/navigation';

interface ListagemDeUnidadesProps {
  data: UnidadeGestao[];
  isLoading?: boolean;
  total: number;
  page: number;
  onPageChange?: (page: number) => void;
}

const exibirOuTraco = (valor: string | null | undefined) => valor || '-';

const ListagemDeUnidades: React.FC<ListagemDeUnidadesProps> = ({
  total,
  page,
  data,
  isLoading = false,
  onPageChange,
}) => {
  const router = useRouter();

  const columns: TableProps<UnidadeGestao>['columns'] = [
    { title: 'Nome da unidade', dataIndex: 'nome', key: 'nome', width: '30%' },
    { title: 'Código hierárquico (EH)', dataIndex: 'codigo_hierarquico', key: 'codigo_hierarquico', width: '170px' },
    { title: 'Código da UE', dataIndex: 'codigo_ue', key: 'codigo_ue', width: '120px', render: exibirOuTraco },
    { title: 'DRE', dataIndex: 'dre', key: 'dre' },
    { title: 'Tipo de UE', dataIndex: 'tipo_ue', key: 'tipo_ue', width: '110px' },
    { title: 'Distrito', dataIndex: 'distrito', key: 'distrito', render: exibirOuTraco },
    { title: 'Atualizado em', dataIndex: 'atualizado_em', key: 'atualizado_em', width: '150px', render: (text: string | null) => formatDateAndHour(text) },
    {
      title: '',
      key: 'action',
      width: 50,
      render: (record: UnidadeGestao) => (
        <Editar
          data-testid="edit-icon-button"
          className='w-4 h-4 fill-[#000000] cursor-pointer'
          onClick={() => {
            router.push(`/pages/gestao/criar-editar-unidade?id=${record.id}`);
          }}
        />
      ),
    },
  ];

  return (
    <div className="flex flex-col gap-1 bg-white">
      <SimpleTableHeader
        title="Lista de unidades"
        subtitle="Consulte as unidades cadastradas no sistema. Use o ícone de edição para alterar os dados de uma unidade."
      />
      <div className="w-full pb-2">
        <Table<UnidadeGestao>
          className="tabela-principal w-full"
          scroll={{ x: '100%' }}
          loading={isLoading}
          columns={columns}
          dataSource={data}
          rowKey={(record) => record.id.toString()}
          pagination={false}
        />
        <div className="grid grid-cols-[1fr_auto_1fr] items-center justify-between py-3">
          <MostrarRegistros page={page} total={total} />
          <Pagination
            current={page}
            pageSize={10}
            total={total}
            showSizeChanger={false}
            onChange={onPageChange}
            itemRender={itemRender}
          />
        </div>
      </div>
    </div>
  );
};

export default ListagemDeUnidades;
