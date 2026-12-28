"use client";

import * as React from "react";
import { Check, ChevronDown, ChevronUp, Loader2, Minus, X } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Command,
  CommandEmpty,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { cn } from "@/lib/utils";

export interface MultiSelectCheckboxOption {
  label: string;
  value: string;
  /** Texto de apoio exibido abaixo do rótulo na lista. */
  description?: string;
  /** Texto curto da etiqueta da opção selecionada (padrão: o rótulo). */
  tagLabel?: string;
  disabled?: boolean;
}

interface MultiSelectCheckboxProps {
  options: MultiSelectCheckboxOption[];
  value: string[];
  onChange: (value: string[]) => void;
  placeholder?: string;
  /** Exibe o campo "Pesquisar..." no topo da lista. */
  searchable?: boolean;
  /** Texto do item que marca/desmarca todas as opções habilitadas. */
  selectAllLabel?: string;
  /** Exibe o item que marca/desmarca todas as opções. */
  showSelectAll?: boolean;
  disabled?: boolean;
  isLoading?: boolean;
  emptyMessage?: string;
  className?: string;
  "data-testid"?: string;
}

type EstadoCheckbox = boolean | "indeterminate";

const CaixaSelecao = ({ estado, disabled }: { estado: EstadoCheckbox; disabled?: boolean }) => (
  <span
    aria-hidden
    className={cn(
      "flex h-4 w-4 shrink-0 items-center justify-center rounded-sm border",
      estado ? "bg-[#B22B2A] border-[#B22B2A] text-white" : "bg-white border-[#dadada]",
      disabled && "opacity-50"
    )}
  >
    {estado === true && <Check className="h-3 w-3" />}
    {estado === "indeterminate" && <Minus className="h-3 w-3" />}
  </span>
);

/**
 * Select com múltipla escolha por checkbox, item "Selecionar todas" com estado
 * parcial e tags removíveis (em uma única linha) no campo.
 */
export function MultiSelectCheckbox({
  options,
  value,
  onChange,
  placeholder = "Selecione",
  searchable = false,
  selectAllLabel = "Selecionar todas",
  showSelectAll = true,
  disabled = false,
  isLoading = false,
  emptyMessage = "Nenhuma opção encontrada.",
  className,
  "data-testid": dataTestId,
}: Readonly<MultiSelectCheckboxProps>) {
  const [open, setOpen] = React.useState(false);
  const listaId = React.useId();

  const habilitadas = React.useMemo(
    () => options.filter((opt) => !opt.disabled).map((opt) => opt.value),
    [options]
  );
  const selecionadasHabilitadas = habilitadas.filter((v) => value.includes(v));

  let estadoTodas: EstadoCheckbox = false;
  if (habilitadas.length > 0 && selecionadasHabilitadas.length === habilitadas.length) {
    estadoTodas = true;
  } else if (value.length > 0) {
    estadoTodas = "indeterminate";
  }

  const alternar = (optionValue: string) => {
    onChange(
      value.includes(optionValue)
        ? value.filter((v) => v !== optionValue)
        : [...value, optionValue]
    );
  };

  const alternarTodas = () => {
    onChange(estadoTodas === true ? [] : habilitadas);
  };

  const remover = (optionValue: string, e: React.SyntheticEvent) => {
    e.stopPropagation();
    e.preventDefault();
    // O botão de remover fica `disabled` junto com o campo, então não chega aqui desabilitado.
    onChange(value.filter((v) => v !== optionValue));
  };

  const selecionadas = value
    .map((val) => options.find((opt) => opt.value === val))
    .filter((opt): opt is MultiSelectCheckboxOption => opt !== undefined);

  const Chevron = open ? ChevronUp : ChevronDown;

  return (
    <Popover open={open} onOpenChange={(aberto) => !disabled && setOpen(aberto)}>
      <PopoverTrigger asChild>
        <div
          // div e não button: as tags têm botões de remover, e button aninhado é HTML inválido.
          // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role
          role="combobox"
          tabIndex={disabled ? -1 : 0}
          aria-expanded={open}
          aria-controls={listaId}
          aria-haspopup="listbox"
          aria-disabled={disabled}
          data-testid={dataTestId}
          onKeyDown={(e) => {
            if (!disabled && (e.key === "Enter" || e.key === " ")) {
              e.preventDefault();
              setOpen((aberto) => !aberto);
            }
          }}
          className={cn(
            "flex h-10 w-full items-center justify-between gap-2 rounded-lg border bg-white px-3 text-sm",
            "focus:outline-hidden focus:ring-2 focus:ring-ring focus:ring-offset-2",
            open ? "border-[#B22B2A]" : "border-[#dadada]",
            disabled
              ? "cursor-not-allowed bg-[var(--ant-color-bg-container-disabled)] opacity-60"
              : "cursor-pointer",
            className
          )}
        >
          <div className="flex min-w-0 flex-1 items-center gap-1 overflow-hidden">
            {selecionadas.length === 0 ? (
              <span className="truncate text-[14px] text-[#9CA3B9]">{placeholder}</span>
            ) : (
              selecionadas.map((opt) => (
                <span
                  key={opt.value}
                  className="inline-flex shrink-0 items-center gap-1 rounded bg-[#F1F5F9] border border-[#DADADA] px-2 py-0.5 text-xs text-[#313131] whitespace-nowrap"
                >
                  {opt.tagLabel ?? opt.label}
                  <button
                    type="button"
                    aria-label={`Remover ${opt.tagLabel ?? opt.label}`}
                    disabled={disabled}
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={(e) => remover(opt.value, e)}
                    className="rounded-full text-[#6B7280] hover:text-[#313131] disabled:cursor-not-allowed"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))
            )}
          </div>
          {isLoading ? (
            <Loader2 className="h-4 w-4 shrink-0 animate-spin text-primary" />
          ) : (
            <Chevron className="h-4 w-4 shrink-0 opacity-60" />
          )}
        </div>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        sideOffset={4}
        className="w-(--radix-popover-trigger-width) min-w-[220px] p-0"
      >
        <Command id={listaId}>
          {searchable && <CommandInput placeholder="Pesquisar..." />}
          <CommandList className="max-h-[300px]">
            <CommandEmpty>{emptyMessage}</CommandEmpty>
            {showSelectAll && habilitadas.length > 0 && (
              <CommandItem
                value={`__todas__ ${selectAllLabel}`}
                onSelect={alternarTodas}
                className="cursor-pointer flex items-center gap-2"
                data-testid={dataTestId ? `${dataTestId}-selecionar-todas` : undefined}
              >
                <CaixaSelecao estado={estadoTodas} />
                <span>{selectAllLabel}</span>
              </CommandItem>
            )}
            {options.map((opt) => (
              <CommandItem
                key={opt.value}
                value={`${opt.label} ${opt.value}`}
                disabled={opt.disabled}
                onSelect={() => alternar(opt.value)}
                className={cn(
                  "flex items-center gap-2",
                  opt.disabled ? "cursor-not-allowed text-[#9CA3B9]" : "cursor-pointer"
                )}
              >
                <CaixaSelecao estado={value.includes(opt.value)} disabled={opt.disabled} />
                <span className="flex flex-col">
                  <span>{opt.label}</span>
                  {opt.description && (
                    <span className="text-[12px] text-[#9CA3B9]">{opt.description}</span>
                  )}
                </span>
              </CommandItem>
            ))}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
