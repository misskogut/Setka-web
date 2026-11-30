// Experimental isolated GPU projection; does not replace the production Canvas renderer.
export function createBioGpuProjection(canvas){
 const gl=canvas.getContext('webgl2',{alpha:true,antialias:true});
 if(!gl)return null;
 const shader=(type,source)=>{const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)){const e=gl.getShaderInfoLog(s);gl.deleteShader(s);throw Error(e)}return s};
 const vs=shader(gl.VERTEX_SHADER,`#version 300 es
 precision highp float;
 layout(location=0) in vec3 vertex;
 uniform vec2 viewport,origin,rotation,tilt;
 uniform float scale,angularStep,step,center;
 uniform bool history;
 void main(){float t=vertex.z;float theta=t*angularStep;float x=history?(t-center)*step/scale:vertex.x*cos(theta);float z=history?vertex.x:vertex.x*sin(theta);float y=vertex.y;
 vec2 p=origin+scale*vec2(x*rotation.x+z*rotation.y,-(y*tilt.x-(z*rotation.x-x*rotation.y)*tilt.y));
 gl_Position=vec4(p.x/viewport.x*2.0-1.0,1.0-p.y/viewport.y*2.0,0,1);}
 `);
 const fs=shader(gl.FRAGMENT_SHADER,`#version 300 es
 precision highp float;uniform vec4 ink;out vec4 pixel;void main(){pixel=ink;}`);
 const program=gl.createProgram();gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);gl.deleteShader(vs);gl.deleteShader(fs);if(!gl.getProgramParameter(program,gl.LINK_STATUS)){const e=gl.getProgramInfoLog(program);gl.deleteProgram(program);throw Error(e)}
 const buffer=gl.createBuffer(),vao=gl.createVertexArray();gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,0,0);
 const names=['viewport','origin','rotation','tilt','scale','angularStep','step','center','history','ink'];const u=Object.fromEntries(names.map(n=>[n,gl.getUniformLocation(program,n)]));let count=0,disposed=false;
 return {upload(vertices){if(disposed||gl.isContextLost())return false;if(!(vertices instanceof Float32Array)||vertices.length%3)throw Error('Expected radial, vertical, orbit-position triples');gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,vertices,gl.STATIC_DRAW);count=vertices.length/3;return true},
 draw({width,height,origin,rotation,tilt,scale,angularStep,step,center,history=false,batches,views=null}){if(disposed||gl.isContextLost())return false;gl.viewport(0,0,canvas.width,canvas.height);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.useProgram(program);gl.bindVertexArray(vao);gl.uniform2f(u.viewport,width,height);gl.uniform2fv(u.tilt,tilt);gl.uniform1f(u.scale,scale);gl.uniform1f(u.angularStep,angularStep);gl.uniform1f(u.step,step);gl.uniform1f(u.center,center);gl.uniform1i(u.history,history?1:0);gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.enable(gl.SCISSOR_TEST);for(const view of views||[{origin,rotation,left:0,right:width}]){const left=Math.round(view.left/width*canvas.width),right=Math.round(view.right/width*canvas.width);gl.scissor(left,0,right-left,canvas.height);gl.uniform2fv(u.origin,view.origin);gl.uniform2fv(u.rotation,view.rotation);for(const b of batches){if(b.start<0||b.count<2||b.start+b.count>count)continue;gl.uniform4fv(u.ink,b.color);gl.drawArrays(gl.LINE_STRIP,b.start,b.count)}}gl.disable(gl.SCISSOR_TEST);return true},
 dispose(){if(disposed)return;disposed=true;gl.deleteBuffer(buffer);gl.deleteVertexArray(vao);gl.deleteProgram(program)}};
}

 // Preserve orbit boundaries: never connect the end of one orbit to the next.
export function packBioArchive(orbits,points,{start=0,stop=orbits.length,stride=1,color=()=>[1,1,1,1]}={}){
 if(!Number.isInteger(stride)||stride<1)throw Error('Invalid stride');
 const vertices=[],batches=[];
 for(let i=start;i<stop;i++){const o=orbits[i],p=points(o),m=Math.floor(o.u*192),offset=vertices.length/3;
 const add=j=>vertices.push(p[j*4+3],p[j*4+1],i+j/192);
 for(let j=0;j<=m;j+=stride)add(j);if(m%stride)add(m);
 batches.push({start:offset,count:vertices.length/3-offset,color:color(o,i)});
 }
 return {vertices:new Float32Array(vertices),batches};
}

// Expand each segment into two triangles in screen space in the vertex shader.
// Separate segments preserve discontinuities and permit endpoint gradients.
export function packBioStrokeSegments(vertices,batches){
 const out=[];
 for(const b of batches){for(let i=b.start;i<b.start+b.count-1;i++){
 const a=vertices.subarray(i*3,i*3+3),z=vertices.subarray((i+1)*3,(i+1)*3+3);
 const c0=b.colors?.[i-b.start]||b.color,c1=b.colors?.[i-b.start+1]||b.color;
 for(const [along,side] of [[0,-1],[0,1],[1,-1],[1,-1],[0,1],[1,1]])out.push(...a,...z,along,side,...(along?c1:c0));
 }}
 return new Float32Array(out);
}
export const BIO_STROKE_VERTEX=`#version 300 es
precision highp float;
layout(location=0) in vec3 a;
layout(location=1) in vec3 b;
layout(location=2) in vec2 corner;
layout(location=3) in vec4 color;
uniform vec2 viewport,origin,rotation,tilt;
uniform float scale,angularStep,step,center,width;
uniform bool history;
out vec4 ink;
out float edge;
vec2 project(vec3 v){float theta=v.z*angularStep;float x=history?(v.z-center)*step/scale:v.x*cos(theta);float z=history?v.x:v.x*sin(theta);return origin+scale*vec2(x*rotation.x+z*rotation.y,-(v.y*tilt.x-(z*rotation.x-x*rotation.y)*tilt.y));}
void main(){vec2 p=project(a),q=project(b),delta=q-p;vec2 normal=vec2(-delta.y,delta.x)/max(length(delta),0.00001);vec2 pos=mix(p,q,corner.x)+normal*corner.y*width*0.5;gl_Position=vec4(pos.x/viewport.x*2.0-1.0,1.0-pos.y/viewport.y*2.0,0,1);ink=color;edge=corner.y;}
`;
export const BIO_STROKE_FRAGMENT=`#version 300 es
precision highp float;
in vec4 ink;
in float edge;
uniform bool glow;
out vec4 pixel;
void main(){float a=glow?exp(-4.0*edge*edge):1.0-smoothstep(0.75,1.0,abs(edge));pixel=vec4(ink.rgb,ink.a*a);}
`;

export function createBioGpuStrokes(canvas){
 const gl=canvas.getContext('webgl2',{alpha:true,antialias:true});if(!gl)return null;
 const compile=(type,src)=>{const shader=gl.createShader(type);gl.shaderSource(shader,src);gl.compileShader(shader);if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)){const error=gl.getShaderInfoLog(shader);gl.deleteShader(shader);throw Error(error)}return shader};
 const vs=compile(gl.VERTEX_SHADER,BIO_STROKE_VERTEX.replace('layout(location=3) in vec4 color;','layout(location=3) in vec4 colorA; layout(location=4) in vec4 colorB;').replace('ink=color;','ink=mix(colorA,colorB,corner.x); if(timeColor){float q=exp(-max(0.0,clock-colorA.x)/3.3);float s=pow(clamp(colorA.x/max(0.001,clock),0.0,1.0),1.25)*0.78;float f=s+(1.0-s)*pow(q,0.65);float h=pow(q,3.5);ink=vec4(floor(mix(mix(vec3(170,80,255)*0.58,vec3(255,38,39),f),vec3(255,245,235),h)+0.5)/255.0,1.0); }').replace('out vec4 ink;','uniform bool timeColor; uniform float clock; out vec4 ink;')),fs=compile(gl.FRAGMENT_SHADER,BIO_STROKE_FRAGMENT),program=gl.createProgram();gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);gl.deleteShader(vs);gl.deleteShader(fs);if(!gl.getProgramParameter(program,gl.LINK_STATUS)){const error=gl.getProgramInfoLog(program);gl.deleteProgram(program);throw Error(error)}
 const vao=gl.createVertexArray(),buffer=gl.createBuffer(),corners=gl.createBuffer(),colors=gl.createBuffer();gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,corners);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([0,-1,0,1,1,-1,1,-1,0,1,1,1]),gl.STATIC_DRAW);gl.enableVertexAttribArray(2);gl.vertexAttribPointer(2,2,gl.FLOAT,false,8,0);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
 for(const [index,size,offset] of [[0,3,0],[1,3,12]]){gl.enableVertexAttribArray(index);gl.vertexAttribPointer(index,size,gl.FLOAT,false,24,offset);gl.vertexAttribDivisor(index,1)}gl.bindBuffer(gl.ARRAY_BUFFER,colors);for(const [index,offset] of [[3,0],[4,16]]){gl.enableVertexAttribArray(index);gl.vertexAttribPointer(index,4,gl.FLOAT,false,32,offset);gl.vertexAttribDivisor(index,1)}
 const u=Object.fromEntries(['viewport','origin','rotation','tilt','scale','angularStep','step','center','history','width','glow','timeColor','clock'].map(n=>[n,gl.getUniformLocation(program,n)]));let count=0,disposed=false,capacity=0,geometryData=new Float32Array(0);
 function uploadGeometry(vertices,batches){if(disposed||gl.isContextLost())return false;const data=packBioGeometry(vertices,batches);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);let common=0;while(common<geometryData.length&&common<data.length&&geometryData[common]===data[common])common++;if(data.length>capacity){capacity=Math.max(data.length,capacity*2,1024);gl.bufferData(gl.ARRAY_BUFFER,capacity*4,gl.DYNAMIC_DRAW);common=0}if(common<data.length)gl.bufferSubData(gl.ARRAY_BUFFER,common*4,data.subarray(common));geometryData=data;count=data.length/6;return true}

 function uploadColors(batches){if(disposed||gl.isContextLost())return false;const data=packBioColors(batches);if(data.length!==count*8)return false;gl.bindBuffer(gl.ARRAY_BUFFER,colors);gl.bufferData(gl.ARRAY_BUFFER,data,gl.DYNAMIC_DRAW);return true}
 return {uploadGeometry,uploadColors,upload(vertices,batches){return uploadGeometry(vertices,batches)&&uploadColors(batches)},

 draw({width,height,origin,rotation,tilt,scale,angularStep,step,center,history=false,views=null,lineWidth=1.5,glowWidth=0,timeColor=false,clock=0}){if(disposed||gl.isContextLost())return false;gl.viewport(0,0,canvas.width,canvas.height);gl.disable(gl.SCISSOR_TEST);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.useProgram(program);gl.bindVertexArray(vao);gl.uniform2f(u.viewport,width,height);gl.uniform2fv(u.tilt,tilt);gl.uniform1f(u.scale,scale);gl.uniform1f(u.angularStep,angularStep);gl.uniform1f(u.step,step);gl.uniform1f(u.center,center);gl.uniform1i(u.history,history?1:0);gl.uniform1i(u.timeColor,timeColor?1:0);gl.uniform1f(u.clock,clock);gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.enable(gl.SCISSOR_TEST);
 for(const view of views||[{origin,rotation,left:0,right:width}]){const left=Math.round(view.left/width*canvas.width),right=Math.round(view.right/width*canvas.width);gl.scissor(left,0,right-left,canvas.height);gl.uniform2fv(u.origin,view.origin);gl.uniform2fv(u.rotation,view.rotation);if(glowWidth>0){gl.uniform1i(u.glow,1);gl.uniform1f(u.width,glowWidth);gl.drawArraysInstanced(gl.TRIANGLES,0,6,count)}gl.uniform1i(u.glow,0);gl.uniform1f(u.width,lineWidth);gl.drawArraysInstanced(gl.TRIANGLES,0,6,count)}gl.disable(gl.SCISSOR_TEST);return true},
 dispose(){if(disposed)return;disposed=true;geometryData=new Float32Array(0);capacity=0;gl.deleteBuffer(buffer);gl.deleteBuffer(corners);gl.deleteBuffer(colors);gl.deleteVertexArray(vao);gl.deleteProgram(program)}};
}

export function packBioStrokeInstances(vertices,batches){
 let count=0;for(const b of batches)count+=Math.max(0,b.count-1);
 const out=new Float32Array(count*14);let k=0;
 for(const b of batches)for(let i=b.start;i<b.start+b.count-1;i++){
 out.set(vertices.subarray(i*3,i*3+6),k);out.set(b.colors?.[i-b.start]||b.color,k+6);out.set(b.colors?.[i-b.start+1]||b.color,k+10);k+=14;
 }return out;
}

 // Incremental archive geometry, independent of camera and color.
export function createBioArchiveBuffer(){
 let entries=[],stride=0,epoch=null;
 return {update(orbits,points,{start=0,stop=orbits.length,stride:nextStride=1,epoch:nextEpoch=null}={}){
 if(!Number.isInteger(nextStride)||nextStride<1)throw Error('Invalid stride');
 if(epoch!==nextEpoch||stride!==nextStride){entries=[];epoch=nextEpoch;stride=nextStride}
 let built=0;const next=[];
 for(let i=start;i<stop;i++){const o=orbits[i],key=[i,o.t,o.d,o.h,o.u].join(':');let e=entries[i-start];
 if(!e||e.key!==key){const p=points(o),m=Math.floor(o.u*192),n=Math.floor(m/stride)+1+(m%stride?1:0),vertices=new Float32Array(n*3);let k=0;const add=j=>{vertices[k++]=p[j*4+3];vertices[k++]=p[j*4+1];vertices[k++]=i+j/192};for(let j=0;j<=m;j+=stride)add(j);if(m%stride)add(m);e={key,vertices};built++}next.push(e)}
 entries=next;return {entries,built};
 },clear(){entries=[];epoch=null;stride=0}};
}

export function packBioGeometry(vertices,batches){const out=new Float32Array(batches.reduce((n,b)=>n+Math.max(0,b.count-1),0)*6);let k=0;for(const b of batches)for(let i=b.start;i<b.start+b.count-1;i++){out.set(vertices.subarray(i*3,i*3+6),k);k+=6}return out}
export function packBioColors(batches){const out=new Float32Array(batches.reduce((n,b)=>n+Math.max(0,b.count-1),0)*8);let k=0;for(const b of batches)for(let i=0;i<b.count-1;i++){out.set(b.colors?.[i]||b.color,k);out.set(b.colors?.[i+1]||b.color,k+4);k+=8}return out}

 // ECG geometry is already sampled by the signal-preserving CPU pipeline.
 // Keep each side and each uninterrupted run separate.
export function packBioEcgArchive(entries,position=(index,u)=>index+u){
 const vertices=[],batches=[];
 for(const {index,geometry,color=[86/255,230/255,212/255,1]} of entries){
  for(const side of [-1,1]){
   let start=vertices.length/3;
   const flush=()=>{const count=vertices.length/3-start;if(count>=2)batches.push({start,count,color});else vertices.length=start*3;start=vertices.length/3};
   for(const p of geometry){if(!p){flush();continue}const [u,x,y]=p;if(!Number.isFinite(u)||!Number.isFinite(x)||!Number.isFinite(y)){flush();continue}vertices.push(side*x,y,position(index,u))}
   flush();
  }
 }
 return {vertices:new Float32Array(vertices),batches};
}
