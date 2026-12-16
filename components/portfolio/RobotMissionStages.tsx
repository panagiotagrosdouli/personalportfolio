import { robotMissionStages } from "../../data/robotMissionStages";

type RobotKind = (typeof robotMissionStages)[number]["id"];

/** Lightweight technical schematics, not screenshots or sensor outputs. */
function RobotSchematic({ kind }: { kind: RobotKind }) {
  return (
    <svg className="pg-robot-schematic" viewBox="0 0 160 88" aria-hidden="true" focusable="false">
      <g fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        {kind === "uav" ? <>
          <path d="M56 35 38 22m66 13 18-13M56 48 38 60m66-12 18 12" />
          <ellipse cx="38" cy="22" rx="20" ry="5"/><ellipse cx="122" cy="22" rx="20" ry="5"/>
          <ellipse cx="38" cy="60" rx="20" ry="5"/><ellipse cx="122" cy="60" rx="20" ry="5"/>
          <path d="m80 27 27 14-27 15-27-15z" fill="currentColor" fillOpacity=".13"/>
          <rect x="74" y="39" width="12" height="9" rx="2"/>
          <path d="m74 52-14 25m26-25 14 25M80 56v24M60 77h40" strokeDasharray="3 4" opacity=".8"/>
        </> : kind === "ugv" ? <>
          <path d="m42 45 38-15 38 15-38 17zM42 45v13l38 17 38-17V45M80 62v13" fill="currentColor" fillOpacity=".1"/>
          <path d="m48 63 17 8v7l-17-8zm47 8 17-8v7l-17 8z" fill="currentColor" fillOpacity=".22"/>
          <ellipse cx="80" cy="34" rx="13" ry="6"/><path d="M67 34v9m26-9v9"/>
          <path d="M80 27 22 14m58 13L52 7m28 20 28-20m-28 20 58-13" strokeDasharray="3 4"/>
          <path d="M17 81h126" opacity=".5"/>
        </> : <>
          <rect x="67" y="6" width="26" height="19" rx="6" fill="currentColor" fillOpacity=".1"/>
          <path d="M74 15h12m-6 10v5m-15 0h30l-5 25H70zm5 25-8 22H51m39-22 8 22h11M65 34l-14 10-7 14m51-24 14 10 7 14"/>
          <circle cx="80" cy="42" r="5"/><circle cx="62" cy="77" r="3"/><circle cx="98" cy="77" r="3"/>
          <path d="M22 82h116m-16-5 8-7 9 7" strokeDasharray="3 4" opacity=".8"/>
        </>}
      </g>
    </svg>
  );
}

export function RobotMissionStages() {
  return (
    <ol className="pg-robot-sequence" aria-label="Robotic mission stages">
      {robotMissionStages.map(stage => (
        <li key={stage.id}>
          <span>{stage.number} / {stage.label.toUpperCase()}</span>
          <RobotSchematic kind={stage.id}/>
          <strong>{stage.title}</strong>
          <p className="pg-robot-question">{stage.question}</p>
          <small>{stage.methods}</small>
          <p className="pg-robot-evidence"><b>Evidence</b> {stage.evidence}</p>
        </li>
      ))}
    </ol>
  );
}
