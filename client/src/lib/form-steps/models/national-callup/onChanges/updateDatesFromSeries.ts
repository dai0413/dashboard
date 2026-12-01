import { NationalCallupForm } from "../../../../../types/models/national-callup";
import { readItemBase } from "../../../../api";
import { API_PATHS } from "@dai0413/myorg-shared";
import {
  NationalMatchSeries,
  NationalMatchSeriesGet,
} from "../../../../../types/models/national-match-series";
import { convert } from "../../../../convert/DBtoGetted";
import { ModelType } from "../../../../../types/models";
import { OnChange } from "../../../../../types/form/onChange";

export const updateDatesFromSeries: OnChange<
  NationalCallupForm,
  false
> = async ({ formData, formLabel, metaData, api }) => {
  if (!formData.series || !api) return { formData, formLabel, metaData };

  if (formData.joined_at && formData.left_at)
    return { formData, formLabel, metaData };

  const updateVal =
    !formData.joined_at && !formData.left_at
      ? "all"
      : !formData.joined_at
        ? "joined_at"
        : "left_at";

  const item = await readItemBase<NationalMatchSeries>({
    apiInstance: api,
    backendRoute: API_PATHS.NATIONAL_MATCH_SERIES.DETAIL(formData.series),
  });

  if (!item) return { formData, formLabel, metaData };

  const data: NationalMatchSeriesGet = convert(
    ModelType.NATIONAL_MATCH_SERIES,
    item,
  );

  if (!data) return { formData, formLabel, metaData };

  const { joined_at, left_at } = data;

  const returnValue =
    updateVal === "all"
      ? {
          joined_at: joined_at?.toISOString(),
          left_at: left_at?.toISOString(),
        }
      : updateVal === "joined_at"
        ? {
            joined_at: joined_at?.toISOString(),
          }
        : {
            left_at: left_at?.toISOString(),
          };

  const returnFormLabel =
    updateVal === "all"
      ? {
          joined_at,
          left_at,
        }
      : updateVal === "joined_at"
        ? {
            joined_at,
          }
        : {
            left_at,
          };

  return { formData: returnValue, formLabel: returnFormLabel, metaData };
};
