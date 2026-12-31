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
// A magnifying glass, and a letter for somebody who wrote something.
export const Glass = () =>
  icon(
    "M7 3h7v2h2v2h2v7h-2v1h2v2h2v2h2v3h-3v-2h-2v-2h-2v-2h-1v2H7v-2H5v-2H3V7h2V5h2zM7 6v1H6v7h1v1h7v-1h1V7h-1V6z",
    true,
  );
export const Letter = () =>
  icon("M3 5h18v14H3zM5 9v8h14V9h-2v2h-2v2H9v-2H7V9zM7 7v2h2v2h6V9h2V7z", true);
