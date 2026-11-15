/* Refined reference-driven RX-78 head. Solid beveled pieces and smooth normals. */
(function(root){
const meshes=[];
const C={white:'#e8eef0',bright:'#f9faf8',gray:'#b9c4ca',dark:'#242b2f',red:'#d90b24',redDark:'#9b1020',gold:'#fbc731'};
const norm=n=>{const d=Math.hypot(...n)||1;return n.map(x=>x/d);};
function rounded(poly,r){let area=0;for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length];area+=a[0]*b[1]-b[0]*a[1];}if(area<0)poly=poly.slice().reverse();const out=[];for(let i=0;i<poly.length;i++){const p=poly[(i+poly.length-1)%poly.length],a=poly[i],n=poly[(i+1)%poly.length];const d1=Math.hypot(p[0]-a[0],p[1]-a[1]),d2=Math.hypot(n[0]-a[0],n[1]-a[1]);const q=Math.min(r,d1*.24,d2*.24);const start=a.map((x,j)=>x+(p[j]-x)*q/d1),end=a.map((x,j)=>x+(n[j]-x)*q/d2);for(let j=0;j<=3;j++){let t=j/3;out.push(a.map((x,k)=>(1-t)**2*start[k]+2*(1-t)*t*x+t*t*end[k]));}}return out;}
function piece(name,poly,front,back,color,bevel=.025,radius=.035){
 const p=rounded(poly,radius),n=p.length,c=p.reduce((s,v)=>s.map((x,j)=>x+v[j]/n),[0,0]);
 const vertices=[],normals=[],faces=[];const b=Math.min(bevel,(front-back)*.4);
 for(let ring=0;ring<4;ring++){for(let i=0;i<n;i++){const a=p[i],prev=p[(i+n-1)%n],next=p[(i+1)%n];const outward=norm([next[1]-prev[1],prev[0]-next[0],0]);const inset=(ring===0||ring===3)?b:0;const z=[front,front-b,back+b,back][ring];vertices.push([a[0]-outward[0]*inset,a[1]-outward[1]*inset,z]);normals.push(ring===0?[0,0,1]:ring===3?[0,0,-1]:norm([outward[0],outward[1],ring===1?.3:-.3]));}}
 faces.push(Array.from({length:n},(_,i)=>i));faces.push(Array.from({length:n},(_,i)=>4*n-1-i));
 for(let ring=0;ring<3;ring++)for(let i=0;i<n;i++){const j=(i+1)%n;faces.push([ring*n+i,(ring+1)*n+i,(ring+1)*n+j,ring*n+j]);}
 meshes.push({name,vertices,normals,faces,color});return meshes.at(-1);
}
function box(name,x,y,z,w,h,d,color,b=.025,r=.035){return piece(name,[[x-w/2,y-h/2],[x+w/2,y-h/2],[x+w/2,y+h/2],[x-w/2,y+h/2]],z+d/2,z-d/2,color,b,r);}
function ellipsoid(name,c,r,color,seg=48,rings=24){const vertices=[],normals=[],faces=[];for(let j=0;j<=rings;j++){const t=Math.PI*j/rings;for(let i=0;i<seg;i++){const a=2*Math.PI*i/seg,s=[Math.sin(t)*Math.cos(a),Math.cos(t),Math.sin(t)*Math.sin(a)];vertices.push(s.map((x,k)=>c[k]+x*r[k]));normals.push(norm(s.map((x,k)=>x/r[k])));}}for(let j=0;j<rings;j++)for(let i=0;i<seg;i++){const a=j*seg+i,b=j*seg+(i+1)%seg;faces.push([a,a+seg,b+seg,b]);}meshes.push({name,vertices,normals,faces,color});}
function disc(name,x,y,z,r,d,color){const p=[];for(let i=0;i<24;i++){const a=i*Math.PI/12;p.push([x+r*Math.cos(a),y+r*Math.sin(a)]);}return piece(name,p,z+d/2,z-d/2,color,.012,.008);}
// Thin open helmet shell: separate exterior/interior surfaces, with a real open underside.
function helmetShell(){
 const seg=80,rings=32,outer=[],inner=[],on=[],inn=[],faces=[],inside=[];
 for(let j=0;j<=rings;j++)for(let i=0;i<=seg;i++){
  const a=2*Math.PI*i/seg,front=Math.max(0,Math.cos(a)),limit=2.23-1.28*Math.pow(front,3),t=.008+(limit-.008)*j/rings;
  const u=[Math.sin(t)*Math.sin(a),Math.cos(t),Math.sin(t)*Math.cos(a)];
  const radii=[1.12,1.22,1.06],center=[0,.10,-.21];
  outer.push(u.map((v,k)=>center[k]+v*radii[k]));inner.push(u.map((v,k)=>center[k]+v*(radii[k]-.075)));
  const n=norm(u.map((v,k)=>v/radii[k]));on.push(n);inn.push(n.map(v=>-v));
 }
 for(let j=0;j<rings;j++)for(let i=0;i<seg;i++){let a=j*(seg+1)+i,b=a+1,c=a+seg+2,d=a+seg+1;faces.push([a,b,c,d]);inside.push([d,c,b,a]);}
 meshes.push({name:'Hollow helmet exterior',vertices:outer,normals:on,faces,color:C.white});
 meshes.push({name:'Hollow helmet interior',vertices:inner,normals:inn,faces:inside,color:'#657179'});
 const vertices=[],normals=[],rim=[];
 for(let i=0;i<=seg;i++){const n=rings*(seg+1)+i;vertices.push(outer[n],inner[n]);normals.push(norm([on[n][0]*.3,-1,on[n][2]*.3]),norm([on[n][0]*.3,-1,on[n][2]*.3]));if(i<seg)rim.push([2*i,2*i+1,2*i+3,2*i+2]);}
 meshes.push({name:'Visible thin helmet rim',vertices,normals,faces:rim,color:C.gray});
}
helmetShell();
// Conforming rear stripe stays outside the shell, keeping the cavity unobstructed.
{
 const vertices=[],normals=[],faces=[];
 for(let j=0;j<=20;j++)for(let i=0;i<=4;i++){
  const y=-.32+j*.061,x=-.12+i*.06,z=-.21-1.06*Math.sqrt(Math.max(.01,1-((y-.10)/1.22)**2-(x/1.12)**2))-.028;
  vertices.push([x,y,z]);normals.push(norm([x,y-.1,z+.21]));
 }
 for(let j=0;j<20;j++)for(let i=0;i<4;i++){const a=j*5+i;faces.push([a,a+5,a+6,a+1]);}
 meshes.push({name:'Conforming rear spine',vertices,normals,faces,color:C.bright});
}
box('Rear sensor',0,.67,-1.18,.16,.14,.04,C.redDark,.006,.02);
for(const s of [-1,1]){
 piece('Ear housing '+s,[[s*.84,.50],[s*1.08,.31],[s*1.12,-.76],[s*.99,-1.01],[s*.82,-.98]],.63,-.79,C.white,.045,.085);
 piece('Helmet cheek '+s,[[s*.65,.31],[s*.91,.39],[s*.99,.19],[s*.95,-.96],[s*.82,-1.05],[s*.64,-.95]],.91,.35,C.white,.042,.07);
 piece('Vent guard '+s,[[s*.99,.39],[s*1.10,.25],[s*1.13,-.78],[s*1.04,-.96],[s*.98,-.92]],.73,.41,C.bright,.024,.045);
 // Recessed ventilation grooves, restrained width and thinner white ribs.
 for(let i=0;i<5;i++)box('Recessed ear vent '+s+' '+i,s*1.053,.20-i*.216,.748,.102,.147,.018,C.dark,.006,.014);
 // Circular yellow hinge almost flush with helmet.
 disc('Antenna hinge '+s,s*.665,.57,.65,.112,.055,C.gold);
 disc('Hinge screw '+s,s*.665,.57,.69,.044,.025,C.dark);
}
// Reference-like compact visor with narrow amber eyes and a continuous brow.
piece('Visor red surround',[[-.71,.12],[0,.24],[.71,.12],[.63,-.27],[0,-.34],[-.63,-.27]],.88,.64,C.redDark,.025,.03);
piece('Visor inset',[[-.70,.095],[0,.18],[.70,.095],[.60,-.20],[0,-.26],[-.60,-.20]],.92,.86,C.dark,.012,.022);
for(const s of [-1,1]){
 piece('Amber eye '+s,[[s*.08,-.025],[s*.655,.075],[s*.558,-.092],[s*.22,-.13]],.962,.924,C.gold,.013,.018);
 piece('Red eye rim '+s,[[s*.075,-.19],[s*.60,-.12],[s*.628,-.20],[s*.23,-.32]],.957,.885,C.red,.018,.024);
}
piece('Continuous white brow',[[-.82,.22],[-.64,.39],[0,.61],[.64,.39],[.82,.22],[.60,.06],[0,.005],[-.60,.06]],1.015,.79,C.bright,.035,.075);
// Rounded mask surface: the center projects subtly forward, with smooth normals.
const outline=rounded([[-.47,-.30],[0,-.185],[.47,-.30],[.38,-.76],[.20,-.94],[0,-1.015],[-.20,-.94],[-.38,-.76]],.07);
const maskVertices=[[0,-.58,1.11]],maskNormals=[[0,0,1]],maskFaces=[];
for(const [x,y]of outline){maskVertices.push([x,y,.99+.10*(1-Math.abs(x)/.5)]);maskNormals.push(norm([x*1.4,(y+.57)*.3,1]));}
for(let i=0;i<outline.length;i++)maskFaces.push([0,i+1,(i+1)%outline.length+1]);
meshes.push({name:'Sculpted curved face mask',vertices:maskVertices,normals:maskNormals,faces:maskFaces,color:C.white});
piece('Mask depth',[[-.47,-.30],[0,-.185],[.47,-.30],[.38,-.76],[0,-1.015],[-.38,-.76]],.988,.75,C.gray,.025,.06);
for(const s of [-1,1])piece('Mask edge armor '+s,[[s*.50,-.28],[s*.65,-.22],[s*.59,-.72],[s*.35,-.91]],.90,.62,C.gray,.024,.05);
for(let i=0;i<3;i++){const y=-.435-i*.105;for(const s of[-1,1])piece('Mouth groove '+i+' '+s,[[0,y+.018],[s*.105,y-.010],[s*.105,y-.035],[0,y-.008]],1.118,1.105,C.dark,.004,.006);}
piece('Rounded red chin',[[-.10,-.73],[.10,-.73],[.15,-1.085],[.105,-1.17],[-.105,-1.17],[-.15,-1.085]],1.18,.85,C.red,.045,.07);
// Crown cap and tall inset red sensor.
piece('Crown sensor housing',[[-.235,.69],[-.19,1.46],[-.15,1.53],[.15,1.53],[.19,1.46],[.235,.69]],.61,-.31,C.white,.038,.045);
piece('Forehead sensor dark frame',[[-.153,.91],[-.117,1.26],[.117,1.26],[.153,.91]],.658,.61,C.dark,.008,.012);
piece('Forehead red sensor',[[-.115,.94],[-.09,1.235],[.09,1.235],[.115,.94]],.671,.658,C.redDark,.005,.01);
// Antenna tips now align with the crown as in the supplied toy photograph.
for(const s of [-1,1])piece('White V-fin '+s,[[s*.10,.50],[s*.28,.32],[s*1.66,1.47],[s*1.69,1.55],[s*1.61,1.54]],.84,.69,C.bright,.018,.014);
const crest=piece('Sculpted red forehead crest',[[-.14,.91],[.14,.91],[.26,.39],[.10,.18],[0,.095],[-.10,.18],[-.26,.39]],1.10,.88,C.red,.026,.045);
const frontRing=crest.faces.shift(),center=crest.vertices.length;
crest.vertices.push([0,.46,1.215]);crest.normals.push(norm([0,.12,1]));
for(const i of frontRing)crest.normals[i]=norm([crest.vertices[i][0]*2.7,.06,1]);
for(let i=0;i<frontRing.length;i++)crest.faces.push([center,frontRing[i],frontRing[(i+1)%frontRing.length]]);
root.RX78={meshes};
})(typeof window!=='undefined'?window:globalThis);
