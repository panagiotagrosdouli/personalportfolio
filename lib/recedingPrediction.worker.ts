import {CALIBRATED_UNCERTAINTY_MARGIN,runNavigationStudy,summarizeNavigation} from "./recedingPrediction";
self.onmessage=()=>{try{const rows=runNavigationStudy(CALIBRATED_UNCERTAINTY_MARGIN);self.postMessage({rows,summary:summarizeNavigation(rows)});}catch(error){self.postMessage({error:String(error)});}};
