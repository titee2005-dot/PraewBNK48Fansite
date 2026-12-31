// Icons drawn on a coarse grid, like the map.
const icon = (path: string, holes = false) => (
  <svg
    aria-hidden="true"
    width="24"
    height="24"
    viewBox="0 0 24 24"
    fill="currentColor"
    fillRule={holes ? "evenodd" : "nonzero"}
    shapeRendering="crispEdges"
  >
    <path d={path} />
  </svg>
);
const steps = [0, 1, 2, 3, 4];
const cross = steps
  .map(
    (i) =>
      `M${4 + i * 3} ${4 + i * 3}h4v4h-4zM${16 - i * 3} ${4 + i * 3}h4v4h-4z`,
  )
  .join("");
const arrow = steps
  .map((i) => `M${[14, 11, 8, 11, 14][i]} ${4 + i * 3}h4v4h-4z`)
  .join("");
export const Cross = () => icon(cross);
export const Back = () => icon(arrow);
export const Picture = () =>
  icon("M3 4h18v16H3zM5 6v8h2v-2h2v-2h2v2h2v2h2v-2h2v2h2V6zM7 7h2v2H7z", true);
