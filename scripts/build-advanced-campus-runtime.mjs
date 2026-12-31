// Offline, dependency-free runtime GLB generator. See the pinned compact plan and the
// independent Shapely authoring pipeline for geometry provenance.
import {readFileSync,writeFileSync,mkdirSync} from "node:fs";
import {dirname} from "node:path";
function buildAdvancedGlb(plan){
 const palette={"Plaster":[[240,240,236],.86,0],"Glazing":[[81,121,145],.23,.20],"Aluminium":[[187,200,205],.44,.35],"Reveal":[[167,174,172],.82,0],"Roof":[[153,174,185],.63,.25],"Plinth":[[178,182,174],.94,0],"Connector green":[[60,114,100],.69,.2],"Ground":[[133,150,116],.98,0],"Paving":[[197,196,185],.92,0],"Asphalt":[[91,98,101],.96,0]};
 const batches=Object.fromEntries(Object.keys(palette).map(k=>[k,[]])); let windows=0;
 const sub=(a,b)=>a.map((v,i)=>v-b[i]);const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
 const tri=(mat,a,b,c)=>{const n=cross(sub(b,a),sub(c,a)),l=Math.hypot(...n);if(l>1e-9)batches[mat].push([a,b,c,n.map(v=>v/l)]);};
 const quad=(mat,a,b,c,d)=>{tri(mat,a,b,c);tri(mat,a,c,d);};
 for(const [mat,faces] of Object.entries(plan.static))for(const face of faces)tri(mat,...face.map(i=>plan.v[i]));
 for(const [ai,bi,bottom,top,connector,exterior] of plan.walls){
  const a=plan.v[ai],b=plan.v[bi],dx=b[0]-a[0],dz=b[2]-a[2],L=Math.hypot(dx,dz);if(L<1e-5)continue;
  const tx=dx/L,tz=dz/L;
  // Outward direction of CCW map-coordinate ring, transformed to +Z south.
  const p=(u,y,o=0)=>[a[0]+tx*u-tz*o,y,a[2]+tz*u+tx*o];
  const face=(mat,u0,u1,y0,y1,o=0)=>{if(u1-u0>1e-5&&y1-y0>1e-5)quad(mat,p(u0,y0,o),p(u1,y0,o),p(u1,y1,o),p(u0,y1,o));};
  const holes=[];
  if(exterior&&L>=2.8){
   const count=Math.max(1,Math.ceil(L/(connector?2.3:11))),pitch=L/count;
   const rows=connector?[[4.85,1.67,.66]]:[[1.52,1.08,.51],[4.65,.96,.85],[7.45,.96,.85]];
   for(const [cy,h,fill] of rows)for(let j=0;j<count;j++){const w=Math.min(10,pitch*fill),u=(j+.5)*pitch;if(w>.55)holes.push([u-w/2,u+w/2,cy-h/2,cy+h/2]);}
  }
  const xs=[...new Set([0,L,...holes.flatMap(h=>h.slice(0,2))])].sort((a,b)=>a-b),ys=[...new Set([bottom,top,...holes.flatMap(h=>h.slice(2))])].sort((a,b)=>a-b);
  for(let i=1;i<xs.length;i++)for(let j=1;j<ys.length;j++){const u=(xs[i-1]+xs[i])/2,y=(ys[j-1]+ys[j])/2;if(!holes.some(([u0,u1,y0,y1])=>u0<u&&u<u1&&y0<y&&y<y1))face("Plaster",xs[i-1],xs[i],ys[j-1],ys[j]);}
  for(const [u0,u1,y0,y1] of holes){
   windows++;const depth=.18,bar=.045;
   for(const [q0,q1] of [[[u0,y0],[u1,y0]],[[u1,y0],[u1,y1]],[[u1,y1],[u0,y1]],[[u0,y1],[u0,y0]]])quad("Reveal",p(...q0),p(...q1),p(...q1,-depth),p(...q0,-depth));
   face("Glazing",u0,u1,y0,y1,-depth);
   for(const x of [u0,u1])face("Aluminium",Math.max(u0,x-bar/2),Math.min(u1,x+bar/2),y0,y1,-depth+.012);
   for(const y of [y0,y1])face("Aluminium",u0,u1,Math.max(y0,y-bar/2),Math.min(y1,y+bar/2),-depth+.012);
   const panes=Math.max(1,Math.round((u1-u0)/(connector?.60:.75)));
   for(let j=1;j<panes;j++){const x=u0+j*(u1-u0)/panes;face("Aluminium",x-bar/2,x+bar/2,y0,y1,-depth+.012);}
  }
  if(!connector)face("Plinth",0,L,bottom,bottom+.17,.006);
  face(connector?"Connector green":"Aluminium",0,L,top-.10,top,.008);
 }
 for(const [x,north] of plan.supports){
  const ring=Array.from({length:16},(_,i)=>[x+.13*Math.cos(i*Math.PI/8),0,-north-.13*Math.sin(i*Math.PI/8)]);
  const top=ring.map(p=>[p[0],3.3,p[2]]);
  for(let i=0;i<16;i++){const j=(i+1)%16;quad("Connector green",ring[i],ring[j],top[j],top[i]);}
  for(let i=1;i<15;i++)tri("Connector green",top[0],top[i],top[i+1]);
 }
 const doc={asset:{version:"2.0",generator:"DUTH independent campus compact-plan exporter"},scene:0,scenes:[{nodes:[0]}],nodes:[{name:"Campus site",children:[1]},{name:"Architecture",children:[]}],materials:[],meshes:[],accessors:[],bufferViews:[],buffers:[]};
 const chunks=[];let offset=0,triangles=0;
 function addBuffer(values,kind,target,min,max){
  const bytes=new Uint8Array(values.length*(kind===5123?2:4)),view=new DataView(bytes.buffer);
  values.forEach((v,i)=>{if(kind===5126)view.setFloat32(i*4,v,true);else if(kind===5123)view.setUint16(i*2,v,true);else view.setUint32(i*4,v,true);});
  const idx=doc.bufferViews.length;doc.bufferViews.push({buffer:0,byteOffset:offset,byteLength:bytes.length,target});chunks.push(bytes);offset+=bytes.length;
  const padding=(4-offset%4)%4;if(padding){chunks.push(new Uint8Array(padding));offset+=padding;}
  const a={bufferView:idx,componentType:kind,count:target===34962?values.length/3:values.length,type:target===34962?"VEC3":"SCALAR"};
  if(min)a.min=min;if(max)a.max=max;doc.accessors.push(a);return doc.accessors.length-1;
 }
 for(const [name,faces] of Object.entries(batches)){
  if(!faces.length)continue;
  const pos=[],normal=[],indices=[],keys=new Map(),min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
  for(const [a,b,c,n] of faces)for(const p of [a,b,c]){
   const key=[...p,...n].map(v=>Math.round(v*1e6)).join(",");
   if(!keys.has(key)){keys.set(key,pos.length/3);pos.push(...p);normal.push(...n);p.forEach((v,i)=>{min[i]=Math.min(min[i],v);max[i]=Math.max(max[i],v);});}
   indices.push(keys.get(key));
  }
  const [rgb,roughness,metallic]=palette[name];
  const material=doc.materials.length;
  doc.materials.push({name,doubleSided:true,pbrMetallicRoughness:{baseColorFactor:[...rgb.map(v=>v/255),1],roughnessFactor:roughness,metallicFactor:metallic}});
  const mesh=doc.meshes.length;
  doc.meshes.push({name,primitives:[{attributes:{POSITION:addBuffer(pos,5126,34962,min,max),NORMAL:addBuffer(normal,5126,34962)},indices:addBuffer(indices,pos.length/3<65536?5123:5125,34963),material}]});
  const node=doc.nodes.length;doc.nodes.push({name,mesh});
  doc.nodes[["Ground","Asphalt","Paving"].includes(name)?0:1].children.push(node);
  triangles+=faces.length;
 }
 doc.buffers.push({byteLength:offset});
 if(windows!==274||triangles!==13936||doc.meshes.length!==10)throw Error(`Unexpected geometry: ${windows} windows, ${triangles} triangles, ${doc.meshes.length} materials`);
 const json=JSON.stringify(doc),jsonLength=Math.ceil(json.length/4)*4,bytes=new Uint8Array(28+jsonLength+offset),view=new DataView(bytes.buffer);
 view.setUint32(0,0x46546c67,true);view.setUint32(4,2,true);view.setUint32(8,bytes.length,true);view.setUint32(12,jsonLength,true);view.setUint32(16,0x4e4f534a,true);
 bytes.fill(32,20,20+jsonLength);for(let i=0;i<json.length;i++)bytes[20+i]=json.charCodeAt(i);
 view.setUint32(20+jsonLength,offset,true);view.setUint32(24+jsonLength,0x004e4942,true);let cursor=28+jsonLength;
 for(const chunk of chunks){bytes.set(chunk,cursor);cursor+=chunk.length;}
 return {bytes,report:{windows,triangles,materialBatches:doc.meshes.length,bytes:bytes.length,supports:plan.supports.length,scope:"Independent photo-informed reconstruction; not surveyed or a sensor plant."}};
}
const plan=JSON.parse(readFileSync("data/geography/duth-advanced-campus.plan.json","utf8"));
const {bytes,report}=buildAdvancedGlb(plan);
const output=process.argv[2]??"public/models/campus/duth-advanced-campus.glb";
mkdirSync(dirname(output),{recursive:true});writeFileSync(output,bytes);console.log(JSON.stringify(report));
