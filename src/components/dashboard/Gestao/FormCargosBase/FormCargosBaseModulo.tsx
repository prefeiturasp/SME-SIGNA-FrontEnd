"use client";

import React, { useId, useState } from "react";
import { Select } from "antd";
import { Trash2 } from "lucide-react";
import CabecalhoPassoCargoBase from "./CabecalhoPassoCargoBase";

interface Faixa {
  id: number;
  de: string;
  ate: string;
  valor: string;
}

interface ConfiguracaoUe {
  id: number;
  tipos: string[];
  valor: string;
}

export const CRITERIOS_FAIXA_MODULO = [
  {
    chave: "turmas",
    titulo: "Turmas",
    descricao: "Defina o valor do módulo conforme a quantidade de turmas.",
  },
  {
    chave: "turnos_diurnos",
    titulo: "Turnos diurnos",
    descricao: "Defina o valor do módulo conforme a quantidade de turnos diurnos.",
  },
  {
    chave: "turnos_vespertinos",
    titulo: "Turnos vespertinos",
    descricao: "Defina o valor do módulo conforme a quantidade de turnos vespertinos.",
  },
  {
    chave: "turnos_noturnos",
    titulo: "Turnos noturnos",
    descricao: "Defina o valor do módulo conforme a quantidade de turnos noturnos.",
  },
  {
    chave: "dre",
    titulo: "Diretoria Regional de Educação",
    descricao: "Defina o valor do módulo conforme a quantidade de DREs considerada no cálculo.",
  },
] as const;

// Lista provisória: ainda não existe fonte de tipos de UE no front/API.
export const TIPOS_UE_OPCOES = [
  "CEI",
  "CEMEI",
  "CEU",
  "CIEJA",
  "EMEBS",
  "EMEF",
  "EMEFM",
  "EMEI",
].map((tipo) => ({ value: tipo, label: tipo }));

let proximoId = 1;
const gerarId = () => proximoId++;
const novaFaixa = (): Faixa => ({ id: gerarId(), de: "", ate: "", valor: "" });
const novaConfiguracaoUe = (): ConfiguracaoUe => ({ id: gerarId(), tipos: [], valor: "" });

// Mesmo visual do Input de ui/input, que depende do contexto de FormField (não usado aqui).
const CLASSE_INPUT =
  "flex h-10 w-full border border-[#dadada] bg-background px-3 py-2 text-sm font-medium rounded-[4px] outline-hidden focus:bg-[#E8F0FE] focus:border-[#ced4da]";

const somenteNumeros = (valor: string) => valor.replaceAll(/\D/g, "");

const BotaoExcluir: React.FC<{ onClick: () => void; testId: string }> = ({ onClick, testId }) => (
  <button
    type="button"
    aria-label="Excluir linha"
    className="mb-2 shrink-0 text-[#B22B2A] hover:opacity-80"
    onClick={onClick}
    data-testid={testId}
  >
    <Trash2 size={20} />
  </button>
);

const CampoNumero: React.FC<{
  label: string;
  value: string;
  placeholder: string;
  onChange: (valor: string) => void;
  testId: string;
}> = ({ label, value, placeholder, onChange, testId }) => {
  const id = useId();
  return (
    <div className="flex flex-col gap-2 flex-1 min-w-0">
      <label htmlFor={id} className="text-[14px] text-[#313131] font-bold">
        {label}
      </label>
      <input
        id={id}
        className={CLASSE_INPUT}
        inputMode="numeric"
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(somenteNumeros(e.target.value))}
        data-testid={testId}
      />
    </div>
  );
};

const BlocoCriterio: React.FC<{
  titulo: string;
  descricao: string;
  children: React.ReactNode;
  testId: string;
}> = ({ titulo, descricao, children, testId }) => (
  <section className="rounded-[4px] border border-[#DADADA] p-4" data-testid={testId}>
    <p className="text-[18px] font-bold">{titulo}</p>
    <p className="text-[14px] pb-4">{descricao}</p>
    <div className="flex flex-col gap-4">{children}</div>
  </section>
);

const BotaoAdicionar: React.FC<{ onClick: () => void; children: React.ReactNode; testId: string }> = ({
  onClick,
  children,
  testId,
}) => (
  <button
    type="button"
    className="self-start text-[14px] font-bold text-[#B22B2A] hover:underline"
    onClick={onClick}
    data-testid={testId}
  >
    {children}
  </button>
);

const BlocoFaixas: React.FC<{ chave: string; titulo: string; descricao: string }> = ({
  chave,
  titulo,
  descricao,
}) => {
  const [faixas, setFaixas] = useState<Faixa[]>(() => [novaFaixa()]);

  const atualizar = (id: number, campo: keyof Omit<Faixa, "id">, valor: string) =>
    setFaixas((atual) => atual.map((f) => (f.id === id ? { ...f, [campo]: valor } : f)));

  const excluir = (id: number) => setFaixas((atual) => atual.filter((f) => f.id !== id));

  const adicionar = () => setFaixas((atual) => [...atual, novaFaixa()]);

  return (
    <BlocoCriterio titulo={titulo} descricao={descricao} testId={`bloco-modulo-${chave}`}>
      {faixas.map((faixa, indice) => (
        <div key={faixa.id} className="flex items-end gap-4" data-testid={`faixa-${chave}-${indice}`}>
          <CampoNumero
            label="De"
            placeholder="Exemplo: 1"
            value={faixa.de}
            onChange={(v) => atualizar(faixa.id, "de", v)}
            testId={`input-${chave}-de-${indice}`}
          />
          <CampoNumero
            label="Até"
            placeholder="Exemplo: 10"
            value={faixa.ate}
            onChange={(v) => atualizar(faixa.id, "ate", v)}
            testId={`input-${chave}-ate-${indice}`}
          />
          <CampoNumero
            label="Valor do módulo"
            placeholder="Exemplo: 2"
            value={faixa.valor}
            onChange={(v) => atualizar(faixa.id, "valor", v)}
            testId={`input-${chave}-valor-${indice}`}
          />
          <BotaoExcluir
            onClick={() => excluir(faixa.id)}
            testId={`btn-excluir-faixa-${chave}-${indice}`}
          />
        </div>
      ))}
      <BotaoAdicionar onClick={adicionar} testId={`btn-adicionar-faixa-${chave}`}>
        + Adicionar faixa
      </BotaoAdicionar>
    </BlocoCriterio>
  );
};

const BlocoTiposUe: React.FC = () => {
  const [configuracoes, setConfiguracoes] = useState<ConfiguracaoUe[]>(() => [novaConfiguracaoUe()]);

  const atualizar = (id: number, dados: Partial<Omit<ConfiguracaoUe, "id">>) =>
    setConfiguracoes((atual) => atual.map((c) => (c.id === id ? { ...c, ...dados } : c)));

  const excluir = (id: number) =>
    setConfiguracoes((atual) => atual.filter((c) => c.id !== id));

  const adicionar = () => setConfiguracoes((atual) => [...atual, novaConfiguracaoUe()]);

  return (
    <BlocoCriterio
      titulo="Tipo de Unidade Educacional"
      descricao="Agrupe os tipos de unidade educacional que compartilham o mesmo valor do módulo."
      testId="bloco-modulo-tipo-ue"
    >
      {configuracoes.map((config, indice) => (
        <div key={config.id} className="flex items-end gap-4" data-testid={`config-ue-${indice}`}>
          <div className="flex flex-col gap-2 flex-1 min-w-0">
            <span className="text-[14px] text-[#313131] font-bold">Tipos de UE</span>
            <Select
              mode="multiple"
              allowClear
              size="large"
              placeholder="Selecione"
              options={TIPOS_UE_OPCOES}
              value={config.tipos}
              onChange={(tipos: string[]) => atualizar(config.id, { tipos })}
              aria-label="Tipos de UE"
              data-testid={`select-tipos-ue-${indice}`}
            />
          </div>
          <CampoNumero
            label="Valor do módulo"
            placeholder="Exemplo: 2"
            value={config.valor}
            onChange={(valor) => atualizar(config.id, { valor })}
            testId={`input-tipo-ue-valor-${indice}`}
          />
          <BotaoExcluir
            onClick={() => excluir(config.id)}
            testId={`btn-excluir-config-ue-${indice}`}
          />
        </div>
      ))}
      <BotaoAdicionar onClick={adicionar} testId="btn-adicionar-config-ue">
        + Adicionar configuração
      </BotaoAdicionar>
    </BlocoCriterio>
  );
};

const FormCargosBaseModulo: React.FC = () => {
  return (
    <>
      <CabecalhoPassoCargoBase
        title="Módulo do cargo"
        subtitle="Configure os valores utilizados no cálculo do módulo para cada critério. Adicione as faixas ou os tipos de unidade e informe o valor correspondente."
      />
      <div className="flex flex-col gap-4">
        {CRITERIOS_FAIXA_MODULO.map((criterio) => (
          <BlocoFaixas
            key={criterio.chave}
            chave={criterio.chave}
            titulo={criterio.titulo}
            descricao={criterio.descricao}
          />
        ))}
        <BlocoTiposUe />
      </div>
    </>
  );
};

export default FormCargosBaseModulo;
