<script setup>
import { nextTick, reactive, ref, shallowRef } from "vue";
import revisions from "../../revisions.json";
import OldTree from "../../old/components/see-tree/see-tree.vue";
import NewTree from "../../new/components/see-tree/see-tree.vue";
import OldTable from "../../old/components/see-table/see-table.vue";
import NewTable from "../../new/components/see-table/see-table.vue";
import OldForm from "../../old/components/see-form/see-form.vue";
import NewForm from "../../new/components/see-form/see-form.vue";
import OldItem from "../../old/components/see-form-item/see-form-item.vue";
import NewItem from "../../new/components/see-form-item/see-form-item.vue";
import OldIndexList from "../../old/components/see-index-list/see-index-list.vue";
import NewIndexList from "../../new/components/see-index-list/see-index-list.vue";
import OldSelect from "../../old/components/see-select/see-select.vue";
import NewSelect from "../../new/components/see-select/see-select.vue";
import OldFilter from "../../old/components/see-filter/see-filter.vue";
import NewFilter from "../../new/components/see-filter/see-filter.vue";
import OldCascader from "../../old/components/see-cascader/see-cascader.vue";
import NewCascader from "../../new/components/see-cascader/see-cascader.vue";

const variants = [
  {
    name: "Baseline",
    tree: OldTree,
    table: OldTable,
    form: OldForm,
    item: OldItem,
    list: OldIndexList,
    select: OldSelect,
    filter: OldFilter,
    cascader: OldCascader,
  },
  {
    name: "Candidate",
    tree: NewTree,
    table: NewTable,
    form: NewForm,
    item: NewItem,
    list: NewIndexList,
    select: NewSelect,
    filter: NewFilter,
    cascader: NewCascader,
  },
];
const columns = [{ key: "label", title: "Employee" }];
const sizes = {
  cascader: [10, 100, 400],
  filter: [20, 200, 1000],
  form: [100, 1000, 5000],
  select: [100, 1000, 10000, 50000],
};
const warmups = 4;
const iterations = warmups + 11;
const status = ref("Ready");
const results = ref([]);
const active = shallowRef([]);
const task = ref("");
const samples = ref("");
const busy = ref(false);
let runs = 0;
const pause = (ms = 25) => new Promise((resolve) => setTimeout(resolve, ms));
function check(ok, label) {
  if (!ok) throw Error(label);
}

function fixture(components, kind, size) {
  if (kind === "cascader") {
    const data = reactive(
      Array.from({ length: size }, (_, value) => ({
        value,
        text: "Region " + value,
        children: Array.from({ length: 100 }, (_, city) => ({ value: city, text: "City " + city })),
      })),
    );
    return { ...components, size, data, keys: ref([size - 1, 5]), events: [] };
  }
  if (kind === "filter") {
    const options = Array.from({ length: size }, (_, value) => ({ value, label: "Brand " + value }));
    const data = reactive([{ name: "brand", title: "Brand", type: "multiple", options }]);
    const model = reactive({ brand: options.filter((o) => o.value % 5).map((o) => o.value) });
    return { ...components, size, data, model, events: [] };
  }
  if (kind === "select") {
    // A remote search returns two groups. The model also retains off-page selections.
    const options = Array.from({ length: 40 }, (_, value) => ({ value, label: "City " + value }));
    const data = reactive([
      { value: "a", label: "North", children: options.slice(0, 20) },
      { value: "b", label: "South", children: options.slice(20) },
    ]);
    return { ...components, size, data, keys: ref(Array.from({ length: size }, (_, i) => 2 * i)), events: [] };
  }
  const rows = Array.from({ length: size }, (_, id) =>
    kind === "list"
      ? { id, name: "Contact " + id, index: String.fromCharCode(65 + (id % 26)) }
      : { id: kind === "table-index" ? size + id : id, label: "User " + id, quantity: id % 10, price: 12, store: id % 4 },
  );
  const data = reactive(
    kind === "tree"
      ? Array.from({ length: size / 100 }, (_, i) => ({
          id: "g" + i,
          label: "Team " + i,
          children: rows.slice(i * 100, (i + 1) * 100),
        }))
      : rows,
  );
  const state = {
    ...components,
    data,
    size,
    model: reactive({ customer: "A", rows }),
    keys: ref([size - 1]),
    checks: 0,
    events: [],
    rules: {
      customer: {
        validator(value) {
          state.checks++;
          return value === "B" ? "Invalid customer" : true;
        },
      },
    },
  };
  return state;
}

// The H5 popup teleports each panel to <body>. Identify it by its own accessible name.
async function toggleFilter(state, i) {
  const panel = document.querySelector('.see-filter[aria-label="' + state.name + '"]');
  const options = panel.querySelectorAll(".see-filter__option");
  const target = options[5];
  void target.offsetHeight;
  const start = performance.now();
  target.click();
  await nextTick();
  const dom = performance.now();
  void panel.offsetHeight;
  const end = performance.now();

  const selected = i % 2 === 0;
  check(options.length === state.size && !state.events.length, "Filter draft");
  options.forEach((opt, j) => {
    const active = j % 5 !== 0 || (j === 5 && selected);
    check(opt.classList.contains("see-filter__option--active") === active, "Filter class");
    check(opt.getAttribute("aria-pressed") === String(active), "Filter pressed state");
  });
  if (i === iterations - 1) {
    panel.querySelector(".see-filter__btn--confirm").click();
    await nextTick();
    const keys = state.model.brand;
    const [updated, confirmed] = state.events;
    check(updated?.event === "update" && confirmed?.event === "confirm" && state.events.length === 2, "Filter events");
    check(updated.value === confirmed.value && keys.length === state.size * 0.8, "Filter draft isolation");
    check(updated.value.brand.length === keys.length + 1 && updated.value.brand.at(-1) === 5, "Filter selection");
    check(keys.every((value, j) => updated.value.brand[j] === value), "Filter order");
  }
  return { dom: +(dom - start).toFixed(3), layout: +(end - start).toFixed(3) };
}

async function action(state, kind, i) {
  if (kind === "filter") return toggleFilter(state, i);
  const block = document.getElementById(state.name);
  const form = kind === "form";
  const tree = kind === "tree";
  const list = kind === "list";
  const select = kind === "select";
  const field = form && block.querySelector(".see-form-item");
  const cascader = kind === "cascader";
  const target = cascader
    ? block.querySelector(".see-cascader__trigger-text")
    : list
      ? block.querySelector(".see-index-list__item")
      : form
        ? block.querySelector("input")
        : tree
          ? block.querySelectorAll(".see-tree__checkbox")[6]
          : block.querySelectorAll(select ? ".see-select__option" : ".see-table__body .see-table__checkbox")[5];
  check(target, "Missing " + kind + " control");
  const selected = i % 2 === 0;
  const value = selected ? "B" : "A";
  const region = selected ? 0 : state.size - 1;
  const path = cascader && [region, 5];
  const event = form && new Event("input", { bubbles: true });
  state.events.length = 0;
  void target.offsetHeight;
  const start = performance.now();
  if (cascader) state.keys.value = path;
  else if (list) state.data[0].name = "Renamed " + i;
  else if (form) {
    target.value = value;
    target.dispatchEvent(event);
  } else target.click();
  await nextTick();
  for (let j = 0; j < 10 && field && field.classList.contains("is-validating"); j++) await nextTick();
  const dom = performance.now();
  void block.offsetHeight;
  const end = performance.now();
  if (cascader) {
    check(target.textContent.trim() === "Region " + region + " / City 5", "Cascader path");
    check(state.events.length === 0 && !block.querySelector(".see-cascader__panel"), "Silent path update");
  } else if (list) {
    const first = block.querySelector(".see-index-list__item");
    check(
      first.textContent === "Renamed " + i && first.getAttribute("aria-label") === first.textContent,
      "Contact name or accessibility label",
    );
    check(block.querySelector(".see-index-list__header--virtual-float").textContent === "A", "Sticky heading");
  } else if (select) {
    const total = state.size + Number(selected);
    const correct = (keys) => keys.length === total && keys.every((key, j) => key === (j === state.size ? 5 : j * 2));
    check(state.events.length === 1 && correct(state.events[0]) && correct(state.keys.value), "Retained select values");
    check(block.querySelectorAll(".see-select__group").length === 2, "Select groups");
    check(block.querySelectorAll(".see-select__option.is-selected").length === 20 + Number(selected), "Select checks");
    check(target.classList.contains("is-selected") === selected, "Select target");
    check(block.querySelector(".see-select__tag--overflow").textContent.trim() === "+" + (total - 2), "Collapsed tags");
  } else if (form) {
    check(
      state.model.customer === value && target.value === value,
      state.name + " input " + i + " model " + state.model.customer,
    );
    check(state.checks === i + 1, state.name + " input " + i + " validation count " + state.checks);
    check(field.getAttribute("aria-invalid") === String(selected), "Validation state");
    check(
      field.querySelector("[role=alert]")?.textContent === (selected ? "Invalid customer" : undefined),
      "Validation message",
    );
  } else {
    const expected = selected ? [state.size - 1, 5] : [state.size - 1];
    const match = (keys) => keys.length === expected.length && expected.every((key, j) => keys[j] === key);
    check(state.events.length === 1, state.name + " " + kind + " event count " + state.events.length);
    check(
      match(state.keys.value) && match(state.events[0][0]),
      state.name + " " + kind + " controlled keys " + state.keys.value,
    );
    const payload = state.events[0][1];
    if (tree) check(payload === state.data[0].children[5], "Tree node identity");
    else {
      check(
        payload.length === expected.length && payload[payload.length - 1] === state.data[state.size - 1],
        "Table row order",
      );
      check(!selected || payload[0] === state.data[5], "Table row identity");
      check(block.querySelector(".see-table__header .see-table__checkbox--indeterminate"), "Table header");
    }
    check(target.classList.contains(tree ? "see-tree__checkbox--checked" : "see-table__checkbox--checked") === selected, "Checkbox state");
  }
  return { dom: +(dom - start).toFixed(3), layout: +(end - start).toFixed(3) };
}

async function run() {
  if (busy.value) return;
  busy.value = true;
  samples.value = "";
  results.value = [];
  // Reverse mount and sample order on the next run to expose order effects.
  const reversed = runs++ % 2 === 1;
  const raw = [];
  try {
    for (const kind of ["tree", "table", "list", "form", "select", "table-index", "filter", "cascader"]) {
      task.value = kind;
      for (const size of sizes[kind] ?? [100, 10000, 50000, 100000]) {
        const label = kind + " · " + (kind === "tree" ? size + size / 100 : kind === "cascader" ? size * 101 : size);
        status.value = "Measuring " + label;
        const pair = variants.map((v) => fixture(v, kind, size));
        active.value = reversed ? [...pair].reverse() : pair;
        await nextTick();
        if (kind === "tree") for (const state of pair) state.instance.expandAll();
        if (kind === "select") for (const state of pair) state.instance.open();
        await nextTick();
        await pause(kind === "select" || kind === "filter" ? 250 : 25);
        const timings = [[], []];
        for (let i = 0; i < iterations; i++) {
          for (const j of (i % 2 === 1) !== reversed ? [1, 0] : [0, 1]) timings[j].push(await action(pair[j], kind, i));
          // uni-input throttles native input events for 100 ms. Leave this gap outside the timed region.
          await pause(kind === "form" ? 125 : 25);
        }
        raw.push({ label, reversed, timings });
        const [a, b] = timings.map(
          (list) =>
            list
              .slice(warmups)
              .map((t) => t.layout)
              .sort((x, y) => x - y)[5],
        );
        const ratio = b > 0 ? (a / b).toFixed(1) + "×" : "below clock resolution";
        results.value.push(label + " · " + a + " → " + b + " ms · " + ratio);
        active.value = [];
        await nextTick();
      }
    }
    samples.value = JSON.stringify({ ...revisions, browser: navigator.userAgent, warmups, samples: raw });
    status.value = "PASS · " + raw.length * iterations * 2 + " interactions checked";
  } catch (e) {
    status.value = "FAIL · " + e.message;
  } finally {
    active.value = [];
    busy.value = false;
  }
}

function download() {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([samples.value], { type: "application/json" }));
  link.download = "seeuui-scale-" + Date.now() + ".json";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}
</script>

<template>
  <view class="panel">
    <view class="title">SeeYouUI · Controlled interactions</view>
    <view>Baseline {{ revisions.baseline.slice(0, 8) }} · Candidate {{ revisions.candidate.slice(0, 8) }}</view>
    <view
      >Toggle a row or option, change a path, rename a contact or edit a field. Times include the Vue update and synchronous layout.
      Four warm-ups, then eleven paired samples. Times are medians.</view
    >
    <button :disabled="busy" @click="run">Run comparison</button>
    <view class="status">{{ status }}</view>
    <view v-for="line in results" :key="line">{{ line }}</view>
    <view class="pair">
      <view v-for="s in active" :id="s.name" :key="s.name">
        <view>{{ s.name }}</view>
        <component
          v-if="task === 'tree'"
          :is="s.tree"
          :ref="(vm) => (s.instance = vm)"
          :data="s.data"
          v-model="s.keys.value"
          is-virtual
          is-checkable
          :virtual-height="400"
          :node-height="44"
          @on-check-change="(keys, node) => s.events.push([keys, node])"
        />
        <component
          v-else-if="task === 'table' || task === 'table-index'"
          :is="s.table"
          :data="s.data"
          :columns="columns"
          :row-key="task === 'table' ? 'id' : undefined"
          virtual
          selectable
          :height="400"
          :row-height="40"
          :selectedKeys="s.keys.value"
          @on-selection-change="
            (keys, rows) => {
              s.events.push([keys, rows]);
              s.keys.value = keys;
            }
          "
        />
        <component v-else-if="task === 'list'" :is="s.list" :data="s.data" is-virtual :height="400" />
        <component
          v-else-if="task === 'select'"
          :is="s.select"
          :ref="(vm) => (s.instance = vm)"
          :options="s.data"
          v-model="s.keys.value"
          is-multiple
          is-remote
          :max-tag-count="2"
          @on-change="(keys) => s.events.push(keys)"
        />
        <component
          v-else-if="task === 'cascader'"
          :is="s.cascader"
          :options="s.data"
          :model-value="s.keys.value"
          @update:model-value="(value) => s.events.push(value)"
          @on-change="(value) => s.events.push(value)"
        />
        <component
          v-else-if="task === 'filter'"
          :is="s.filter"
          :show="true"
          :duration="0"
          :aria-label="s.name"
          :groups="s.data"
          :model-value="s.model"
          @update:model-value="(value) => s.events.push({ event: 'update', value })"
          @on-confirm="(value) => s.events.push({ event: 'confirm', value })"
        />
        <component v-else :is="s.form" :model="s.model" :rules="s.rules">
          <component :is="s.item" field="customer" label="Customer">
            <input v-model="s.model.customer" />
          </component>
        </component>
      </view>
    </view>
    <button v-if="samples" @click="download">Download samples</button>
    <view v-if="samples" class="data">{{ samples }}</view>
  </view>
</template>

<style>
.panel {
  max-width: 1050px;
  margin: 24px auto;
  padding: 24px;
  font: 16px/1.6 system-ui;
}
.title {
  font-size: 25px;
  font-weight: 700;
}
.status {
  color: #055e53;
  font-weight: bold;
}
.panel button {
  background: #163752;
  color: white;
  margin: 16px 0;
  font-size: 16px;
  width: 200px;
}
.pair {
  display: grid;
  gap: 20px;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  margin: 16px auto;
}
.data {
  font: 12px/1.6 monospace;
  overflow-wrap: anywhere;
}
</style>
