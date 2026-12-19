import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const code=fs.readFileSync('standalone-catalog-depth-v1.js','utf8');
const classes={toggle(){},add(){},remove(){},contains(){return true}};
const button={setAttribute(){},addEventListener(){}},library={classList:classes},app={};
const sandbox={window:{addEventListener(){},dispatchEvent(){}},document:{getElementById:id=>({'setkaCatalogDepth':button,app,libraryScreen:library}[id]),createElement:()=>({setAttribute(){},getContext(){return {}}}),head:{appendChild(){}},body:{appendChild(){}}},localStorage:{getItem(){return null},setItem(){}},Event,Math};
vm.runInNewContext(code,sandbox);
const api=sandbox.window.SetkaCatalogDepthV1;
test('card-mounted depth stays visible at the edge, both axes',()=>{
 const pivot={x:200,y:400};
 assert.equal(api.project(200,400,0,pivot,'y',90).x,200);
 assert.ok(api.project(200,400,30,pivot,'y',90).x>229);
 assert.ok(api.project(200,400,30,pivot,'x',90).y<371);
 const p=api.project(225,440,30,pivot,'y',0);assert.ok(p.k>1&&p.x>225);
});
test('toggle is view-only and accepts arbitrary future pattern tiles',()=>{
 const tile={classList:{contains:k=>k==='thumb-canvas'},closest:()=>({dataset:{patternId:'future-unknown-pattern'}})};
 assert.equal(api.poseFor(tile),null);api.setMode(true);
 assert.equal(api.getState().enabled,true);assert.equal(api.poseFor(tile).yaw,.4);
 assert.equal(api.poseFor(tile).pitch,.31);api.setMode(false);assert.equal(api.poseFor(tile),null);
});
test('shared canvas pipeline, explicit independent camera, both rotations',()=>{
 const app=fs.readFileSync('app-v7-multipattern.js','utf8'),fan=fs.readFileSync('standalone-fan-v1.js','utf8'),html=fs.readFileSync('standalone-v34-cycle-logo3d.html','utf8'),vertical=fs.readFileSync('experiments/standalone-vertical-logo-v1.js','utf8');
 assert.match(app,/depth\?\.poseFor\(el\)/);assert.match(app,/previewContext\(t,el.width,el.height,frame,pose\)/);
 assert.match(fan,/if\(!previewPose\)/);assert.match(fan,/previewContext\(ctx,w,h,f,pose/);
 assert.match(html,/beginTurn\('y'\)/);assert.match(vertical,/beginTurn\('x'/);assert.match(html,/role="switch"/);
});
