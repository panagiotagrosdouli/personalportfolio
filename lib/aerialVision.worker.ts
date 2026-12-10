import {trackImageTranslationMultiscale,type GrayFrame,type FlowResult} from "./aerialOpticalFlow";
import {estimateDepthTranslation,type DepthTranslation} from "./rgbdTranslation";
export type AerialVisionRequest={id:number;previous:GrayFrame;current:GrayFrame;predictedX:number;predictedY:number;previousDepth?:Float32Array;currentDepth?:Float32Array;focalPixels?:number};
export type AerialVisionResponse={id:number;flow?:FlowResult;translation?:DepthTranslation;computeMs:number;failed?:boolean};
self.onmessage=(event:MessageEvent<AerialVisionRequest>)=>{
 const r=event.data,start=performance.now();
 try{const flow=trackImageTranslationMultiscale(r.previous,r.current,r.predictedX,r.predictedY);const translation=flow?.features&&r.previousDepth&&r.currentDepth&&r.focalPixels!==undefined?estimateDepthTranslation(r.previousDepth,r.currentDepth,r.current.width,r.current.height,r.focalPixels,flow.features):undefined;self.postMessage({id:r.id,flow,translation,computeMs:performance.now()-start} satisfies AerialVisionResponse);}
 catch{self.postMessage({id:r.id,computeMs:performance.now()-start,failed:true} satisfies AerialVisionResponse);}
};
