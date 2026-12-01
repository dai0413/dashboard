import { ModelDataMap, ModelType } from "../../../types/models";
import { ReadOptionsParam } from "../types/base";
import { normalizeFiltersForApi } from "../../filter/normalizeFiltersForApi";
import { readItemsBase } from "../../../lib/api";
import { optionRouteMap } from "../../../lib/options";
import { isModelType } from "../../../types/field";
import { ModelDataOption, ModelOptionKey } from "../types/model";
import { OptionObj } from "../../../types/form/option";
import { convertToOption } from "./convertToOption";
import { positionGroup } from "@dai0413/myorg-shared";

const position_group = positionGroup().map((v) => v.key);

export const readOptions = async <K extends ModelOptionKey>({
  key,
  api,
  filterConditions,
  sortConditions,
  page,
}: ReadOptionsParam<K>): Promise<OptionObj<ModelDataOption[K]>> => {
  const crudRoutes = optionRouteMap[key];
  const { ROOT: route } = crudRoutes;

  if (!route) {
    console.error("ROOT が未定義です:", key);
    return { data: [] };
  }

  const params: Record<string, any> = { getAll: true };

  if (filterConditions?.length) {
    params.filters = JSON.stringify(normalizeFiltersForApi(filterConditions));
  }

  if (sortConditions?.length) {
    params.sorts = JSON.stringify(sortConditions);
  }

  if (!isModelType(key)) return { data: [] };

  const response = await readItemsBase<ModelDataMap[K][]>({
    apiInstance: api,
    backendRoute: route,
    params,
  });

  if (!response) return { data: [] };

  let uniqued = response.data;

  if (key === "national-callup") {
    const datas = response.data as ModelDataMap[ModelType.NATIONAL_CALLUP][];

    const uniqueMap = new Map<string, (typeof datas)[number]>();

    datas.forEach((d) => {
      const current = uniqueMap.get(d.player._id);

      if (!current) {
        uniqueMap.set(d.player._id, d);
        return;
      }

      const currentJoinedAt = current.joined_at
        ? new Date(current.joined_at).getTime()
        : -Infinity;

      const newJoinedAt = d.joined_at
        ? new Date(d.joined_at).getTime()
        : -Infinity;

      if (newJoinedAt > currentJoinedAt) {
        uniqueMap.set(d.player._id, d);
      }
    });

    const nationalCallups = [...uniqueMap.values()].sort((a, b) => {
      // 1. position_group
      const positionDiff =
        position_group.findIndex((v) => v === a.position_group) -
        position_group.findIndex((v) => v === b.position_group);

      if (positionDiff !== 0) return positionDiff;

      // 2. player.dob（昇順、未設定は後ろ）
      const aDob = a.player.dob ? new Date(a.player.dob).getTime() : Infinity;
      const bDob = b.player.dob ? new Date(b.player.dob).getTime() : Infinity;

      if (aDob !== bDob) return aDob - bDob;

      // 3. player.name
      return a.player.name.localeCompare(b.player.name, "ja");
    });

    uniqued = nationalCallups as typeof uniqued;
  } else if (key === "team") {
    const teamFilter = filterConditions?.find(
      (condition) => condition.key === "_id",
    );

    const teamIds = teamFilter?.value;

    if (Array.isArray(teamIds) && teamIds.length) {
      const orderMap = new Map(teamIds.map((id, index) => [id, index]));

      uniqued = [...uniqued].sort((a, b) => {
        return (
          (orderMap.get(a._id) ?? Infinity) - (orderMap.get(b._id) ?? Infinity)
        );
      });
    }
  }

  const options = convertToOption(key, uniqued);

  return {
    data: options.data,
    fields: options.fields,
    page: page ?? response.page ?? 1,
    totalCount: uniqued.length ?? 1,
  };
};
