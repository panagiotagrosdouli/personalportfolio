# Three-system motion refinement candidate

Baseline: 9632aa13fe7a4e1f439521b144ce569e21b1f2ba. The changes run in the actual guidance, ground plant command path and humanoid route sampling; no editorial/homepage changes.

- UAV: distinguish an airborne terminal waypoint from a ground-contact endpoint. Airborne completion no longer requests a descent solely because it is the final waypoint. The ground-contact gate and tolerances remain unchanged.
- UGV: apply a zero command before reversing; ramp subsequent opposite-direction demand. Store the final command after all independent range, pedestrian, dropout and recovery filters, so a held robot does not accumulate a hidden acceleration request. The torque/contact model, uncertainty and clearance thresholds are unchanged. This may change completion timing; compare matched runs including stalls and failures.
- Humanoid: use shape-preserving cubic Hermite interpolation for COM between existing 120 Hz LIPM knots; zero endpoint slopes, continuous first derivative at knots, no coordinate overshoot. Preserve solver and foot targets; check midpoint IK and corridor constraints in addition to original knots. This is a reduced-order reference, not full rigid-body contact dynamics.
- Six targeted regressions added; full existing tests, independent multi-seed benchmarks and actual browser runs are required. No relaxation of release gates and no claim of improved metrics, a successful complete cooperative mission, physical hardware fidelity or deployment. Candidate only until exact-head evidence is available.
