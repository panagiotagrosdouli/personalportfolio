import type { Metadata } from "next";
import { RoboticsEvidencePage, type RoboticsEvidence } from "@/components/portfolio/RoboticsEvidencePage";
export const metadata: Metadata = {
  title: "ROS 2 Risk-Aware Navigation",
  description: "Nav2 custom planner and ROS 2 Jazzy integration, verified stages and outstanding full-navigation mission tests.",
};
const item: RoboticsEvidence = {
  title: "ROS 2 Risk-Aware Navigation",
  subtitle: "A Nav2 research workspace for global planning under occupancy risk and local loss of return options.",
  maturity: "ROS 2 Jazzy · integration in progress",
  question: "How can a navigation stack represent local risk and recoverability while distinguishing a deployed planner from the more expressive history-conditioned research model?",
  technique: "This ROS 2 workspace includes a C++ Nav2 global planner, a separate augmented-state history-conditioned planning core, a differential-drive robot model, Gazebo scenarios, SLAM Toolbox and lifecycle-aware bringup. The live costmap planner is not the full history-conditioned safe-return algorithm.",
  architecture: ["LiDAR, IMU, camera and robot odometry", "SLAM Toolbox mapping and transforms", "Nav2 custom static-risk planner", "Planned executed-history and supervision integration"],
  source: "https://github.com/panagiotagrosdouli/ROS2-Risk-Aware-Navigation",
  workflow: "https://github.com/panagiotagrosdouli/ROS2-Risk-Aware-Navigation/actions/runs/46977527181",
  workflowLabel: "Verified partial runtime CI run",
  illustration: "/project-media/concept-ros2-risk-navigation.svg",
  illustrationAlt: "Editorial concept of alternate risk-aware mobile robot routes",
  evidence: [
    "ROS 2 Jazzy colcon build and planner unit tests passed in the documented hosted run.",
    "In run 46977527181, the Gazebo robot spawned; live LiDAR, IMU, RGB-D, odometry and a populated SLAM map were observed.",
    "Simulation clock and the tested TF chain passed; Nav2 planner_server instantiated the custom DynNavGlobalPlanner.",
    "Full Nav2 lifecycle bringup stopped at the docking-server configuration in that run. It is not evidence of a completed NavigateToPose mission.",
    "A separate docking-configuration PR is under review; its final runtime result must be verified before updating the mission claim.",
  ],
  limitations: [
    "No passing autonomous NavigateToPose mission or quantitative navigation comparison verified for this repository.",
    "The deployed costmap planner is a static local-risk surrogate, not the full executed-history planner.",
    "History integration, safe-return supervision, scenario sweep and hardware validation remain unverified.",
    "No genuine Gazebo or RViz2 screenshots or demonstration videos are committed in the current repository.",
  ],
};
export default function RiskAwareNavigationPage() { return <RoboticsEvidencePage item={item}/>; }
