import {describe,it,expect,vi} from "vitest";
import {DisplayGpuBackpressure,type GpuFenceContext} from "../lib/displayGpuBackpressure";
function context(){
 const sync={} as WebGLSync;
 const gl={SYNC_GPU_COMMANDS_COMPLETE:37143,ALREADY_SIGNALED:37146,CONDITION_SATISFIED:37148,TIMEOUT_EXPIRED:37147,WAIT_FAILED:37149,
 fenceSync:vi.fn(()=>sync),clientWaitSync:vi.fn(()=>37147),deleteSync:vi.fn(),flush:vi.fn()};
 return {gl,sync,queue:new DisplayGpuBackpressure(gl as GpuFenceContext)};
}
describe("bounded display GPU queue",()=>{
 it("allows only one submission and polls without blocking",()=>{
  const {gl,sync,queue}=context();
  queue.submit(100);queue.submit(110);
  expect(gl.fenceSync).toHaveBeenCalledTimes(1);
  expect(queue.ready(200)).toBe(false);expect(gl.clientWaitSync).toHaveBeenCalledWith(sync,0,0);
  expect(queue.skipped).toBe(1);
  gl.clientWaitSync.mockReturnValue(gl.CONDITION_SATISFIED);
  expect(queue.ready(280)).toBe(true);expect(queue.lastWaitMs).toBe(180);
  expect(gl.deleteSync).toHaveBeenCalledTimes(1);expect(queue.completed).toBe(1);
  queue.submit(300);expect(gl.fenceSync).toHaveBeenCalledTimes(2);
  queue.dispose();expect(gl.deleteSync).toHaveBeenCalledTimes(2);
 });
 it("falls back on timeout or a failed wait, never deadlocking",()=>{
  const {gl,queue}=context();queue.submit(10);
  expect(queue.ready(1510)).toBe(true);expect(queue.status).toBe("unavailable");
  queue.submit(1600);expect(gl.fenceSync).toHaveBeenCalledTimes(1);
  const next=context();next.queue.submit(0);next.gl.clientWaitSync.mockReturnValue(next.gl.WAIT_FAILED);
  expect(next.queue.ready(5)).toBe(true);expect(next.queue.status).toBe("unavailable");
 });
 it("clears the outstanding fence when leaving automatic mode",()=>{
  const {gl,queue}=context();queue.submit(0);queue.clear();
  expect(queue.status).toBe("idle");expect(queue.ready(10)).toBe(true);
  expect(gl.deleteSync).toHaveBeenCalledTimes(1);
 });
});
