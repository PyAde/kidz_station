/* GPU renderer for smooth 60 fps motion; software renderer remains fallback. */
import { meshes } from './geometry.js';
export function createWebGLRenderer(canvas){
 const gl=canvas.getContext('webgl',{alpha:true,antialias:true,premultipliedAlpha:true,powerPreference:'low-power'});
 if(!gl)return null;
 let program=null,buffer=null,disposed=false;
 const shaders=new Set();
 function dispose(){if(disposed)return;disposed=true;for(const shader of shaders)gl.deleteShader(shader);shaders.clear();if(buffer)gl.deleteBuffer(buffer);if(program)gl.deleteProgram(program);buffer=program=null;if(!canvas.isConnected)gl.getExtension('WEBGL_lose_context')?.loseContext();}
 try {
 const vert=`attribute vec3 aPosition;attribute vec3 aNormal;attribute vec3 aColor;
 uniform vec4 uPose;uniform vec2 uScale;varying vec3 vNormal;varying vec3 vColor;varying vec3 vView;
 vec3 rot(vec3 p){float cy=cos(uPose.x),sy=sin(uPose.x),cx=cos(uPose.y),sx=sin(uPose.y),cz=cos(uPose.z),sz=sin(uPose.z);vec3 q=vec3(p.x*cy+p.z*sy,p.y,-p.x*sy+p.z*cy);q=vec3(q.x,q.y*cx-q.z*sx,q.y*sx+q.z*cx);return vec3(q.x*cz-q.y*sz,q.x*sz+q.y*cz,q.z);}
 void main(){vec3 p=rot(aPosition-vec3(0.0,0.18,0.0));p.y+=uPose.w;float d=12.0-p.z;gl_Position=vec4(p.x*uScale.x,p.y*uScale.y,(30.1/29.9)*d-(6.0/29.9),d);vNormal=rot(aNormal);vColor=aColor;vView=vec3(0.0,0.0,12.0)-p;}`;
 const frag=`precision mediump float;varying vec3 vNormal;varying vec3 vColor;varying vec3 vView;
 void main(){vec3 n=normalize(vNormal),key=normalize(vec3(-0.5,0.7,1.0)),fill=normalize(vec3(0.8,0.1,0.5));float diffuse=max(0.0,dot(n,key)),f=max(0.0,dot(n,fill));vec3 halfDir=normalize(key+normalize(vView));float spec=0.16*pow(max(0.0,dot(n,halfDir)),42.0);float shade=0.56+0.35*diffuse+0.08*f;gl_FragColor=vec4(min(vec3(1.0),vColor*shade+vec3(spec)),1.0);}`;
 function compile(type,src){const s=gl.createShader(type);shaders.add(s);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)){const log=gl.getShaderInfoLog(s);gl.deleteShader(s);shaders.delete(s);throw new Error(log);}return s;}
 program=gl.createProgram();gl.attachShader(program,compile(gl.VERTEX_SHADER,vert));gl.attachShader(program,compile(gl.FRAGMENT_SHADER,frag));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(program));gl.useProgram(program);for(const shader of shaders){gl.detachShader(program,shader);gl.deleteShader(shader);}shaders.clear();
 const data=[];
 for(const mesh of meshes){const color=mesh.color.match(/\w\w/g).map(x=>parseInt(x,16)/255);for(const face of mesh.faces)for(let j=1;j<face.length-1;j++)for(const i of[face[0],face[j],face[j+1]])data.push(...mesh.vertices[i],...mesh.normals[i],...color);}
 buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.STATIC_DRAW);
 for(const [name,offset]of[['aPosition',0],['aNormal',12],['aColor',24]]){const loc=gl.getAttribLocation(program,name);gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,3,gl.FLOAT,false,36,offset);}
 gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.clearColor(0,0,0,0);
 const pose=gl.getUniformLocation(program,'uPose'),scale=gl.getUniformLocation(program,'uScale');
 return {gpu:true,dispose,draw(yaw,pitch,{roll=0,lift=0}={}){if(disposed)return;const W=canvas.width,H=canvas.height,unit=Math.min(W/4.15,H/3.6);gl.viewport(0,0,W,H);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.uniform4f(pose,yaw,pitch,roll,lift);gl.uniform2f(scale,24*unit/W,24*unit/H);gl.drawArrays(gl.TRIANGLES,0,data.length/9);}};
 } catch(error) {dispose();throw error;}
}


