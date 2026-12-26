<script setup>
import { nextTick, ref, shallowRef } from "vue";
import Old from "../../old/components/see-area/see-area.vue";
import Current from "../../new/components/see-area/see-area.vue";

const active = shallowRef(null);
const status = ref("Ready");
const results = ref("");
const busy = ref(false);
const selected = ["430000", "431000", "431008"];
let change, confirm, update;

// Use the same reactive data for both versions. Each trial mounts a new picker.
function fixture() {
  const province_list = {},
    city_list = {},
    county_list = {};
  for (let p = 10; p < 44; p++) {
    province_list[p + "0000"] = "P" + p;
    for (let c = 1; c <= 10; c++) {
      const prefix = p * 100 + c;
      city_list[prefix + "00"] = "C" + prefix;
      for (let d = 1; d <= (p < 23 ? 9 : 8); d++)
        county_list[prefix * 100 + d] = "D" + (prefix * 100 + d);
    }
  }
  return { province_list, city_list, county_list };
}
const regions = ref(fixture());

async function measure(component) {
  change = confirm = update = null;
  const start = performance.now();
  active.value = component;
  await nextTick();
  const dom = performance.now();
  const picker = document.querySelector(".see-area");
  const height = picker.offsetHeight;
  const end = performance.now();
  const rows = (s) => [...picker.querySelectorAll(s)];
  if (
    !height ||
    rows('[role="option"][tabindex="0"]').length !== 3 ||
    rows(".see-area__column")
      .map((e) => e.querySelectorAll('[role="option"]').length)
      .join() !== "34,10,8" ||
    rows('[aria-selected="true"]')
      .map((e) => e.textContent.trim())
      .join() !== "P43,C4310,D431008"
  )
    throw Error("Incorrect initial options");
  rows('[role="option"]')[0].click();
  await nextTick();
  picker.querySelector(".see-area__confirm").click();
  await nextTick();
  if (
    change?.codes?.join() !== "100000,100100,100101" ||
    update?.join() !== change.codes.join() ||
    confirm?.address !== "P10 C1001 D100101" ||
    confirm.codes.join() !== change.codes.join()
  )
    throw Error("Incorrect change or confirmation");
  active.value = null;
  await nextTick();
  return { dom: +(dom - start).toFixed(3), layout: +(end - start).toFixed(3) };
}

async function run() {
  if (busy.value) return;
  busy.value = true;
  results.value = "";
  const samples = [[], []];
  try {
    for (let i = 0; i < 9; i++) {
      for (const version of i % 2 ? [1, 0] : [0, 1]) {
        status.value = `Pair ${i + 1}/9 · ${version ? "candidate" : "baseline"}`;
        await nextTick();
        await new Promise((resolve) => setTimeout(resolve, 40));
        const value = await measure(version ? Current : Old);
        if (i >= 2) samples[version].push(value);
      }
    }
    const [old, current] = samples.map(
      (list) => list.map((s) => s.layout).sort((a, b) => a - b)[3],
    );
    status.value = `PASS · 18 mounts, changes and confirmations · ${old} ms → ${current} ms · ${(old / current).toFixed(1)}×`;
    results.value = JSON.stringify(samples);
  } catch (error) {
    status.value = "FAIL · " + error.message;
  } finally {
    active.value = null;
    busy.value = false;
  }
}
</script>
<template>
  <view class="panel">
    <view>Area · 34 provinces, 340 cities, 2,850 districts</view>
    <view
      >Two warm-ups, then seven alternating pairs. Median mount through Vue
      update and synchronous layout.</view
    >
    <button :disabled="busy" @click="run">Run area comparison</button>
    <view>{{ status }}</view>
    <view class="details">{{ results }}</view>
    <component
      v-if="active"
      :is="active"
      :show="true"
      :area-list="regions"
      :model-value="selected"
      @update:model-value="(value) => (update = value)"
      @on-change="(e) => (change = e)"
      @on-confirm="(e) => (confirm = e)"
    />
  </view>
</template>
<style>
.panel {
  padding: 24px;
  font: 16px/1.6 system-ui;
  overflow-wrap: anywhere;
}
button {
  margin: 16px 0;
}
</style>
