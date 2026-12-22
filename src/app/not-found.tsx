import Link from "next/link";
export default function Missing() {
  return (
    <div className="inner">
      <h1>ไม่พบหน้านี้</h1>
      <Link href="/" className="btn">
        กลับหน้าแรก
      </Link>
    </div>
  );
}
