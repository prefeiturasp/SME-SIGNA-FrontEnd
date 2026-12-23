import * as React from "react";
import { ChevronDown } from "lucide-react";
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@/components/ui/popover";
import {
    Command,
    CommandInput,
    CommandItem,
    CommandList,
    CommandEmpty,
} from "@/components/ui/command";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface Option {
    label: string;
    value: string;
}

interface ComboboxProps {
    options: Option[];
    value: string;
    onChange: (value: string) => void;
    placeholder?: string;
    disabled?: boolean;
    className?: string;
    "data-testid"?: string;
}

export function Combobox({
    options,
    value,
    onChange,
    placeholder = "Selecione...",
    disabled = false,
    className,
    "data-testid": dataTestId,
}: ComboboxProps) {
    const [open, setOpen] = React.useState(false);
    const selected = options.find((opt) => opt.value === value);

    return (
        <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
                <Button
                    type="button"
                    variant="customOutline"
                    role="combobox"
                    aria-expanded={open}
                    className={cn(
                        "w-full justify-between text-[14px] text-[#313131] font-normal disabled:opacity-100 disabled:bg-[#F5F5F5]",
                        className
                    )}
                    disabled={disabled}
                    data-testid={dataTestId}
                >
                    {selected ? (
                        <span className="truncate">{selected.label}</span>
                    ) : (
                        <span className="truncate text-muted-foreground">
                            {placeholder}
                        </span>
                    )}
                    <ChevronDown aria-hidden="true" className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                </Button>
            </PopoverTrigger>
            <PopoverContent
                align="start"
                sideOffset={4}
                className="w-(--radix-popover-trigger-width) p-0 min-w-[200px]"
            >
                <Command>
                    <CommandInput placeholder="Buscar..." />
                    <CommandList>
                        <CommandEmpty>Nenhuma opção encontrada.</CommandEmpty>
                        {options.map((opt) => (
                            <CommandItem
                                key={opt.value}
                                value={opt.label}
                                onSelect={() => {
                                    onChange(opt.value);
                                    setOpen(false);
                                }}
                                className={cn(
                                    "cursor-pointer",
                                    value === opt.value
                                        ? "bg-[#B22B2A] text-white"
                                        : "",
                                    "data-highlighted:bg-[#B22B2A] data-highlighted:text-white"
                                )}
                            >
                                {opt.label}
                            </CommandItem>
                        ))}
                    </CommandList>
                </Command>
            </PopoverContent>
        </Popover>
    );
}
