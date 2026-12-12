import {expect,it} from "vitest";
import {forecastExample,SCENARIOS} from "../lib/trajectoryDemo";
import {metricPlot} from "../lib/metricPlot";
it("fits all generated history, forecasts, reference points and uncertainty discs at equal metric scale",()=>{
 for(const scenario of SCENARIOS)for(let horizon=1;horizon<=4;horizon+=.25)for(const noise of [0,.25,.6]){
  const r=forecastExample(scenario,horizon,noise),p=metricPlot(r.history,r.prediction,r.truth,r.sigma);
  expect(p.x(1)-p.x(0)).toBeCloseTo(p.y(0)-p.y(1),10);
  expect(p.scale).toBeGreaterThan(0);
  for(const [point,radius] of [...r.history.map(v=>[v,0] as const),...r.truth.map(v=>[v,0] as const),...r.prediction.map((v,i)=>[v,r.sigma[i]] as const)]){
   expect(p.x(point.x-radius)).toBeGreaterThan(p.left);
   expect(p.x(point.x+radius)).toBeLessThan(p.right);
   expect(p.y(point.y+radius)).toBeGreaterThan(p.top);
   expect(p.y(point.y-radius)).toBeLessThan(p.bottom);
  }
  expect(p.xTicks.length).toBeLessThan(30);expect(p.yTicks.length).toBeLessThan(30);
 }
});
it("rejects invalid uncertainty bounds",()=>{
 expect(()=>metricPlot([],[{x:1,y:0}],[],[-1])).toThrow();
 expect(()=>metricPlot([],[{x:1,y:NaN}],[],[0])).toThrow();
});
