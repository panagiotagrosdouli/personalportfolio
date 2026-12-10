import {trackImageTranslationMultiscale,type GrayFrame,type FlowResult} from "./aerialOpticalFlow";
import {trackDepthTranslation,estimateDepthTranslation,type DepthTranslation} from "./rgbdTranslation";
import type {FlightVector} from "./dronePhysics";
export type AerialVisionRequest={id:number;previous:GrayFrame;current:GrayFrame;predictedX:number;predictedY:number;previousDepth?:Float32Array;currentDepth?:Float32Array;focalPixels?:number;priorDelta?:FlightVector};
export type AerialVisionResponse={id:number;flow?:FlowResult;translation?:DepthTranslation;computeMs:number;failed?:boolean};
self.onmessage=(event:MessageEvent<AerialVisionRequest>)=>{
 const r=event.data,start=performance.now();
 try{const depthReady=r.previousDepth&&r.currentDepth&&r.focalPixels!==undefined;const metric=depthReady&&r.priorDelta?trackDepthTranslation(r.previous,r.current,r.previousDepth!,r.currentDepth!,r.focalPixels!,r.priorDelta):undefined;const flow=metric?.flow??trackImageTranslationMultiscale(r.previous,r.current,r.predictedX,r.predictedY);const translation=metric?.translation??(flow?.features&&depthReady?estimateDepthTranslation(r.previousDepth!,r.currentDepth!,r.current.width,r.current.height,r.focalPixels!,flow.features):undefined);self.postMessage({id:r.id,flow,translation,computeMs:performance.now()-start} satisfies AerialVisionResponse);}
 catch{self.postMessage({id:r.id,computeMs:performance.now()-start,failed:true} satisfies AerialVisionResponse);}
};
