import {runResearchExperiment} from "./researchExperiment";
self.onmessage=(event:MessageEvent<number>)=>{
 try{self.postMessage({type:"result",result:runResearchExperiment(event.data)});}
 catch(error){self.postMessage({type:"error",message:error instanceof Error?error.message:"Experiment failed"});}
};
