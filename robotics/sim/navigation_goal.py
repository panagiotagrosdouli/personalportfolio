"""Send a single map-frame navigation goal to an already active Nav2 stack."""
import argparse
import math
import time
import rclpy
from rclpy.action import ActionClient
from rclpy.node import Node
from nav2_msgs.action import NavigateToPose
from action_msgs.msg import GoalStatus

def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("x", type=float)
    p.add_argument("y", type=float)
    p.add_argument("--yaw", type=float, default=0.0)
    p.add_argument("--timeout", type=float, default=120.0)
    a = p.parse_args()
    if not all(map(math.isfinite, (a.x, a.y, a.yaw, a.timeout))) or a.timeout <= 0:
        p.error("Finite coordinates and positive timeout required")
    rclpy.init()
    node = Node("navigation_trial", parameter_overrides=[rclpy.parameter.Parameter("use_sim_time", value=True)])
    try:
        client = ActionClient(node, NavigateToPose, "navigate_to_pose")
        if not client.wait_for_server(timeout_sec=15):
            raise RuntimeError("Nav2 action server unavailable")
        goal = NavigateToPose.Goal()
        goal.pose.header.frame_id = "map"
        goal.pose.header.stamp = node.get_clock().now().to_msg()
        goal.pose.pose.position.x = a.x
        goal.pose.pose.position.y = a.y
        goal.pose.pose.orientation.z = math.sin(a.yaw / 2)
        goal.pose.pose.orientation.w = math.cos(a.yaw / 2)
        start = time.monotonic()
        future = client.send_goal_async(goal)
        rclpy.spin_until_future_complete(node, future)
        handle = future.result()
        if not handle.accepted:
            raise RuntimeError("Goal rejected")
        result = handle.get_result_async()
        rclpy.spin_until_future_complete(node, result, timeout_sec=a.timeout)
        if not result.done():
            cancel = handle.cancel_goal_async()
            rclpy.spin_until_future_complete(node, cancel, timeout_sec=10)
            raise RuntimeError("Navigation timed out; cancellation requested, verify robot stopped")
        status = result.result().status
        print(f"status={status} wall_elapsed_s={time.monotonic()-start:.3f}")
        return 0 if status == GoalStatus.STATUS_SUCCEEDED else 1
    finally:
        node.destroy_node()
        rclpy.shutdown()

if __name__ == "__main__":
    raise SystemExit(main())
