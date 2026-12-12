import {createCampusSurfaceData} from "./campusSurfaceData";
self.onmessage=()=>{
 const start=performance.now();
 const data=createCampusSurfaceData();
 const buffers=data.flatMap(d=>[d.color.buffer,d.height.buffer,d.roughness.buffer]);
 self.postMessage({data,computeMs:performance.now()-start},{transfer:buffers});
};
