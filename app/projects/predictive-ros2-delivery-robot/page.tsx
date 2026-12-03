import type { Metadata } from "next";
import { RoboticsEvidencePage, type RoboticsEvidence } from "@/components/portfolio/RoboticsEvidencePage";
export const metadata: Metadata = {
  title: "Predictive ROS 2 Delivery Robot",
  description: "Verified ROS 2 Jazzy and Gazebo Harmonic navigation integration, technical approach and limitations.",
};
const item: RoboticsEvidence = {
  title: "Predictive ROS 2 Delivery Robot",
  subtitle: "Pedestrian-aware navigation combining tracking, forecasting, a predictive Nav2 costmap and a safety supervisor.",
  maturity: "ROS 2 Jazzy · single Gazebo integration run verified",
  question: "Can predicted pedestrian motion influence mobile-robot navigation while a separate supervisor retains the final actuator command?",
  technique: "The workspace integrates Gazebo Harmonic, ground-truth pedestrian detection, classical tracking and constant-velocity/acceleration prediction, a C++ predictive costmap layer, Nav2 and velocity supervision. The verified integration uses simulator ground truth rather than a learned vision model.",
  architecture: ["Gazebo robot and pedestrian proxy", "Detection, tracking and trajectory prediction", "Nav2 predictive costmap and NavigateToPose", "Safety supervisor as sole final velocity publisher"],
  source: "https://github.com/panagiotagrosdouli/Predictive-ROS2-Delivery-Robot",
  workflow: "https://github.com/panagiotagrosdouli/Predictive-ROS2-Delivery-Robot/actions/runs/47061640849",
  workflowLabel: "Verified ROS/Gazebo CI run",
  illustration: "/project-media/concept-predictive-delivery.svg",
  illustrationAlt: "Editorial conceptual illustration of a delivery robot and predicted pedestrian trajectories",
  evidence: [
    "GitHub Actions run 47061640849 passed the headless Gazebo/Nav2 integration assertions on the tested pull-request commit d663efdefa7b92923641407493553eeb04ecc5a8.",
    "The probe reported a SUCCEEDED NavigateToPose action and robot odometry displacement from approximately (0, 0) m to (6.90, −0.10) m in that one run.",
    "Live message counts included 329 trajectory-prediction messages, 331 tracking messages and 329 detections; these are message counts, not accuracy metrics.",
    "Assertions for active sensor topics, moving pedestrian proxy, controller state, predictive costmap configuration and safety-supervisor command ownership passed.",
    "The recorded minimum LiDAR range was approximately 1.30 m and the integration probe elapsed 50.46 s. Neither value establishes a collision-rate or safety-performance benchmark.",
  ],
  limitations: [
    "Only one reported CI integration scenario; no multi-seed benchmark or statistical success rate.",
    "Perception in the verified run used simulator ground truth, not a trained pedestrian detector.",
    "Prediction covariance is not calibrated; predictive occupancy is aggregated spatially rather than fully time-aware.",
    "No verified Gazebo/RViz screenshots or demonstration video are currently stored in the repository; CI logs and telemetry are the available primary evidence.",
    "No physical robot tests or certified safety claims.",
  ],
};
export default function PredictiveDeliveryPage() { return <RoboticsEvidencePage item={item}/>; }
