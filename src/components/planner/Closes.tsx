// When a round takes nobody more: the time a fan must not miss, so it looks the same in every view.
export function Closes({ at, over }: { at?: string; over: boolean }) {
  if (!at) return null;
  return (
    <span className="closes" data-over={over}>
      {over ? (
        "ปิดรอบแล้ว"
      ) : (
        <>
          ปิดรอบ <b>{at}</b>
        </>
      )}
    </span>
  );
}
