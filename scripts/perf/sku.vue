<script setup>
import { nextTick, ref, shallowRef } from "vue";
import OldSku from "../../old/components/see-sku/see-sku.vue";
import NewSku from "../../new/components/see-sku/see-sku.vue";

const active = shallowRef(null);
const product = ref({});
const num = ref(1);
const selected = ref([]);
const status = ref("Ready");
const busy = ref(false);
const output = ref([]);
const results = ref("");
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
function median(values) {
  const sorted = [...values].sort((x, y) => x - y);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}
let detail;

function inventory(colors, sizes, lengths) {
  const group = (key, n) => ({
    key,
    name: key,
    values: Array.from({ length: n }, (_, id) => ({
      id,
      name: key + " " + id,
    })),
  });
  const skuTree = [
    group("Color", colors),
    group("Size", sizes),
    group("Length", lengths),
  ];
  const skuList = [];
  for (let Color = 0; Color < colors; Color++) {
    for (let Size = 0; Size < sizes; Size++) {
      for (let Length = 0; Length < lengths; Length++) {
        skuList.push({
          id: skuList.length,
          stock: (Color + Size + Length) % 11 === 9 ? 0 : 20,
          price: 89 + Size,
          specs: { Color, Size, Length },
        });
      }
    }
  }
  return { skuTree, skuList };
}

async function click(el, samples) {
  const start = performance.now();
  el.click();
  await nextTick();
  const dom = performance.now();
  void el.offsetHeight;
  const end = performance.now();
  if (samples) {
    samples.dom.push(+(dom - start).toFixed(3));
    samples.layout.push(+(end - start).toFixed(3));
  }
}

async function measure(component, size, samples) {
  num.value = 1;
  const middle = Math.floor(size[1] / 2);
  selected.value = [0, middle, 1];
  active.value = component;
  await nextTick();
  await wait(400);
  const plus = document.querySelector(".see-number-box__plus");
  const minus = document.querySelector(".see-number-box__minus");
  const buttons = document.querySelectorAll(".see-sku__value");
  const colorOptions = Array.from(buttons).slice(0, size[0]);
  if (buttons.length !== size[0] + size[1] + size[2])
    throw Error("Missing options");
  for (let i = 0; i < 12; i++) {
    const step = i % 2 ? 1 : 2;
    await click(i % 2 ? minus : plus, i >= 3 && samples.quantity);
    const control = document.querySelector(".see-number-box__input-inner");
    const field = control.querySelector("input");
    // uni-input forwards the value to the native input asynchronously.
    // Keep this validation outside the synchronous DOM/layout measurement.
    const deadline = performance.now() + 1000;
    while (Number(field.value) !== step && performance.now() < deadline) {
      await wait(10);
    }
    if (
      num.value !== step ||
      Number(control.getAttribute("aria-valuenow")) !== step ||
      Number(field.value) !== step
    ) {
      throw Error(
        `Wrong quantity. Expected ${step}, got model ${num.value}, input ${field.value}, aria-valuenow ${control.getAttribute("aria-valuenow")}`,
      );
    }
    const target = i % 2 ? 0 : 1;
    detail = null;
    await click(colorOptions[target], i >= 3 && samples.color);
    const id = (target * size[1] + middle) * size[2] + 1;
    if (
      selected.value[0] !== target ||
      detail?.sku?.id !== id ||
      detail.num !== step
    )
      throw Error(
        `Wrong selection. Expected ${id}, got ${JSON.stringify([selected.value, detail?.sku?.id, detail?.num])}`,
      );
    for (const [index, button] of colorOptions.entries()) {
      const disabled = (index + middle + 1) % 11 === 9;
      if (
        button.classList.contains("see-sku__value--disabled") !== disabled ||
        button.classList.contains("see-sku__value--active") !==
          (index === target)
      )
        throw Error("Wrong stock or selection state");
    }
    await wait(25);
  }
  active.value = null;
  await nextTick();
}

async function run() {
  if (busy.value) return;
  busy.value = true;
  output.value = [];
  results.value = "";
  const raw = [];
  try {
    for (const size of [
      [8, 5, 3],
      [24, 8, 3],
    ]) {
      product.value = inventory(...size);
      const variants = [OldSku, NewSku];
      const paired = variants.map(() => ({
        quantity: { dom: [], layout: [] },
        color: { dom: [], layout: [] },
      }));
      for (const order of [
        [0, 1],
        [1, 0],
      ]) {
        for (const i of order) {
          status.value =
            size.join(" × ") + (i ? " · candidate" : " · baseline");
          await measure(variants[i], size, paired[i]);
        }
      }
      raw.push({ size, paired });
      for (const action of ["quantity", "color"]) {
        for (const phase of ["dom", "layout"]) {
          const [before, after] = paired.map((x) => median(x[action][phase]));
          output.value.push(
            size.join("×") +
              " · " +
              action +
              " · " +
              phase +
              " · " +
              +before.toFixed(3) +
              " → " +
              +after.toFixed(3) +
              " ms · " +
              (before / after).toFixed(1) +
              "×",
          );
        }
      }
    }
    status.value = "PASS · 96 quantities and 96 selections verified";
    results.value = JSON.stringify(raw);
  } catch (e) {
    status.value = "FAIL · " + e.message;
  } finally {
    active.value = null;
    busy.value = false;
  }
}
</script>
<template>
  <view class="panel">
    <view>SeeYouUI · SKU quantity and color</view>
    <view
      >Two pairs in reverse order. Three warm-ups and nine samples per mount.
      Median click to Vue DOM update and synchronous layout.</view
    >
    <button :disabled="busy" @click="run">Run SKU comparison</button>
    <view>{{ status }}</view>
    <view v-for="line in output" :key="line">{{ line }}</view>
    <view class="details">{{ results }}</view>
    <component
      v-if="active"
      :is="active"
      :show="true"
      v-model="selected"
      v-model:num="num"
      :sku-tree="product.skuTree"
      :sku-list="product.skuList"
      @on-select="(e) => (detail = e)"
    />
  </view>
</template>
<style>
.panel {
  padding: 24px;
  font: 16px/1.6 system-ui;
}
.panel button {
  margin: 16px 0;
}
.details {
  font: 12px/1.5 monospace;
  overflow-wrap: anywhere;
  margin-top: 20px;
}
</style>
