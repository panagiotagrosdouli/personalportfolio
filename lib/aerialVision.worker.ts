import {trackImageTranslation,type GrayFrame,type FlowResult} from "./aerialOpticalFlow";
export type AerialVisionRequest={id:number;previous:GrayFrame;current:GrayFrame;predictedX:number;predictedY:number};
export type AerialVisionResponse={id:number;flow?:FlowResult;computeMs:number;failed?:boolean};
self.onmessage=(event:MessageEvent<AerialVisionRequest>)=>{
 const r=event.data,start=performance.now();
 try{const flow=trackImageTranslation(r.previous,r.current,r.predictedX,r.predictedY,true);self.postMessage({id:r.id,flow,computeMs:performance.now()-start} satisfies AerialVisionResponse);}
 catch{self.postMessage({id:r.id,computeMs:performance.now()-start,failed:true} satisfies AerialVisionResponse);}
};
