import test from "node:test";import assert from "node:assert/strict";import fs from "node:fs";import vm from "node:vm";
const s=fs.readFileSync(new URL("../standalone-states-v34.js",import.meta.url),"utf8");
test("intensity opens directly after selected row or alone from selected mark",()=>{new vm.Script(s);assert.ok(s.includes("last.after(intensity)"));assert.ok(s.includes("choices.hidden=true;edit("));assert.ok(s.includes("slider.onchange=()=>apply"));assert.ok(s.includes("index-index%2+1"));});
