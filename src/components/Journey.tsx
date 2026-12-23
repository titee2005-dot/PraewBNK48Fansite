"use client";
import { useState } from "react";
import { clips } from "@/content/archive";
import { Express } from "./Express";
import { useToday } from "./useToday";

export function Journey() {
  const [active, setActive] = useState(0);
  const today = useToday();
  return (
    <>
      <div className="expressTools">
        {today && (
          <p>
            เดินทางมาแล้ว{" "}
            <strong>
              {Math.floor(
                (Date.parse(today) - Date.parse("2025-10-11")) / 86400000,
              ).toLocaleString()}
            </strong>{" "}
            วันนับจากเดบิวต์
          </p>
        )}
        {clips
          .filter((c) => c.date < today && today.slice(5) === c.date.slice(5))
          .map((c) => (
            <p key={c.id}>
              วันนี้ในอดีต · {c.date} · {c.title}
            </p>
          ))}
      </div>
      <Express list={clips} active={active} select={setActive} />
    </>
  );
}
