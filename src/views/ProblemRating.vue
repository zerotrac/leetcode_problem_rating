<template>
  <div>
    <div class="head">
      <div class="language">
        <el-dropdown style="margin-right: 5%" @command="switchLocale">
          <span class="el-dropdown-link">
            {{ $t("lang") }}
            <el-icon class="el-icon--right">
              <arrow-down />
            </el-icon>
          </span>
          <template #dropdown>
            <el-dropdown-menu>
              <el-dropdown-item :command="'en'">English</el-dropdown-item>
              <el-dropdown-item :command="'zh'">简体中文</el-dropdown-item>
            </el-dropdown-menu>
          </template>
        </el-dropdown>
      </div>
      <div class="filter">
        <el-form :inline="true">
          <el-form-item :label="$t('keyword')">
            <el-input
              :placeholder="$t('placeholder')"
              v-model="keyword"
              @keyup.enter="query"
            />
          </el-form-item>
          <el-form-item :label="$t('contestNumber')">
            <el-input-number
              v-model="contestIndex"
              :min="0"
              :max="9999"
              :controls="false"
              style="width: 80px"
              @keyup.enter="query"
            />
          </el-form-item>
          <el-form-item :label="$t('ratingInterval')">
            <el-input-number
              v-model="left"
              :min="0"
              :max="9999"
              :controls="false"
              style="width: 80px"
              @keyup.enter="query"
            />
          </el-form-item>
          <el-form-item> - </el-form-item>
          <el-form-item>
            <el-input-number
              v-model="right"
              :min="0"
              :max="9999"
              :controls="false"
              style="width: 80px"
              @keyup.enter="query"
            />
          </el-form-item>
          <el-form-item>
            <el-button type="danger" @click="reset"
              >{{ $t("reset") }}
            </el-button>
          </el-form-item>
        </el-form>
      </div>
    </div>
    <div class="content">
      <el-table
        ref="table"
        :data="problemSetShow"
        border
        stripe
        style="width: 90%"
        :table-layout="'auto'"
        @sort-change="sortChange"
        :default-sort="{ prop: sortInfo.prop, order: sortInfo.order }"
      >
        <el-table-column prop="ID" label="ID" width="180" sortable="custom" />
        <el-table-column :label="$t('problemName')">
          <template #default="scope">
            <el-link
              :href="scope.row.ProblemHrefZH"
              target="_blank"
              v-if="locale === 'zh'"
              >{{ scope.row.TitleZH }}
            </el-link>
            <el-link :href="scope.row.ProblemHrefEN" target="_blank" v-else
              >{{ scope.row.Title }}
            </el-link>
          </template>
        </el-table-column>
        <el-table-column :label="$t('contestName')">
          <template #default="scope">
            <el-link
              :href="scope.row.ContestHrefZH"
              target="_blank"
              v-if="locale === 'zh'"
              >{{ scope.row.ContestID_zh }}
            </el-link>
            <el-link :href="scope.row.ContestHrefEN" target="_blank" v-else
              >{{ scope.row.ContestID_en }}
            </el-link>
          </template>
        </el-table-column>
        <el-table-column prop="ProblemIndex" label="#" />
        <el-table-column :label="$t('rating')" prop="Rating" sortable="custom">
          <template #default="scope">
            {{ formatNumber(scope.row.Rating) }}
          </template>
        </el-table-column>
      </el-table>
    </div>
    <div class="footer">
      <el-pagination
        :page-sizes="pageSizes"
        v-model:page-size="pageSize"
        layout="total, sizes, prev, pager, next, jumper"
        :total="filterProblemSet.length"
        v-model:current-page="currentPage"
        @current-change="pageChange"
        @size-change="sizeChange"
      />
    </div>
  </div>
</template>

<script lang="ts" setup>
import { reactive, onMounted, ref, watch } from "vue";
import axios, { AxiosResponse } from "axios";
import { ElMessage, ElTable } from "element-plus";
import { useI18n } from "vue-i18n";
import { useRoute, useRouter } from "vue-router";
import {
  pageSizes,
  parseTableState,
  SortOrder,
  SortProp,
  TableState,
  toQuery,
} from "./tableState";

const url = "./data.json";

interface Problem {
  ContestID_en: string;
  ContestID_zh: string;
  ContestSlug: string;
  ID: number;
  ProblemIndex: string;
  Rating: number;
  Title: string;
  TitleSlug: string;
  TitleZH: string;
  ProblemHrefZH: string | null;
  ProblemHrefEN: string | null;
  ContestHrefEN: string | null;
  ContestHrefZH: string | null;
}
interface SortInfo {
  prop: SortProp;
  order: SortOrder;
}

let i18n = useI18n();
let locale = i18n.locale;
const route = useRoute();
const router = useRouter();
const pageSizeCache = localStorage.getItem("pageSize");
let savedPageSize = pageSizeCache ? parseInt(pageSizeCache) : 15;
let appliedState = parseTableState(route.query, savedPageSize);
const table = ref<InstanceType<typeof ElTable>>();
let left = ref(appliedState.left);
let right = ref(appliedState.right);
let sortInfo = reactive({
  prop: appliedState.sortProp,
  order: appliedState.sortOrder,
} as SortInfo);
let pageSize = ref(appliedState.pageSize);
let contestIndex = ref(appliedState.contestIndex);
const problemSetAll: Array<Problem> = reactive([]);
const problemSetShow: Array<Problem> = reactive([]);
const filterProblemSet: Array<Problem> = reactive([]);
let keyword = ref(appliedState.keyword);
let currentPage = ref(appliedState.page);
let isLoaded = false;
onMounted(() => {
  axios.get(url).then((res: AxiosResponse<Array<Problem>>) => {
    const problems = res.data;
    problems.forEach((item) => {
      item.ProblemHrefZH = "https://leetcode.cn/problems/" + item.TitleSlug;
      item.ProblemHrefEN = "https://leetcode.com/problems/" + item.TitleSlug;
      item.ContestHrefZH = "https://leetcode.cn/contest/" + item.ContestSlug;
      item.ContestHrefEN = "https://leetcode.com/contest/" + item.ContestSlug;
      problemSetAll.push(item);
      filterProblemSet.push(item);
    });
    isLoaded = true;
    restoreFromUrl();
  });
});

watch(
  () => route.query,
  () => {
    if (isLoaded && !isShowing(parseTableState(route.query, savedPageSize))) {
      restoreFromUrl();
    }
  }
);

function isShowing(state: TableState) {
  return (
    JSON.stringify(toQuery(state, savedPageSize)) ===
    JSON.stringify(toQuery(appliedState, savedPageSize))
  );
}

function restoreFromUrl() {
  const state = parseTableState(route.query, savedPageSize);
  keyword.value = state.keyword;
  contestIndex.value = state.contestIndex;
  left.value = state.left;
  right.value = state.right;
  sortInfo.prop = state.sortProp;
  sortInfo.order = state.sortOrder;
  pageSize.value = state.pageSize;
  filterProblems();
  const lastPage = Math.max(
    1,
    Math.ceil(filterProblemSet.length / state.pageSize)
  );
  currentPage.value = Math.min(state.page, lastPage);
  appliedState = { ...state, page: currentPage.value };
  table.value?.sort(sortInfo.prop, sortInfo.order);
  currentChange();
  router.replace({ query: toQuery(appliedState, savedPageSize) });
}

function saveToUrl(changes: Partial<TableState>) {
  appliedState = { ...appliedState, ...changes };
  router.push({ query: toQuery(appliedState, savedPageSize) });
}

function sortChange(s: SortInfo) {
  if (s.prop === sortInfo.prop && s.order === sortInfo.order) {
    return;
  }
  if (s.prop == null) {
    sortInfo.order = "descending";
    sortInfo.prop = "ID";
  } else {
    sortInfo.order = s.order;
    sortInfo.prop = s.prop;
  }
  query();
}

function switchLocale(locale: string) {
  i18n.locale.value = locale;
  localStorage.setItem("locale", locale);
}

function formatNumber(rating: number) {
  return Math.round(rating);
}

function currentChange() {
  problemSetShow.length = 0;
  let no = currentPage.value;
  let size = pageSize.value;
  let total = filterProblemSet.length;
  for (let i = (no - 1) * size; i < Math.min(total, no * size); i++) {
    problemSetShow.push(filterProblemSet[i]);
  }
}

function pageChange() {
  currentChange();
  saveToUrl({ page: currentPage.value });
}

function sizeChange() {
  currentPage.value = 1;
  savedPageSize = pageSize.value;
  localStorage.setItem("pageSize", String(pageSize.value));
  currentChange();
  saveToUrl({ page: 1, pageSize: pageSize.value });
}

function query() {
  if (left.value != null && right.value != null && right.value < left.value) {
    ElMessage.error({
      message: i18n.t("invalidRatingInterval"),
      duration: 1000,
    });
    return;
  }
  filterProblems();
  currentPage.value = 1;
  currentChange();
  saveToUrl({
    keyword: keyword.value.trim(),
    contestIndex: contestIndex.value,
    left: left.value,
    right: right.value,
    sortProp: sortInfo.prop,
    sortOrder: sortInfo.order,
    page: 1,
    pageSize: pageSize.value,
  });
}

function filterProblems() {
  filterProblemSet.length = 0;
  problemSetAll.forEach((item) => {
    if (keyword.value.trim().length > 0) {
      let k = keyword.value.trim().toLowerCase();
      if (
        !item.TitleZH.toLowerCase().includes(k) &&
        !item.Title.toLowerCase().includes(k) &&
        !item.TitleSlug.toLowerCase().includes(k) &&
        !String(item.ID).includes(k)
      ) {
        return;
      }
    }
    if (contestIndex.value != null) {
      let index = parseInt(item.ContestSlug.replace(/\D/gi, ""));
      if (index != contestIndex.value) {
        return;
      }
    }
    if (left.value != null && Math.round(item.Rating) < left.value) {
      return;
    }
    if (right.value != null && Math.round(item.Rating) > right.value) {
      return;
    }
    filterProblemSet.push(item);
  });
  filterProblemSet.sort((a: Problem, b: Problem) => {
    if (sortInfo.order === "descending") {
      return b[sortInfo.prop] - a[sortInfo.prop];
    } else {
      return a[sortInfo.prop] - b[sortInfo.prop];
    }
  });
}

function reset() {
  keyword.value = "";
  contestIndex.value = null;
  left.value = null;
  right.value = null;
  sortInfo.order = "descending";
  sortInfo.prop = "ID";
  pageSize.value = savedPageSize;
  table.value?.sort(sortInfo.prop, sortInfo.order);
  query();
}
</script>

<style scoped>
.filter {
  margin-left: 5%;
  width: 90%;
  margin-top: 20px;
  display: flex;
}

.content {
  margin-top: 20px;
  display: flex;
  justify-content: center;
}

.footer {
  display: flex;
  justify-content: center;
  padding-top: 20px;
}

.head {
  display: flex;
  flex-direction: column;
}

.language {
  width: 100%;
  display: flex;
  justify-content: right;
}
</style>
