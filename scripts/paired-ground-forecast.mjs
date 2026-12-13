// Diagnostic only. Inputs are measured positions in the estimated map.
// Model selection sees only errors available at the time of the observation.
export function pairedForecasts(forecastObserved){
 const history=[],times=Array.from({length:9},(_,i)=>i/4);
 const axis=()=>({x:0,v:0,xx:1,xv:0,vv:1});
 const filter=[axis(),axis()];
 const losses=[0,0],windows=[.5,1.5];
 const fit=(t,w,horizons)=>forecastObserved(history.filter(p=>p.t>=t-w).map(p=>({...p,t:p.t-t})),horizons,"velocity",.12);
 function observe(p){
  const last=history.at(-1);
  if(!p||last&&p.t<=last.t)return;
  const dt=last?p.t-last.t:0;
  if(last){
   const forecasts=windows.map(w=>fit(last.t,w,[dt])?.points[0]);
   if(forecasts.every(Boolean))forecasts.forEach((f,i)=>{
    losses[i]=.9*losses[i]+.1*Math.hypot(f.x-p.x,f.y-p.y);
   });
  }
  for(const [i,z] of [p.x,p.y].entries()){
   const a=filter[i];
   if(!last)a.x=z;
   // Constant velocity with white acceleration spectral density 0.16 m²/s³.
   const q=.16,xx=a.xx+2*dt*a.xv+dt**2*a.vv+q*dt**3/3;
   const xv=a.xv+dt*a.vv+q*dt**2/2,vv=a.vv+q*dt;
   const residual=z-a.x-a.v*dt,den=xx+.12**2;
   a.x+=a.v*dt+xx*residual/den;a.v+=xv*residual/den;
   a.xx=xx*.12**2/den;a.xv=xv*.12**2/den;a.vv=vv-xv*xv/den;
  }
  history.push(p);
  while(history[0].t<p.t-2)history.shift();
 }
 function predict(now,cv){
  const last=history.at(-1);
  if(!last||now-last.t>.5||history.length<4||!cv)return;
  const ca=forecastObserved(history.map(p=>({...p,t:p.t-now})),times,"acceleration",.12);
  const adaptive=fit(now,windows[Number(losses[1]<losses[0])],times);
  if(!ca||!adaptive)return;
  const kalman=times.map(h=>({x:filter[0].x+filter[0].v*(now-last.t+h),y:filter[1].x+filter[1].v*(now-last.t+h)}));
  return {liveCV:cv.points,acceleration:ca.points,adaptiveCV:adaptive.points,kalman};
 }
 return {observe,predict};
}
