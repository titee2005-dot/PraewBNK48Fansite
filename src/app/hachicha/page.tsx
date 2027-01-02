import { ArrowLeft, Coffee } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { PartyPage } from "@/components/party/PartyPage";
import { planners } from "@/content/planners";
import { pageMeta } from "@/content/site";
import { mergePlanners } from "@/lib/content";
import { pageContent } from "@/lib/store";
import "../subpages.css";

export const metadata = pageMeta(
  "/hachicha",
  "หาตี้ Hachi Cha",
  "หาเพื่อนหารบิล Hachi Cha ในรอบเดียวกัน",
  "/images/hachicha/share.jpg",
);
export default async function Page() {
  const all = mergePlanners(planners, (await pageContent()).planners);
  return (
    <div data-page="hachicha" className="inner">
      <div className="mast">
        <Link className="backHome" href="/planner" aria-label="กลับไป Planner">
          <ArrowLeft size={16} aria-hidden />
          Planner
        </Link>
        <p className="label">หาเพื่อนหารบิลในรอบเดียวกัน</p>
        <h1>หาตี้ Hachi Cha</h1>
        <Coffee className="mastTrain" aria-hidden size={28} />
      </div>
      <Suspense fallback={<div className="eventLoading" aria-busy="true" />}>
        <PartyPage planners={all} />
      </Suspense>
    </div>
  );
}
