import { meshes } from './geometry.js';
const normalize=v=>{const d=Math.hypot(...v)||1;return v.map(x=>x/d);};
const key=normalize([-.5,.7,1]),fill=normalize([.8,.1,.5]),half=normalize([key[0],key[1],key[2]+1]);
function rotate(p,yaw,pitch,roll=0){const x=p[0]*Math.cos(yaw)+p[2]*Math.sin(yaw),z=-p[0]*Math.sin(yaw)+p[2]*Math.cos(yaw),y=p[1]*Math.cos(pitch)-z*Math.sin(pitch),zz=p[1]*Math.sin(pitch)+z*Math.cos(pitch);return[x*Math.cos(roll)-y*Math.sin(roll),x*Math.sin(roll)+y*Math.cos(roll),zz];}
function light(n,rgb){const d=Math.max(0,n.reduce((a,x,i)=>a+x*key[i],0)),f=Math.max(0,n.reduce((a,x,i)=>a+x*fill[i],0)),h=Math.max(0,n.reduce((a,x,i)=>a+x*half[i],0));const shade=.56+.35*d+.08*f,spec=.13*Math.pow(h,36);return rgb.map(x=>Math.min(255,x*shade+255*spec));}
export function createSoftwareRenderer(canvas) {
 const ctx = canvas.getContext('2d');
 if (!ctx) throw new Error('Canvas tidak tersedia');
 let cache=null;
function draw(ctx,width,height,yaw=0,pitch=0,pose={}){
 const W=ctx.canvas.width,H=ctx.canvas.height;if(!W||!H)return;
 if(!cache||cache.w!==W||cache.h!==H)cache={w:W,h:H,img:ctx.createImageData(W,H),depth:new Float32Array(W*H)};
 const img=cache.img,buf=img.data,depth=cache.depth;buf.fill(0);depth.fill(-Infinity);
 const unit=Math.min(W/4.15,H/3.6),camera=12,roll=pose.roll||0,lift=pose.lift||0;
 for(const mesh of meshes){
 const verts=mesh.vertices.map(p=>{const v=rotate([p[0],p[1]-.18,p[2]],yaw,pitch,roll);v[1]+=lift;return v;});
 const normals=mesh.normals.map(n=>normalize(rotate(n,yaw,pitch,roll)));
 const rgb=mesh.color.match(/\w\w/g).map(x=>parseInt(x,16));
 const vertexColors=normals.map(n=>light(n,rgb));
 const projected=verts.map((p,i)=>{const inv=1/(camera-p[2]);return [W/2+p[0]*unit*camera*inv,H/2-p[1]*unit*camera*inv,inv,...vertexColors[i]];});
 for(const face of mesh.faces){
  const ps=face.map(i=>verts[i]);const a=ps[0],b=ps[1],c=ps[2],u=b.map((x,i)=>x-a[i]),v=c.map((x,i)=>x-a[i]);let n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];if(Math.hypot(...n)<1e-9)continue;
  const average=face.reduce((s,i)=>s.map((x,k)=>x+normals[i][k]),[0,0,0]);if(n.reduce((s,x,i)=>s+x*average[i],0)<0)n=n.map(x=>-x);
  if(n[0]*-a[0]+n[1]*-a[1]+n[2]*(camera-a[2])<=0)continue;
  for(let j=1;j<face.length-1;j++){
   const A=projected[face[0]],B=projected[face[j]],C=projected[face[j+1]],den=(B[1]-C[1])*(A[0]-C[0])+(C[0]-B[0])*(A[1]-C[1]);if(Math.abs(den)<1e-9)continue;
   const x0=Math.max(0,Math.floor(Math.min(A[0],B[0],C[0]))),x1=Math.min(W-1,Math.ceil(Math.max(A[0],B[0],C[0]))),y0=Math.max(0,Math.floor(Math.min(A[1],B[1],C[1]))),y1=Math.min(H-1,Math.ceil(Math.max(A[1],B[1],C[1])));
   const dax=(B[1]-C[1])/den,day=(C[0]-B[0])/den,dbx=(C[1]-A[1])/den,dby=(A[0]-C[0])/den;
   for(let y=y0;y<=y1;y++){let wa=dax*(x0+.5-C[0])+day*(y+.5-C[1]),wb=dbx*(x0+.5-C[0])+dby*(y+.5-C[1]);for(let x=x0;x<=x1;x++,wa+=dax,wb+=dbx){const wc=1-wa-wb;if(wa<-.00001||wb<-.00001||wc<-.00001)continue;const z=wa*A[2]+wb*B[2]+wc*C[2],idx=y*W+x;if(z<=depth[idx])continue;depth[idx]=z;const k=idx*4;buf[k]=wa*A[3]+wb*B[3]+wc*C[3];buf[k+1]=wa*A[4]+wb*B[4]+wc*C[4];buf[k+2]=wa*A[5]+wb*B[5]+wc*C[5];buf[k+3]=255;}}
  }
 }
 }ctx.putImageData(img,0,0);
}
return { gpu: false, draw: (yaw, pitch, pose) => draw(ctx, canvas.width, canvas.height, yaw, pitch, pose), dispose() { cache = null; } };
}

