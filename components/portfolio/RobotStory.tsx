import Link from "next/link";
import { publicProfile } from "@/data/publicProfile";
import styles from "./RobotStory.module.css";

const storyBeats = [
  {
    code: "01 / CALIBRATE",
    title: "Learn to read the world",
    body: `I began at ${publicProfile.universityShort}, where a five-year Integrated MEng in Electrical and Computer Engineering gave me the foundations to think in systems: signals, models, software and human needs.`,
    href: "/about",
    link: "Read the academic path",
  },
  {
    code: "02 / PERCEIVE",
    title: "Turn images into decisions",
    body: `At ${publicProfile.internship.organization}, I moved from theory to a real computer-vision workflow: preparing data, annotating it, and training and evaluating a YOLO-based semantic-segmentation model for an autonomous delivery robot.`,
    href: "/about#industry-heading",
    link: "See the field experience",
  },
  {
    code: "03 / PREDICT",
    title: "Anticipate people before acting",
    body: "My diploma thesis focuses on trajectory prediction for vulnerable road users at smart intersections—the point where perception becomes a safer future action.",
    href: "/projects/diploma-thesis",
    link: "Open the thesis story",
  },
  {
    code: "04 / CONTINUE",
    title: "Build autonomy with uncertainty in mind",
    body: "The next chapter connects robotic perception, motion prediction and uncertainty-aware decision-making. The robot is not the protagonist; it is the lens through which I explain the questions I want to keep solving.",
    href: "/research",
    link: "Explore the research direction",
  },
] as const;

export function RobotStory() {
  return (
    <section className={styles.story} aria-labelledby="robot-story-heading">
      <div className={styles.heading}>
        <p className="clean-label">ROBOT LOG / PERSONAL NARRATIVE</p>
        <h2 id="robot-story-heading">A human story, translated into a mission.</h2>
        <p>
          Every autonomous system begins with a question. Mine is how machines can perceive people,
          predict motion and act safely. This is the path that brought me here.
        </p>
      </div>

      <ol className={styles.beats}>
        {storyBeats.map((beat) => (
          <li key={beat.code} className={styles.beat}>
            <p className={styles.code}>{beat.code}</p>
            <span className={styles.signal} aria-hidden="true" />
            <h3>{beat.title}</h3>
            <p className={styles.body}>{beat.body}</p>
            <Link href={beat.href} prefetch={false} className={styles.link}>
              {beat.link} <span aria-hidden="true">↗</span>
            </Link>
          </li>
        ))}
      </ol>
    </section>
  );
}
