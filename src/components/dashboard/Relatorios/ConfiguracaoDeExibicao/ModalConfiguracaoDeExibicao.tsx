"use client";

import React, { useState } from "react";
import { LockKeyhole, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import { useConfiguracaoDeExibicao } from "@/hooks/useConfiguracaoDeExibicao";
import { ColunaRelatorio, ConfiguracaoDeExibicao, TipoConsultaRelatorio } from "@/types/relatorio";
import {
  colunasDoTipo,
  colunasObrigatoriasDoTipo,
  colunasOpcionaisDoTipo,
} from "@/utils/relatorios/relatorio";

interface ColunaProps {
  coluna: ColunaRelatorio;
  titulo: string;
}

const CaixaDeSelecao: React.FC<React.ComponentProps<typeof Checkbox>> = (props) => (
  <span className="flex size-6 shrink-0 items-center justify-center">
    <Checkbox className="size-[18px] rounded-[3px] disabled:cursor-default" {...props} />
  </span>
);

const ColunaObrigatoria: React.FC<ColunaProps> = ({ coluna, titulo }) => (
  <div className="flex h-10 items-center gap-2 rounded-lg px-1" data-testid={`coluna-obrigatoria-${coluna}`}>
    <CaixaDeSelecao id={`coluna-${coluna}`} checked disabled />
    <label htmlFor={`coluna-${coluna}`} className="flex-1 text-[14px] text-texto-desabilitado">
      {titulo}
    </label>
    <span className="flex items-center gap-1 text-[12px] text-texto-desabilitado">
      <LockKeyhole className="size-3" />
      Obrigatória
    </span>
  </div>
);

interface ColunaOpcionalProps extends ColunaProps {
  marcada: boolean;
  onMarcar: (coluna: ColunaRelatorio, marcada: boolean) => void;
}

const ColunaOpcional: React.FC<ColunaOpcionalProps> = ({ coluna, titulo, marcada, onMarcar }) => (
  <label htmlFor={`coluna-${coluna}`} className="flex h-10 cursor-pointer items-center gap-2 rounded-lg px-1">
    <CaixaDeSelecao
      id={`coluna-${coluna}`}
      checked={marcada}
      onCheckedChange={(checked) => onMarcar(coluna, checked === true)}
    />
    <span className="text-[14px] text-texto-principal">{titulo}</span>
  </label>
);

interface GrupoDeColunasProps {
  titulo: string;
  className?: string;
  children: React.ReactNode;
}

const GrupoDeColunas: React.FC<GrupoDeColunasProps> = ({ titulo, className, children }) => (
  <div className={cn("flex flex-col gap-2", className)}>
    <p className="text-[14px] font-bold text-texto-principal">{titulo}</p>
    <div className="flex flex-col">{children}</div>
  </div>
);

interface CampoAgruparPorProps {
  tipo: TipoConsultaRelatorio;
  valor: ColunaRelatorio | null;
  onSelecionar: (coluna: ColunaRelatorio) => void;
}

const CampoAgruparPor: React.FC<CampoAgruparPorProps> = ({ tipo, valor, onSelecionar }) => (
  <div className="flex flex-col gap-2">
    <label htmlFor="agrupar-por" className="text-[14px] font-bold text-texto-principal">
      Agrupar por
    </label>
    <Select value={valor ?? ""} onValueChange={(coluna) => onSelecionar(coluna as ColunaRelatorio)}>
      <SelectTrigger
        id="agrupar-por"
        className="border-borda-padrao px-4 text-[14px] text-texto-principal data-placeholder:text-texto-desabilitado"
        data-testid="select-agrupar-por"
      >
        <SelectValue placeholder="Selecione" />
      </SelectTrigger>
      <SelectContent>
        {colunasDoTipo(tipo).map(({ key, title }) => (
          <SelectItem key={key} value={key}>
            {title}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  </div>
);

interface Props {
  tipo: TipoConsultaRelatorio;
  configuracao: ConfiguracaoDeExibicao;
  onAplicar: (configuracao: ConfiguracaoDeExibicao) => void;
  children: React.ReactNode;
}

const ModalConfiguracaoDeExibicao: React.FC<Props> = ({ tipo, configuracao, onAplicar, children }) => {
  const [aberto, setAberto] = useState(false);
  const { rascunho, alterada, reiniciar, marcarColuna, selecionarAgrupamento } =
    useConfiguracaoDeExibicao(configuracao);

  const alterarAbertura = (abrir: boolean) => {
    if (abrir) reiniciar();
    setAberto(abrir);
  };

  const aplicar = () => {
    onAplicar(rascunho);
    setAberto(false);
  };

  return (
    <Sheet open={aberto} onOpenChange={alterarAbertura}>
      <SheetTrigger asChild>{children}</SheetTrigger>
      <SheetContent
        exibirBotaoFechar={false}
        overlayClassName="bg-overlay backdrop-blur-[3.5px]"
        className="flex w-full flex-col gap-8 overflow-y-auto border-none bg-white p-8 sm:max-w-[560px]"
        data-testid="modal-configuracao-exibicao"
      >
        <div className="flex items-center gap-8">
          <div className="flex flex-1 flex-col gap-[10px] text-texto-principal">
            <SheetTitle className="text-[20px] font-bold text-texto-principal">Configuração de exibição</SheetTitle>
            <SheetDescription className="text-[14px] text-texto-principal">
              Defina quais informações serão apresentadas e como os registros serão organizados.
            </SheetDescription>
          </div>
          <SheetClose className="text-texto-desabilitado" aria-label="Fechar" data-testid="btn-fechar-configuracao">
            <X className="size-6" />
          </SheetClose>
        </div>

        <CampoAgruparPor tipo={tipo} valor={rascunho.agruparPor} onSelecionar={selecionarAgrupamento} />

        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-[10px] border-b border-borda-padrao pb-4 text-texto-principal">
            <p className="text-[20px] font-bold">Personalizar colunas</p>
            <p className="text-[14px]">
              Escolha as informações adicionais que deseja visualizar no relatório. As colunas obrigatórias serão
              sempre apresentadas.
            </p>
          </div>

          <GrupoDeColunas titulo="Colunas obrigatórias">
            {colunasObrigatoriasDoTipo(tipo).map(({ key, title }) => (
              <ColunaObrigatoria key={key} coluna={key} titulo={title} />
            ))}
          </GrupoDeColunas>

          <GrupoDeColunas titulo="Colunas opcionais" className="border-b border-borda-padrao pb-4">
            {colunasOpcionaisDoTipo(tipo).map(({ key, title }) => (
              <ColunaOpcional
                key={key}
                coluna={key}
                titulo={title}
                marcada={rascunho.colunas.includes(key)}
                onMarcar={marcarColuna}
              />
            ))}
          </GrupoDeColunas>
        </div>

        <div className="flex gap-4 self-end">
          <SheetClose asChild>
            <Button type="button" variant="outline" className="px-8 font-bold" data-testid="btn-cancelar-configuracao">
              Cancelar
            </Button>
          </SheetClose>
          <Button
            type="button"
            variant="destructive"
            className="font-bold disabled:border-marca/50 disabled:bg-botao-desabilitado disabled:text-marca/50 disabled:opacity-100"
            disabled={!alterada}
            onClick={aplicar}
            data-testid="btn-aplicar-configuracao"
          >
            Aplicar configurações
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
};

export default ModalConfiguracaoDeExibicao;
