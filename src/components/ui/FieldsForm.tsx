import { Button } from "@/components/ui/button";
import { InputBaseMask } from "@/components/ui/input-base";

import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Field } from "@/components/ui/field";
import { FieldValues, Control, FieldPath } from "react-hook-form";
import type { ReactNode } from "react";
import { FormControl, FormDescription, FormField, FormLabel, FormMessage, FormItem } from "./form";
import { Calendar } from "@/components/ui/calendar";
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@/components/ui/popover";

import { format, isValid } from "date-fns";
import { CalendarIcon, Loader2 } from "lucide-react";
import CustomCalendar from "@/assets/icons/CustomCalendar";
import { cn } from "@/lib/utils";
import { DatePicker, Switch } from "antd";
import dayjs from "dayjs";
import type { Dayjs } from "dayjs";
import { MultiSelect } from "@/components/ui/multi-select";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
const isDate = (value: unknown): value is Date => value instanceof Date;

interface PropsField<TFieldValues extends FieldValues = FieldValues> {
    control: Control<TFieldValues>;
    name: FieldPath<TFieldValues>;
    label: string | ReactNode;
    placeholder?: string;
    dataTestId?: string;
    type?: string;
    disabled?: boolean;
    allowClear?: boolean;
    showBlankSpace?: boolean;
    description?: string | ReactNode;
    [key: string]: unknown;
}

interface FieldSecondary {
    label: string; subtitle: string; value: string;
}


interface PropsFieldSecondary {
    fields: FieldSecondary[];
}


export const CheckboxFieldSecondary = <TFieldValues extends FieldValues = FieldValues,>({ control, name, showBlankSpace, fields }: PropsField<TFieldValues> & PropsFieldSecondary) => {
    return (
        <FormField
            control={control}
            name={name}
            render={({ field }) => (
                <FormItem>

                    <FormControl>
                        <RadioGroup
                            value={field.value}
                            onValueChange={field.onChange}

                            className="w-fit "
                        >
                            <div className="flex flex-col  mt-4 gap-3">
                                {fields.map((field) => (
                                    <Field orientation="horizontal" key={field.value} className="flex items-start">
                                        <RadioGroupItem
                                            value={field.value}
                                            id={field.value}
                                            aria-label={field.value}
                                        />
                                        <div className="flex flex-col items-start ">
                                            <p className=" text-[#313131]">
                                                {field.label}
                                            </p>
                                            <p className="text-[12px] text-[#9CA3B9]">
                                                {field.subtitle}
                                            </p>
                                        </div>
                                    </Field>
                                ))}
                            </div>
                        </RadioGroup>
                    </FormControl>
                    <FormMessage showBlankSpace={showBlankSpace} />
                </FormItem>
            )}
        ></FormField>

    );
};






export const CheckboxField = <TFieldValues extends FieldValues = FieldValues,>({ onChange, control, name, label, dataTestId, showBlankSpace, disabled }: PropsField<TFieldValues> & { onChange?: (value: string) => void; disabled?: boolean }) => {
    return (
        <FormField
            control={control}
            name={name}
            render={({ field }) => (
                <FormItem>
                    <FormLabel className="required text-[#313131] font-bold">
                        {label}
                    </FormLabel>
                    <FormControl>
                        <RadioGroup
                            value={field.value}
                            onValueChange={(value) => {
                                field.onChange(value);
                                onChange?.(value);
                            }}
                            defaultValue="sim"
                            className="w-fit "
                            disabled={disabled}
                        >
                            <div className="flex items-center mt-4 gap-3">
                                <Field orientation="horizontal">
                                    <RadioGroupItem
                                        value="sim"
                                        id={dataTestId + "-sim"}
                                        aria-label={dataTestId + "-sim"}
                                    />
                                    <Label htmlFor="doc-sim">Sim</Label>
                                </Field>

                                <Field orientation="horizontal">
                                    <RadioGroupItem
                                        value="nao"
                                        id={dataTestId + "-nao"}
                                        aria-label={dataTestId + "-nao"}
                                    />
                                    <Label htmlFor="doc-nao">Não</Label>
                                </Field>
                            </div>
                        </RadioGroup>
                    </FormControl>
                    <FormMessage showBlankSpace={showBlankSpace} />
                </FormItem>
            )}
        ></FormField>

    );
};
export const InputField = <TFieldValues extends FieldValues = FieldValues,>({
    control, name, label, placeholder, dataTestId, type = "text",
    disabled = false, mask, maxLength, showBlankSpace = true, description, apenasNumeros = false }:
    { control: Control<TFieldValues>; name: FieldPath<TFieldValues>; label: string | ReactNode; placeholder?: string; dataTestId?: string; type?: string; disabled?: boolean; mask?: string; maxLength?: number; showBlankSpace?: boolean; description?: ReactNode; /** Descarta o que não for dígito durante a digitação. */ apenasNumeros?: boolean; [key: string]: unknown }) => {
    return (
        <FormField
            control={control}
            name={name}

            render={({ field, fieldState }) => (
                <FormItem >
                    <FormLabel className="required text-[#313131] font-bold">
                        {label}
                    </FormLabel>
                    <FormControl >
                        <InputBaseMask
                            mask={mask}
                            type={type}
                            placeholder={placeholder}
                            value={field.value ?? ""}
                            inputMode={apenasNumeros ? "numeric" : undefined}
                            onChange={(value) => {
                                const novoValor = apenasNumeros
                                    ? value.target.value.replace(/\D/g, "")
                                    : value.target.value;
                                if (novoValor !== field.value) {
                                    field.onChange(novoValor);
                                }
                            }}
                            data-testid={dataTestId}
                            disabled={disabled}
                            maxLength={maxLength}
                            className={cn(fieldState?.error && "border-destructive!")}
                        />
                    </FormControl>
                    {description ? (
                        <FormDescription className="text-xs text-[#42474A]">{description}</FormDescription>
                    ) : null}
                    <FormMessage showBlankSpace={showBlankSpace} />
                </FormItem>
            )}
        />
    );
};

interface SelectOption {
    value: string;
    label: string;
}

export const SelectField = <TFieldValues extends FieldValues = FieldValues,>({
    control,
    name,
    label,
    placeholder,
    dataTestId,
    options,
    disabled = false,
    showBlankSpace = true,
    onValueChange,
    isLoading = false,
    extraContent,
}: {
    control: Control<TFieldValues>;
    name: FieldPath<TFieldValues>;
    label: string | ReactNode;
    placeholder?: string;
    dataTestId?: string;
    options: SelectOption[];
    disabled?: boolean;
    showBlankSpace?: boolean;
    onValueChange?: (value: string) => void;
    isLoading?: boolean;
    extraContent?: ReactNode;
    [key: string]: unknown;
}) => {
    return (
        <FormField
            control={control}
            name={name}
            render={({ field, fieldState }) => (
                <FormItem >
                    <FormLabel className="required text-[#313131] font-bold">
                        {label}
                    </FormLabel>
                    <FormControl>
                        {isLoading ? (
                            <div className="flex h-10 items-center justify-center">
                                <Loader2 className="w-4 h-4 animate-spin text-primary " />
                            </div>
                        ) : (
                            <Select
                                key={field.value}
                                value={field.value}
                                onValueChange={(value) => {
                                    field.onChange(value);
                                    onValueChange?.(value);
                                }}
                                disabled={disabled}
                            >
                                <SelectTrigger
                                    data-testid={dataTestId}
                                    className={cn(fieldState?.error && "border-destructive!")}
                                >
                                    <SelectValue placeholder={placeholder} />
                                </SelectTrigger>
                                <SelectContent>
                                    {options.map((option) => (
                                        <SelectItem key={option.value} value={option.value}>
                                            {option.label}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                                {extraContent && <>{extraContent}</>}  
                            </Select>
                        )}
                        
                    </FormControl>
                    <FormMessage showBlankSpace={showBlankSpace} />
                    
                </FormItem>
            )}
        />
    );
};

export const MultiSelectField = ({
    control,
    name,
    label,
    placeholder,
    dataTestId,
    options,
    disabled = false,
    showBlankSpace = true,
}: {
    control: Control<FieldValues>;
    name: string;
    label: string | ReactNode;
    placeholder?: string;
    dataTestId?: string;
    options: SelectOption[];
    disabled?: boolean;
    showBlankSpace?: boolean;
    [key: string]: unknown;
}) => {
    return (
        <FormField
            control={control}
            name={name}
            render={({ field, fieldState }) => (
                <FormItem>
                    <FormLabel className="text-[#313131] font-bold">{label}</FormLabel>
                    <FormControl>
                        <MultiSelect
                            value={Array.isArray(field.value) ? field.value : []}
                            onChange={field.onChange}
                            options={options}
                            placeholder={placeholder}
                            disabled={disabled}
                            data-testid={dataTestId}
                            className={cn(fieldState?.error && "border-destructive!")}
                        />
                    </FormControl>
                    <FormMessage showBlankSpace={showBlankSpace} />
                </FormItem>
            )}
        />
    );
};


  


export const DateField = <TFieldValues extends FieldValues = FieldValues,>({ control, name, label, placeholder, allowClear = true, showBlankSpace = true, onClear, disabled, message }: PropsField<TFieldValues> & { onClear?: () => void; disabled?: boolean; message?: ReactNode }) => {
    return (
        <FormField
            control={control}
            name={name}
            render={({ field, fieldState}) => {
                const value =
                    isDate(field.value) && isValid(field.value)
                        ? dayjs(field.value)
                        : null;

                return (
                    <FormItem className="flex flex-col">
                        <FormLabel className="required text-[#313131] font-bold mb-0">
                            {label}
                        </FormLabel>

                        <FormControl>
                            <DatePicker
                                allowClear={allowClear}
                                format="DD/MM/YYYY"
                                size="large"
                                value={value}
                                className={cn(
                                    disabled && "opacity-50",
                                    fieldState?.error && "border-destructive!",
                                )}
                                placeholder={placeholder ?? "Selecione a data"}
                                onKeyDown={(event) => {
                                    if (event.key === "Enter") {
                                        event.preventDefault();
                                        event.stopPropagation();
                                    }
                                }}
                                onChange={(date) => {
                                    field.onChange(date ? date.toDate() : null);
                                }}
                                onBlur={field.onBlur}
                                style={{ width: "100%" }}
                                onClear={onClear}                              
                                suffixIcon={
                                    <CustomCalendar />
                                }
                                disabled={disabled}
                            />
                        </FormControl>

                        <FormMessage showBlankSpace={showBlankSpace}>{message}</FormMessage>
                    </FormItem>
                );
            }}
        />
    );
};

const formatarPeriodo = (periodo?: { from?: Date; to?: Date }) => {
    if (!periodo?.from) return null;
    const inicio = format(periodo.from, "dd/MM/yyyy");
    return periodo.to ? `${inicio} - ${format(periodo.to, "dd/MM/yyyy")}` : inicio;
};

export const DateRangeField = <TFieldValues extends FieldValues = FieldValues,>({ control, name, label, placeholder, showBlankSpace = true }: PropsField<TFieldValues>) => {
    return (
        <FormField
            control={control}
            name={name}
            render={({ field }) => (
                <FormItem className="flex flex-col">
                    <FormLabel className="required text-[#313131] font-bold mb-0">
                        {label}
                    </FormLabel>

                    <Popover>
                        <PopoverTrigger asChild>
                            <FormControl>
                                <Button
                                    variant="customOutline"
                                    size="lg"
                                    className={cn(
                                        "pl-3 text-left font-normal",
                                        !field.value?.from && "text-muted-foreground",
                                    )}
                                >
                                    {formatarPeriodo(field.value) ?? (
                                        <span>{placeholder ?? "Selecione um período"}</span>
                                    )}
                                    <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                                </Button>
                            </FormControl>
                        </PopoverTrigger>

                        <PopoverContent className="w-auto p-0" align="start">
                            <Calendar
                                mode="range"
                                selected={field.value}
                                onSelect={field.onChange}
                                numberOfMonths={2}
                            />
                        </PopoverContent>
                    </Popover>

                    <FormMessage showBlankSpace={showBlankSpace} />
                </FormItem>
            )}
        />
    );
};

export const DateRangePickerField = <TFieldValues extends FieldValues = FieldValues,>({ control, name, label, placeholder, allowClear = true, showBlankSpace = true }: PropsField<TFieldValues>) => {
    return (
        <FormField
            control={control}
            name={name}
            render={({ field }) => {
                const value: [Dayjs | null, Dayjs | null] | null =
                    isDate(field.value?.from) && isValid(field.value?.from)
                        ? [
                            dayjs(field.value.from),
                            isDate(field.value?.to) && isValid(field.value?.to)
                                ? dayjs(field.value.to)
                                : null,
                        ]
                        : null;

                return (
                    <FormItem className="flex flex-col">
                        <FormLabel className="required text-[#313131] font-bold mb-0">
                            {label}
                        </FormLabel>

                        <FormControl>
                            <DatePicker.RangePicker
                                allowClear={allowClear}
                                format="DD/MM/YYYY"
                                size="large"
                                value={value}
                                placeholder={[
                                    placeholder ?? "Data inicial",
                                    placeholder ?? "Data final",
                                ]}
                                onKeyDown={(event) => {
                                    if (event.key === "Enter") {
                                        event.preventDefault();
                                        event.stopPropagation();
                                    }
                                }}
                                onChange={(dates) => {
                                    field.onChange(
                                        dates
                                            ? {
                                                from: dates[0]?.toDate(),
                                                to: dates[1]?.toDate(),
                                            }
                                            : null,
                                    );
                                }}
                                onBlur={field.onBlur}
                                style={{ width: "100%" }}
                            />
                        </FormControl>

                        <FormMessage showBlankSpace={showBlankSpace} />
                    </FormItem>
                );
            }}
        />
    );
};



export const SwitchField = <TFieldValues extends FieldValues = FieldValues,>({
    control,
    name,
    label,
    dataTestId,
    disabled = false,
    showBlankSpace = true,
    description,
    onChange,
}: PropsField<TFieldValues> & { onChange?: (value: boolean) => void }) => {
    return (
        <FormField
            control={control}
            name={name}
            render={({ field }) => (
                <FormItem>
                    <div className="flex items-center justify-between">
                        <div>
                            <FormLabel className="text-[#313131] font-bold">
                                {label}
                            </FormLabel>
                            <p className="text-sm max-w-[511px]">
                                {description}
                            </p>
                        </div>

                        <FormControl className="min-w-[22px]">
                            <Switch
                                checked={!!field.value}
                                onChange={(checked) => {
                                    field.onChange(checked);
                                    onChange?.(checked as boolean);
                                }}
                                disabled={disabled}
                                data-testid={dataTestId}
                                checkedChildren="Sim" unCheckedChildren="Não"
                            />
                        </FormControl>
                    </div>

                    <FormMessage showBlankSpace={showBlankSpace} />
                </FormItem>
            )}
        />
    );
};


export enum EnumCheckbox {
    SIM = "sim",
    NAO = "nao",
  }