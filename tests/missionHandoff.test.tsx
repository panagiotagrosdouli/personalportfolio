import {afterEach,describe,it,expect} from "vitest";
import {render,screen,cleanup} from "@testing-library/react";
import {MissionHandoff} from "../components/portfolio/MissionHandoff";
afterEach(cleanup);
describe("mission handoff captions",()=>{
 it("shows a real accepted prior count",()=>{
  render(<MissionHandoff kind="ground" priorCells={2059} hasSurvey={true}/>);
  expect(screen.getByText("2,059 registered prior cells")).toBeTruthy();
 });
 it("does not claim a transfer when no prior was accepted",()=>{
  render(<MissionHandoff kind="ground" priorCells={0} hasSurvey={true}/>);
  expect(screen.getByText("Survey retained · independent SLAM")).toBeTruthy();
 });
 it("distinguishes candidate motion from hold",()=>{
  const {rerender}=render(<MissionHandoff kind="humanoid" scans={270} candidate={false}/>);
  expect(screen.getByText("No authorized approach · hold")).toBeTruthy();
  rerender(<MissionHandoff kind="humanoid" scans={270} candidate={true}/>);
  expect(screen.getByText("270 ground scans · candidate corridor")).toBeTruthy();
 });
});
