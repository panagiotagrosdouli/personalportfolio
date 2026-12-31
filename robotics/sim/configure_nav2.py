"""Generate simulation-specific Nav2 parameters from upstream installed defaults."""
import argparse
from pathlib import Path
import yaml
from ament_index_python.packages import get_package_share_directory

def configure(data):
    for name in ("planner_server", "controller_server", "bt_navigator", "behavior_server", "velocity_smoother"):
        data[name]["ros__parameters"]["use_sim_time"] = True
    planner = data["planner_server"]["ros__parameters"]
    planner["planner_plugins"] = ["GridBased"]
    planner["GridBased"] = {"plugin": "nav2_navfn_planner::NavfnPlanner", "use_astar": True, "tolerance": 0.25, "allow_unknown": False}
    for name, frame, plugins in (
        ("global_costmap", "map", ["static_layer", "obstacle_layer", "inflation_layer"]),
        ("local_costmap", "odom", ["obstacle_layer", "inflation_layer"]),
    ):
        p = data[name][name]["ros__parameters"]
        p.update(use_sim_time=True, global_frame=frame, robot_base_frame="base_link",
                 footprint="[[0.25,0.225],[0.25,-0.225],[-0.25,-0.225],[-0.25,0.225]]",
                 plugins=plugins, rolling_window=name == "local_costmap")
        p.pop("robot_radius", None)
        p["obstacle_layer"] = {
            "plugin": "nav2_costmap_2d::ObstacleLayer", "enabled": True,
            "observation_sources": "scan",
            "scan": {"topic": "/scan", "data_type": "LaserScan", "marking": True,
                     "clearing": True, "obstacle_max_range": 10.0, "raytrace_max_range": 12.0}}
        p["inflation_layer"] = {"plugin": "nav2_costmap_2d::InflationLayer",
                                "inflation_radius": 0.55, "cost_scaling_factor": 3.0}
    return data

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    source = Path(get_package_share_directory("nav2_bringup")) / "params/nav2_params.yaml"
    data = configure(yaml.safe_load(source.read_text()))
    args.output.parent.mkdir(parents=True, exist_ok=True)
    with args.output.open("x") as f:
        yaml.safe_dump(data, f, sort_keys=False)

if __name__ == "__main__":
    main()
