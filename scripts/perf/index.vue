<script setup>
import { ref, nextTick } from "vue";
import OldTable from "../../old/components/see-table/see-table.vue";
import NewTable from "../../new/components/see-table/see-table.vue";
// Only the click through nextTick and synchronous layout are timed.
const count = 5000;
const rows = ref(
  Array.from({ length: count }, (_, id) => ({ id, name: "User " + id })),
);
const columns = [{ key: "name", title: "Name" }];
const feedback = [null, null];
const count0 = ref(0),
  count1 = ref(0);
function capture(n, keys, data) {
  feedback[n] = [keys, data];
  if (n) count1.value = keys.length;
  else count0.value = keys.length;
}
const message = ref("Ready"),
  summary = ref(""),
  busy = ref(false),
  details = ref("");
const pause = () => new Promise((resolve) => setTimeout(resolve, 35));
const med = (a) => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)];
function check(cond, why) {
  if (!cond) throw Error(why);
}
async function run() {
  if (busy.value) return;
  busy.value = true;
  summary.value = "";
  details.value = "";
  try {
    const boxes = ["old", "new"].map((x) =>
      document.querySelector(
        "#" + x + " .see-table__header .see-table__checkbox",
      ),
    );
    for (const [n, box] of boxes.entries()) {
      check(box, "No header " + n);
      if (box.classList.contains("see-table__checkbox--checked")) {
        box.click();
        await nextTick();
      }
    }
    const times = [[], []],
      layout = [[], []];
    for (let round = 0; round < 9; round++) {
      for (const i of round % 2 ? [1, 0] : [0, 1]) {
        message.value =
          (round < 2
            ? "Warm-up " + (round + 1)
            : "Sample " + (round - 1) + " / 7") +
          " · " +
          (i ? "candidate" : "baseline");
        await nextTick();
        await pause();
        const box = boxes[i];
        feedback[i] = null;
        const start = performance.now();
        box.click();
        await nextTick();
        const done = performance.now();
        void box.offsetHeight;
        const layoutEnd = performance.now();
        check(
          box.classList.contains("see-table__checkbox--checked"),
          "Header state " + i,
        );
        check(feedback[i], "No event " + i);
        const [keys, data] = feedback[i];
        check(
          keys.length === count &&
            data.length === count &&
            keys.every((k, j) => k === j && data[j].id === j),
          "Selection mismatch " + i,
        );
        box.click();
        await nextTick();
        check(
          !box.classList.contains("see-table__checkbox--checked") &&
            feedback[i][0].length === 0 &&
            feedback[i][1].length === 0,
          "Reset mismatch " + i,
        );
        if (round >= 2) {
          times[i].push(done - start);
          layout[i].push(layoutEnd - start);
        }
      }
    }
    function line(a) {
      const [b, c] = a.map(med);
      return (
        b.toFixed(2) +
        " ms → " +
        c.toFixed(2) +
        " ms · " +
        (b / c).toFixed(1) +
        "×"
      );
    }
    summary.value =
      "Vue DOM · " + line(times) + " | After layout · " + line(layout);
    details.value = JSON.stringify({
      dom: times.map((a) => a.map((x) => +x.toFixed(2))),
      layout: layout.map((a) => a.map((x) => +x.toFixed(2))),
    });
    message.value = "PASS · 18 selections and resets verified";
  } catch (err) {
    message.value = "FAIL · " + err.message;
  }
  busy.value = false;
}
</script>
<template>
  <view class="panel">
    <view class="head">SeeYouUI · 5,000 rows · virtual table</view>
    <view
      >Two warm-ups, then seven paired samples. Median click to Vue DOM update
      and synchronous layout.</view
    >
    <button :disabled="busy" @click="run">Run comparison</button>
    <view class="state">{{ message }}</view>
    <view class="result">{{ summary }}</view>
    <view class="pair">
      <view id="old"
        ><view>Baseline · {{ count0 }} selected</view>
        <OldTable
          :data="rows"
          :columns="columns"
          row-key="id"
          selectable
          virtual
          :height="400"
          :row-height="40"
          @on-selection-change="(keys, data) => capture(0, keys, data)"
        />
      </view>
      <view id="new"
        ><view>Candidate · {{ count1 }} selected</view>
        <NewTable
          :data="rows"
          :columns="columns"
          row-key="id"
          selectable
          virtual
          :height="400"
          :row-height="40"
          @on-selection-change="(keys, data) => capture(1, keys, data)"
        />
      </view>
    </view>
    <view class="details">{{ details }}</view>
  </view>
</template>
<style>
.panel {
  max-width: 1100px;
  margin: 30px auto;
  padding: 25px;
  font:
    16px/1.55 system-ui,
    sans-serif;
}
.head {
  font-size: 26px;
  font-weight: 700;
}
.pair {
  display: grid;
  gap: 24px;
  grid-template-columns: 1fr 1fr;
  margin: 24px auto;
}
.pair > uni-view {
  min-width: 0;
  background: white;
  padding: 16px;
  border-radius: 12px;
}
.state,
.result {
  color: #00614a;
  font-weight: bold;
  font-size: 18px;
}
.details {
  font: 13px/1.5 monospace;
  overflow-wrap: anywhere;
}
button {
  margin: 16px 0;
  background: #15345c;
  color: white;
  font-size: 16px;
  width: 210px;
}
</style>
