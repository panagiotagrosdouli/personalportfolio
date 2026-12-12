/** Render-independent guidance clock. The physical solver integrates two
 * fixed 120 Hz substeps per 60 Hz command. A fractional remainder is kept
 * within a visible session, never replayed across pause/manual transitions. */
export const SURVEY_CONTROL_STEP=1/60;
export class FixedSurveyClock {
 private pending=0;
 advance(elapsedSeconds:number){
  if(!Number.isFinite(elapsedSeconds)||elapsedSeconds<=0)return 0;
  this.pending+=elapsedSeconds;
  const ticks=Math.floor((this.pending+1e-10)/SURVEY_CONTROL_STEP);
  this.pending=Math.max(0,this.pending-ticks*SURVEY_CONTROL_STEP);
  return ticks;
 }
 reset(){this.pending=0;}
 get remainder(){return this.pending;}
}

/** Wall time covers visible autonomous control only. Keep the requested
 * simulated duration separate from time accepted by the bounded solver. */
export class SurveyPacing {
 wallSeconds=0;
 requestedSeconds=0;
 admittedSeconds=0;
 record(wall:number,scale:number,admitted:number){
  if(![wall,scale,admitted].every(Number.isFinite)||wall<=0||scale<0||admitted<0)return;
  this.wallSeconds+=wall;
  this.requestedSeconds+=wall*scale;
  this.admittedSeconds+=admitted;
 }
 get slowdownSeconds(){return Math.max(0,this.requestedSeconds-this.admittedSeconds);}
 effectiveScale(integratedSeconds:number){return this.wallSeconds>0?integratedSeconds/this.wallSeconds:0;}
}
