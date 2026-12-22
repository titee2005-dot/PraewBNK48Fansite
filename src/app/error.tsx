"use client";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <div className="inner">
      <p>โหลดหน้านี้ไม่ได้</p>
      <button className="btn" onClick={reset}>
        ลองใหม่
      </button>
    </div>
  );
}
