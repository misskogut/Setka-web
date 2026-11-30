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
