import { Aperture, Layers, Orbit, Shapes, Box } from "lucide-react";
export default function ProjectMark({ name }) {
  const index = Array.from(name).reduce(
    (sum, c) => (sum * 3 + c.charCodeAt(0)) % 5,
    0,
  );
  const Icon = [Box, Layers, Orbit, Shapes, Aperture][index];
  return (
    <span aria-hidden="true" className={"mark mark-" + index}>
      <Icon />
    </span>
  );
}
