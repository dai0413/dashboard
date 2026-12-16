import { FormFieldDefinition } from "../../../../types/form/field";
import { FormTypeMap } from "../../../../types/models";
import { DataViewContainer } from "../../../dataView";
import { RenderField } from "../Field/Field";
import { useState } from "react";
import { IconButton, IconTextButton } from "../../../buttons";
import { useForm } from "../../../../context/form-context";
import { ColumnType, TableHeader } from "../../../../types/table";
import { HandleFormData } from "../../../../types/form/handleFormData";
import { ViewMode } from "../../../../types/types";

type RenderFieldProps = {
  isTableOpen: boolean;
  toggleTableOpen: () => void;
};

const itemsPerPage = 10;

const BulkEditForm = <T extends keyof FormTypeMap>({
  isTableOpen,
  toggleTableOpen,
}: RenderFieldProps) => {
  const {
    many,
    actions,
    options,
    steps: { formSteps, currentStep },
    action: { openActionModal },
    filterConditionsObj,
  } = useForm<T>();

  type Focus = {
    field?: FormFieldDefinition<T>;
    rowIndex: number;
  };

  const [focus, setFocus] = useState<Focus | null>(null);
  const [page, setPage] = useState<number>(1);

  const formData: FormTypeMap[T] | undefined | null =
    focus && many?.state[focus.rowIndex];
  const formLabel = focus && many?.stateLabel[focus.rowIndex];

  const handleSetPage = (p: number) => setPage(p);

  const fieldCopy =
    formSteps[currentStep].many && formSteps[currentStep].fieldCopy
      ? formSteps[currentStep].fieldCopy
      : undefined;

  if (focus?.field?.fieldType === "table" && formData && formLabel) {
    if (isTableOpen && focus)
      return (
        <RenderField
          field={focus.field}
          formData={formData}
          formLabel={formLabel}
          handleFormData={(props) =>
            many?.handleFormData({ ...props, dataIndex: focus.rowIndex })
          }
          options={options}
          filterConditionsObj={filterConditionsObj}
        />
      );
  }

  if (isTableOpen && fieldCopy) {
    const formData = many?.state ? fieldCopy.getDisplayData(many?.state) : {};
    const formLabel = many?.stateLabel
      ? fieldCopy.getDisplayData(many?.stateLabel)
      : {};

    return (
      <RenderField
        field={{
          fieldType: "table",
          valueType: "option",
          key: fieldCopy.optionKey,
          label: "option-label",
          multi: true,
        }}
        formData={formData || {}}
        formLabel={formLabel || {}}
        onRowSelect={async (row) => {
          if (fieldCopy && many) {
            const { formData, formLabel } = await fieldCopy.onSelect(row);

            many.addFormDatas({
              formData,
              formLabel,
              duplicateCheck: fieldCopy.duplicateCheck,
              setPage: setPage,
            });
          }
        }}
        options={options}
        filterConditionsObj={filterConditionsObj}
      />
    );
  }

  const headers: TableHeader<Record<string, any>>[] = formSteps[currentStep]
    .fields
    ? formSteps[currentStep].fields?.filter(Boolean).map((field) => ({
        key: field.key as string,
        label: field.label,
        field: field.key as keyof Record<string, any>,
        width: field.width,
        type: "string",
        defaultDisplay: true,
        displayOnTable: true,
        getValueType: ColumnType.FIELD,
      }))
    : [];

  const requiredField =
    formSteps[currentStep].fields
      ?.filter(Boolean)
      .filter((f) => f.required)
      .map((f) => String(f.key)) ?? [];

  return (
    <>
      <DataViewContainer
        pageNation="client"
        totalCount={many?.state.length || 0}
        newItemsPerPage={itemsPerPage}
        newPageNum={page}
        fieldDefinitions={headers}
        renderFieldCell={(
          header: TableHeader<Record<string, any>>,
          formData: Record<string, any>,
          rowIndex: number,
        ) => {
          const field = formSteps[currentStep].fields?.find(
            (f) => f.key === header.key,
          );
          if (!field || !many?.handleFormData) return null;

          const targetObj = many?.stateLabel[rowIndex];
          const value =
            targetObj && field.key in targetObj
              ? targetObj[field.key as string]
              : "";

          const handleFormData: HandleFormData<T> = (props) =>
            many?.handleFormData({
              ...props,
              dataIndex: rowIndex,
            });

          if (field.fieldType === "table") {
            return (
              <IconButton
                key={String(field.key)}
                icon="edit"
                color="gray"
                text={value || "未選択"}
                onClick={() => {
                  toggleTableOpen();
                  setFocus({
                    field: field,
                    rowIndex: rowIndex,
                  });
                }}
                className="text-gray-500"
              />
            );
          } else
            return (
              <RenderField
                field={field}
                formData={formData}
                formLabel={formLabel || []}
                handleFormData={handleFormData}
                options={options}
                filterConditionsObj={filterConditionsObj}
              />
            );
        }}
        handlePageChange={async (p: number) => setPage(p)}
        edit={true}
        deleteOnClick={(index: number) => {
          many?.deleteFormDatas({ index, setPage });
        }}
        selectedKey={requiredField}
        viewModes={[ViewMode.TABLE, ViewMode.TILE]}
        viewData={{
          [ViewMode.TABLE]: many?.state.length === 0 ? [] : many?.state,
          [ViewMode.TILE]: many?.state.length === 0 ? [] : many?.state,
        }}
      />

      <div className="flex gap-x-2 pt-10">
        <IconTextButton
          icon="add"
          color="blue"
          onClick={() => {
            many?.addFormDatas({ setPage: handleSetPage });
          }}
        >
          データ追加
        </IconTextButton>

        {actions?.map((action, i) => {
          return (
            <IconTextButton
              icon="edit"
              color="gray"
              onClick={() => openActionModal(i)}
            >
              {action.label}
            </IconTextButton>
          );
        })}

        {fieldCopy && (
          <IconTextButton
            icon="edit"
            color="gray"
            onClick={() => {
              toggleTableOpen();
              setFocus(null);
            }}
          >
            {fieldCopy?.label}
          </IconTextButton>
        )}
      </div>
    </>
  );
};

export default BulkEditForm;
