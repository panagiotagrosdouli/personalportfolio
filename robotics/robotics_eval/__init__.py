"""robotics_eval: trajectory evaluation shared by real-recording and simulator pipelines.

Conventions (fixed for the whole platform)
- Poses are rigid transforms T_world<-body. Positions in metres, time in seconds.
- Quaternions are stored (x, y, z, w) (TUM / Hamilton convention, scipy order).
- Each trajectory carries an explicit frame label; nothing is silently re-framed.
"""
__version__ = "0.1.0"
