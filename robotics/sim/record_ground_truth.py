"""Record simulator world-frame model poses from a bridged PoseArray-free TF stream.
Use a dedicated Gazebo PosePublisher bridge, never the navigation /tf topic.
"""
import argparse
import csv
import math
from pathlib import Path
import rclpy
from rclpy.node import Node
from tf2_msgs.msg import TFMessage
from rclpy.qos import qos_profile_sensor_data

def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("output",type=Path)
    p.add_argument("--topic",default="/ground_truth/poses")
    p.add_argument("--parent",required=True)
    p.add_argument("--child",required=True)
    a=p.parse_args()
    if a.topic in ("/tf","/tf_static","/odom"):
        p.error("Use a dedicated simulator ground truth topic")
    a.output.parent.mkdir(parents=True,exist_ok=True)
    rclpy.init()
    node=Node("ground_truth_recorder")
    try:
        with a.output.open("x",newline="") as f:
            writer=csv.writer(f)
            writer.writerow(["t","x","y"])
            last=None
            def callback(msg):
                nonlocal last
                for tr in msg.transforms:
                    if tr.header.frame_id != a.parent or tr.child_frame_id != a.child:
                        continue
                    stamp=tr.header.stamp
                    ns=stamp.sec*1000000000+stamp.nanosec
                    x,y=tr.transform.translation.x,tr.transform.translation.y
                    if not math.isfinite(x) or not math.isfinite(y) or (last is not None and ns<=last):
                        continue
                    writer.writerow([f"{stamp.sec}.{stamp.nanosec:09d}",x,y])
                    f.flush()
                    last=ns
            sub=node.create_subscription(TFMessage,a.topic,callback,qos_profile_sensor_data)
            try:
                rclpy.spin(node)
            except KeyboardInterrupt:
                pass
    finally:
        node.destroy_node()
        if rclpy.ok():
            rclpy.shutdown()

if __name__=="__main__":
    main()
