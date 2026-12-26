import type { LocationQuery } from "vue-router";

export type SortProp = "Rating" | "ID";
export type SortOrder = "ascending" | "descending";

export interface TableState {
  keyword: string;
  contestIndex: number | null;
  left: number | null;
  right: number | null;
  sortProp: SortProp;
  sortOrder: SortOrder;
  page: number;
  pageSize: number;
}

export const pageSizes = [10, 15, 20, 30, 40, 50, 100];

const maxFilterValue = 9999;

function readText(query: LocationQuery, key: string): string {
  const value = query[key];
  return (Array.isArray(value) ? value[0] : value) ?? "";
}

function readFilterNumber(query: LocationQuery, key: string): number | null {
  const text = readText(query, key);
  if (!/^\d+(\.\d+)?$/.test(text)) {
    return null;
  }
  const value = Number(text);
  return value <= maxFilterValue ? value : null;
}

function readPage(query: LocationQuery): number {
  const text = readText(query, "page");
  return /^[1-9]\d*$/.test(text) ? Number(text) : 1;
}

function readPageSize(query: LocationQuery, defaultPageSize: number): number {
  const pageSize = Number(readText(query, "size"));
  return pageSizes.includes(pageSize) ? pageSize : defaultPageSize;
}

export function parseTableState(
  query: LocationQuery,
  defaultPageSize: number
): TableState {
  const left = readFilterNumber(query, "min");
  const right = readFilterNumber(query, "max");
  const isReversedRange = left != null && right != null && right < left;
  return {
    keyword: readText(query, "keyword").trim(),
    contestIndex: readFilterNumber(query, "contest"),
    left: isReversedRange ? null : left,
    right: isReversedRange ? null : right,
    sortProp: readText(query, "sort") === "rating" ? "Rating" : "ID",
    sortOrder: readText(query, "order") === "asc" ? "ascending" : "descending",
    page: readPage(query),
    pageSize: readPageSize(query, defaultPageSize),
  };
}

export function toQuery(
  state: TableState,
  defaultPageSize: number
): Record<string, string> {
  const query: Record<string, string> = {};
  if (state.keyword) {
    query.keyword = state.keyword;
  }
  if (state.contestIndex != null) {
    query.contest = String(state.contestIndex);
  }
  if (state.left != null) {
    query.min = String(state.left);
  }
  if (state.right != null) {
    query.max = String(state.right);
  }
  if (state.sortProp === "Rating") {
    query.sort = "rating";
  }
  if (state.sortOrder === "ascending") {
    query.order = "asc";
  }
  if (state.page > 1) {
    query.page = String(state.page);
  }
  if (state.page > 1 || state.pageSize !== defaultPageSize) {
    query.size = String(state.pageSize);
  }
  return query;
}
