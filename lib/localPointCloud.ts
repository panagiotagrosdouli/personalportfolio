/** Narrow preflight for COLMAP's vertex-only binary little-endian PLY.
 * No external resources or face lists. Bound the allocation before parsing. */
export function validateLocalPointCloud(buffer:ArrayBuffer){
 if(buffer.byteLength<40||buffer.byteLength>20*1024*1024)throw Error("Choose a PLY up to 20 MB");
 const sample=new TextDecoder().decode(new Uint8Array(buffer,0,Math.min(buffer.byteLength,8192)));
 const match=/^end_header\r?\n/m.exec(sample);
 if(!match)throw Error("Missing PLY header");
 const header=sample.slice(0,match.index),lines=header.trim().split(/\r?\n/);
 if(lines[0]!=="ply"||lines[1]!=="format binary_little_endian 1.0")throw Error("Use binary little-endian PLY");
 const elements=lines.filter(l=>l.startsWith("element "));
 if(elements.length!==1||!/^element vertex [0-9]+$/.test(elements[0]))throw Error("Only vertex-only point clouds are supported");
 const count=Number(elements[0].split(" ")[2]);
 if(!Number.isSafeInteger(count)||count<1||count>1_000_000)throw Error("PLY point count outside allowed range");
 const properties=lines.filter(l=>l.startsWith("property "));
 const sizes:Record<string,number>={char:1,uchar:1,int8:1,uint8:1,short:2,ushort:2,int16:2,uint16:2,int:4,uint:4,int32:4,uint32:4,float:4,float32:4,double:8,float64:8};
 const names=new Set<string>();let stride=0;
 for(const line of properties){
  const [,type,name,...extra]=line.split(/\s+/);
  if(extra.length||!sizes[type]||!name||names.has(name))throw Error("Unsupported PLY property");
  names.add(name);stride+=sizes[type];
 }
 if(!["x","y","z"].every(k=>names.has(k)))throw Error("Missing PLY positions");
 const headerBytes=new TextEncoder().encode(sample.slice(0,match.index+match[0].length)).length;
 if(headerBytes+stride*count!==buffer.byteLength)throw Error("PLY payload size mismatch");
 return count;
}
