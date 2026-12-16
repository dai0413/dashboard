import { useState } from "react";
import { useAlert } from "../../../../context/alert-context";
import { useForm } from "../../../../context/form-context";
import { useModal } from "../../../../context/modal-context";
import { FormTypeMap } from "../../../../types/models";
import { FormController } from "../types";

export const useFormController = <
  T extends keyof FormTypeMap,
>(): FormController<T> => {
  const {
    form: { isOpen, close },
  } = useModal();

  const {
    modelType,
    inputMode,
    isEditing,
    formMode,
    isProcessing,
    formOperator: { resetForm },
    steps: { formSteps, currentStep, prevStep, nextData, processStep },
  } = useForm<T>();

  const {
    modal: { alert, resetAlert },
  } = useAlert();

  const [isTableOpen, setIsTableOpen] = useState(false);

  const toggleTableOpen = () => setIsTableOpen((prev) => !prev);

  const value: FormController<T> = {
    modelType,

    isOpen,
    close: () => {
      resetForm();
      close();
    },

    inputMode,
    isEditing,
    formMode,

    formSteps,
    currentStep,
    prevStep,
    nextData,
    processStep,
    isProcessing,

    alert,
    resetAlert,

    isTableOpen,
    toggleTableOpen,
    setIsTableOpen,
  };

  return value;
};
