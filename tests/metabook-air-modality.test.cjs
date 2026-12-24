const assert=require("node:assert/strict");
const {create,describe}=require("../standalone-metabook-air-v1.js");
function hand(x,y,open=true){
 const a=Array.from({length:21},()=>({x,y}));
 a[0]={x,y:y+.14};a[5]={x:x-.065,y};a[9]={x,y};a[13]={x:x+.034,y};a[17]={x:x+.065,y};
 a[4]={x:open?x-.13:x-.019,y:y-.05};
 for(const [tip,mcp] of [[8,5],[12,9],[16,13],[20,17]])a[tip]={x:a[mcp].x,y:open?y-.15:y-.02};
 if(!open)a[8]={x:x-.019,y:y-.05};
 return a;
}
assert(describe(hand(.5,.5)).open);assert(!describe(hand(.5,.5,false)).open);
const a=create();assert.equal(a.sample([hand(.5,.5)],0,false),null);a.enable(true);
assert.equal(a.sample([hand(.5,.5)],10,false),null);assert.equal(a.sample([hand(.5,.5)],95,false),null);assert.equal(a.sample([hand(.5,.5)],180,false),null);
assert.deepEqual(a.sample([hand(.44,.5)],265,false),{type:"enter"});
// One moving palm steers; two hands steer and change scale.
assert.equal(a.sample([hand(.4,.5)],350,true),null);assert.equal(a.sample([hand(.36,.5)],435,true).type,"steer");
assert.equal(a.sample([hand(.35,.5),hand(.65,.5)],520,true),null);
const two=a.sample([hand(.29,.5),hand(.71,.5)],605,true);assert.equal(two.hands,2);assert(two.spread>0);
// Touch suppresses airborne switching even while the camera sees open hands.
a.down(1,650);assert.equal(a.sample([hand(.2,.5)],700,false),null);
a.up(1,750);assert.equal(a.sample([hand(.2,.5)],1100,false),null);
assert.equal(a.sample([hand(.2,.5)],1380,false),null);
assert.equal(a.sample([hand(.25,.5)],1460,false),null);
assert.deepEqual(a.sample([hand(.3,.5)],1545,false),{type:"enter"});
// An actual squeeze is reserved for the honey, no accidental book zoom.
for(let t=1600;t<2000;t+=85)assert.equal(a.sample([hand(.4,.5,false)],t,false),null);
a.pause(2050);assert.equal(a.sample([hand(.2,.5)],2100,false),null);
a.enable(false);assert.equal(a.sample([hand(.2,.5)],3000,false),null);
console.log("PASS: static hand/no camera no switch, intentional motion, two-hand spread, touch arbitration, pinch isolation");
