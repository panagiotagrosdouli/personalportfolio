import {describe,it,expect,vi} from "vitest";
import {DisplayGpuTimer} from "../lib/displayGpuTimer";
function fixture(supported=true){
 let ready=false,disjoint=false;
 const query={},gl={QUERY_RESULT_AVAILABLE:1,QUERY_RESULT:2,CURRENT_QUERY:3,getExtension:()=>supported?{TIME_ELAPSED_EXT:4,GPU_DISJOINT_EXT:5}:null,getParameter:()=>disjoint,getQuery:()=>null,createQuery:vi.fn(()=>query),beginQuery:vi.fn(),endQuery:vi.fn(),deleteQuery:vi.fn(),getQueryParameter:vi.fn((_query:unknown,key:number)=>key===1?ready:12_000_000)};
 return {gl,timer:new DisplayGpuTimer(gl as unknown as WebGL2RenderingContext),ready:()=>{ready=true;},disjoint:()=>{disjoint=true;}};
}
describe("nonblocking display GPU telemetry",()=>{
 it("never fetches a result until availability and distinguishes measured cost",()=>{
  const f=fixture();f.timer.begin();f.timer.end();expect(f.gl.beginQuery).toHaveBeenCalledOnce();
  for(let i=0;i<7;i++){f.timer.begin();f.timer.end();}
  expect(f.gl.getQueryParameter).toHaveBeenCalledWith(expect.anything(),1);
  expect(f.gl.getQueryParameter).not.toHaveBeenCalledWith(expect.anything(),2);
  f.ready();for(let i=0;i<8;i++){f.timer.begin();f.timer.end();}
  expect(f.timer.report()).toEqual({status:"measured",milliseconds:12,samples:1});
  expect(f.gl.deleteQuery).toHaveBeenCalledOnce();
 });
 it("retains missingness on unsupported or disjoint GPU clocks",()=>{
  const unsupported=fixture(false);unsupported.timer.begin();expect(unsupported.timer.report()).toMatchObject({status:"unavailable",milliseconds:null});
  const f=fixture();f.timer.begin();f.timer.end();f.ready();f.disjoint();
  for(let i=0;i<7;i++){f.timer.begin();f.timer.end();}
  expect(f.timer.report()).toMatchObject({status:"waiting",milliseconds:null,samples:0});
  expect(f.gl.getQueryParameter).not.toHaveBeenCalledWith(expect.anything(),2);
 });
});

it("discards a disjoint pending query before availability and never reads its result",()=>{
 const f=fixture();f.timer.begin();f.timer.end();f.disjoint();
 for(let i=0;i<7;i++){f.timer.begin();f.timer.end();}
 expect(f.gl.deleteQuery).toHaveBeenCalledOnce();
 expect(f.gl.getQueryParameter).not.toHaveBeenCalledWith(expect.anything(),2);
 f.ready();for(let i=0;i<8;i++){f.timer.begin();f.timer.end();}
 expect(f.timer.report()).toEqual({status:"waiting",milliseconds:null,samples:0});
});
it("invalidates the latest measurement on disjoint even without a pending query",()=>{
 const f=fixture();f.timer.begin();f.timer.end();f.ready();
 for(let i=0;i<7;i++){f.timer.begin();f.timer.end();}
 expect(f.timer.report()).toMatchObject({status:"measured",milliseconds:12,samples:1});
 f.disjoint();for(let i=0;i<8;i++){f.timer.begin();f.timer.end();}
 expect(f.timer.report()).toEqual({status:"waiting",milliseconds:null,samples:1});
});
