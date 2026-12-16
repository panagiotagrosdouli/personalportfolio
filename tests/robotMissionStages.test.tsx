import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { RobotMissionStages } from "../components/portfolio/RobotMissionStages";
import { MissionActRail } from "../components/portfolio/MissionActRail";
import { Footer } from "../components/portfolio/Footer";

afterEach(cleanup);

describe("mission and footer presentation", () => {
  it("explains all three stages and does not promise humanoid execution", () => {
    render(<RobotMissionStages />);
    expect(screen.getAllByRole("listitem")).toHaveLength(3);
    expect(screen.getByText("Aerial perception")).toBeTruthy();
    expect(screen.getByText("Ground autonomy")).toBeTruthy();
    expect(screen.getByText("Motion and action")).toBeTruthy();
    expect(screen.getByText(/Candidate motion or hold/)).toBeTruthy();
  });

  it("identifies only the current chapter", () => {
    const { rerender } = render(<MissionActRail act={0} />);
    expect(screen.getByRole("listitem", { current: "step" }).getAttribute("aria-label")).toBe("UAV · Survey");
    rerender(<MissionActRail act={2} />);
    expect(screen.getByRole("listitem", { current: "step" }).getAttribute("aria-label")).toBe("Humanoid · Motion");
  });

  it("uses a single closing section while retaining contact navigation", () => {
    const { rerender } = render(<Footer journey="about" />);
    expect(screen.getByText("CONTINUE THE JOURNEY")).toBeTruthy();
    expect(screen.queryByText("CONNECT / COLLABORATE")).toBeNull();
    expect(screen.getByRole("link", { name: "Contact" })).toBeTruthy();
    rerender(<Footer />);
    expect(screen.queryByText("CONTINUE THE JOURNEY")).toBeNull();
    expect(screen.getByText("CONNECT / COLLABORATE")).toBeTruthy();
  });
});
