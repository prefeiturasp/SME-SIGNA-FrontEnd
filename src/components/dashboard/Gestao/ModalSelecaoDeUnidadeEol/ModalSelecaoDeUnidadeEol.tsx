"use client";

import { FormProvider } from "react-hook-form";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Combobox } from "@/components/ui/Combobox";
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useModalSelecaoDeUnidadeEol } from "@/hooks/useModalSelecaoDeUnidadeEol";
import type { formSchemaSelecaoDeUnidadeEolData } from "./formSchemaSelecaoDeUnidadeEol";

interface ModalSelecaoDeUnidadeEolProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm?: (values: formSchemaSelecaoDeUnidadeEolData) => void;
  /** Cadastro de unidade que não está no EOL. */
  onCadastrarSemEol?: () => void;
}

const Carregando = () => (
  <div className="flex h-10 items-center justify-center">
    <Loader2 className="w-4 h-4 animate-spin text-primary" />
  </div>
);

export default function ModalSelecaoDeUnidadeEol({
  isOpen,
  onClose,
  onConfirm,
  onCadastrarSemEol,
}: Readonly<ModalSelecaoDeUnidadeEolProps>) {
  const {
    form,
    onSubmitForm,
    onChangeDre,
    handleClose,
    codigoDre,
    dresOpcoes,
    uesOpcoes,
    isLoadingDres,
    isLoadingUes,
    isVerificando,
  } = useModalSelecaoDeUnidadeEol({ onConfirm, onClose });

  return (
    <FormProvider {...form}>
      <Dialog open={isOpen}>
        <DialogContent className="max-w-[560px] p-8 overflow-y-auto max-h-[90vh]" closeButton={false}>
          <DialogHeader className="mb-4">
            <DialogTitle className="text-[20px] font-bold">Selecione uma unidade</DialogTitle>
            <DialogDescription className="text-sm text-black">
              Selecione a DRE e a unidade educacional ou, caso não encontre a unidade, prossiga com o cadastro manual.
            </DialogDescription>
          </DialogHeader>

          <form
            onSubmit={(event) => {
              event.preventDefault();
              void form.handleSubmit(onSubmitForm)(event);
            }}
            className="flex flex-col gap-4"
          >
            <FormField
              control={form.control}
              name="codigo_dre"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-[#313131] font-bold pb-2">
                    <span className="required">DRE</span>
                  </FormLabel>
                  <FormControl>
                    {isLoadingDres ? (
                      <Carregando />
                    ) : (
                      <Combobox
                        placeholder="Selecione a DRE"
                        data-testid="select-dre-eol"
                        value={field.value}
                        options={dresOpcoes}
                        onChange={(value) => {
                          field.onChange(value);
                          onChangeDre();
                        }}
                      />
                    )}
                  </FormControl>
                  <FormMessage showBlankSpace={false} />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="codigo_ue"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-[#313131] font-bold pb-2">
                    <span className="required">Unidade educacional</span>
                  </FormLabel>
                  <FormControl>
                    {isLoadingUes ? (
                      <Carregando />
                    ) : (
                      <Combobox
                        placeholder={codigoDre ? "Digite o nome da unidade educacional" : "Selecione"}
                        data-testid="select-ue-eol"
                        disabled={!codigoDre}
                        value={field.value}
                        options={uesOpcoes}
                        onChange={field.onChange}
                      />
                    )}
                  </FormControl>
                  <FormMessage showBlankSpace={false} />
                </FormItem>
              )}
            />

            {onCadastrarSemEol ? (
              <p className="text-sm text-black">
                A unidade não está no EOL?{" "}
                <button
                  type="button"
                  className="font-bold text-[#B22B2A] underline"
                  data-testid="botao-cadastrar-sem-eol"
                  onClick={() => {
                    handleClose();
                    onCadastrarSemEol();
                  }}
                >
                  Cadastre manualmente
                </button>
              </p>
            ) : null}

            <div className="flex justify-end gap-2 mt-4">
              <Button
                size="lg"
                type="button"
                variant="default"
                data-testid="botao-cancelar-selecao-de-unidade"
                onClick={handleClose}
              >
                <span className="font-bold">Cancelar</span>
              </Button>
              <Button
                size="lg"
                type="submit"
                variant="destructive"
                data-testid="botao-continuar-selecao-de-unidade"
                disabled={isLoadingDres || isLoadingUes || isVerificando}
                loading={isVerificando}
              >
                <span className="font-bold">Continuar</span>
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </FormProvider>
  );
}
