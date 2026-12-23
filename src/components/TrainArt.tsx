// Drawings shared by the header, the cover, the timeline and the footer.
export function Rail() {
  return (
    <svg
      viewBox="0 0 58 52"
      width="49"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d="M9 34V17a16 16 0 0 1 32 0v17M4 39h42M1 44h48M18 40l-6 10m20-10 6 10M17 48h16M5 25H1m47 0h-3m2 5h9M3 30H1" />
      <rect x="14" y="10" width="22" height="26" rx="5" />
      <path d="M14 24h22M25 14v10m-10-9h20M23 6h4" />
      <circle cx="19" cy="30" r="1.5" />
      <circle cx="31" cy="30" r="1.5" />
    </svg>
  );
}
export function Route() {
  return (
    <svg
      className="route"
      aria-hidden
      width="142"
      height="32"
      viewBox="0 0 142 32"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
    >
      <circle cx="5" cy="22" r="3" />
      <path
        className="track"
        strokeDasharray="4 4"
        d="M10 22C45 23 39 1 68 10S89 31 117 12"
      />
      <path d="m115 9 23-6-12 20-2-10-9-4Zm9 4 14-10" />
    </svg>
  );
}
export function LocalTrain() {
  return (
    <svg
      className="littleTrain"
      viewBox="0 0 156 66"
      aria-hidden="true"
      stroke="#315f84"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="2.4"
    >
      <path d="M48 19 65 4h19M87 20 68 4" fill="none" />
      <path
        d="M7 17Q9 9 22 9h108q13 0 16 12l7 23q3 13-10 13H10q-7 0-7-7Z"
        fill="#fff8e6"
      />
      <path d="M4 39h147l2 9q2 9-13 9H10q-7 0-7-7Z" fill="#5d9fd2" />
      <path d="M5 43h146" stroke="#ffafbf" strokeWidth="4" />
      {[13, 36, 59, 82, 105].map((x) => (
        <rect
          key={x}
          className="trainPane"
          x={x}
          y="19"
          rx="4"
          width="16"
          height="14"
          fill="#bce7ff"
        />
      ))}
      <path d="M130 18h15l5 16h-20Z" fill="#8fc1df" />
      <path d="M136 50h8" stroke="#fff1ad" strokeWidth="4" />
      {[21, 38, 112, 129].map((x) => (
        <circle key={x} cx={x} cy="59" r="5" fill="#355574" />
      ))}
    </svg>
  );
}
