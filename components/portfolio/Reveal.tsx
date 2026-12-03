export function Reveal({ children, delay = 0 }: { children: React.ReactNode; delay?: number }) {
  void delay;
  return <div>{children}</div>;
}
