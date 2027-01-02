"use client";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

// Whether the visitor came from the planner, as far as this tab knows.
let came = false;
export const fromPlanner = () => {
  came = true;
};

// Back to the very place in the planner that was left, or to its start for those who came by a link.
export function BackToPlanner() {
  return (
    <Link
      className="backHome"
      href="/planner"
      aria-label="กลับไป Planner"
      onClick={(e) => {
        if (!came) return;
        e.preventDefault();
        came = false;
        history.back();
      }}
    >
      <ArrowLeft size={16} aria-hidden />
      Planner
    </Link>
  );
}
