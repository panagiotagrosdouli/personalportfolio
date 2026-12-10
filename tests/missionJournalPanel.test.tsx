import {afterEach,describe,it,expect,vi} from "vitest";
import {render,screen,fireEvent,cleanup} from "@testing-library/react";
import {MissionJournalPanel} from "../components/portfolio/MissionJournalPanel";
import {closeJournal,createJournal} from "../lib/missionJournal";
afterEach(()=>cleanup());
describe("non-obstructive replay after mission exit",()=>{
 it("keeps a retained mission record inline and permits replay without a floating overlay",()=>{
  const now="2026-12-10T00:00:00Z";
  const journal=closeJournal(createJournal("session","flight",now),"skip",now);
  const onReplay=vi.fn();
  window.addEventListener("pg-replay-intro",onReplay);
  try{
   const {container}=render(<MissionJournalPanel journals={[journal]}/>);
   const aside=container.querySelector("aside");
   expect(aside).not.toBeNull();
   expect(aside!.style.position).toBe("relative");
   fireEvent.click(screen.getByRole("button",{name:/Mission record/}));
   fireEvent.click(screen.getByRole("button",{name:"Replay simulation"}));
   expect(onReplay).toHaveBeenCalledTimes(1);
  }finally{window.removeEventListener("pg-replay-intro",onReplay);}
 });
});
