import {runNavigationStudy,summarizeNavigation} from "./recedingPrediction";
self.onmessage=()=>{try{const rows=runNavigationStudy();self.postMessage({rows,summary:summarizeNavigation(rows)});}catch(error){self.postMessage({error:String(error)});}};
