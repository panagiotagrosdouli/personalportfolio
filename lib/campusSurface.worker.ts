import {createCampusSurfaceData,createDisplayGrass} from "./campusSurfaceData";
self.onmessage=()=>{
 const start=performance.now();
 const data=createCampusSurfaceData();
 const displayGrass=createDisplayGrass(data[2].color);
 const buffers=[...data.flatMap(d=>[d.color.buffer,d.height.buffer,d.roughness.buffer]),displayGrass.buffer];
 self.postMessage({data,displayGrass,computeMs:performance.now()-start},{transfer:buffers});
};
