import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
const ui=fs.readFileSync(new URL("../standalone-user-ui-v34.js",import.meta.url),"utf8");
const ai=fs.readFileSync(new URL("../standalone-ai-bridge-v1.js",import.meta.url),"utf8");
test("shared AI event context and immediate primary event",()=>{new vm.Script(ui);new vm.Script(ai);const event=ui.slice(ui.indexOf("function showEvents()"),ui.indexOf("C.showEvents=showEvents"));assert.ok(event.indexOf('C.recordEvent("day_context_v1",{...initial,mood:null')<event.indexOf("save.onclick"));assert.ok(event.indexOf("b.append(editor)")<event.indexOf('mountPending(b,"event"'));assert.ok(event.includes('...initial,mood:draftMood'));assert.ok(!event.includes("Отметить событие"));assert.ok(ai.includes('(p.kind==="note"||draft)?editableContext'));assert.ok(ai.includes('mood:ctx.mood_value'));assert.ok(ai.includes('ctx.events.filter(x=>x.key!==key)'));});
