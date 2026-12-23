"use client";
import { useState } from "react";
import Image from "next/image";
import { Zap } from "lucide-react";
import { cast, mintra, seasons } from "@/content/series";
import { archive, Player, Tabs } from "./Media";
import "./series.css";

export function Series() {
  const [name, setName] = useState(seasons[0].name);
  const season = seasons.find((s) => s.name === name)!;
  return (
    <div className="series">
      <aside className="studentCard" aria-label="ตัวละครของแพรว">
        <p className="cardSchool">
          <Zap size={16} fill="currentColor" aria-hidden />
          {mintra.school}
        </p>
        <div className="cardFace">
          <Image
            src={mintra.image}
            width={340}
            height={395}
            sizes="(max-width: 700px) 128px, 200px"
            alt="แพรวในบทมินตรา สวมชุดนักเรียนยิ้มมองกล้อง"
          />
          <div>
            <h3>{mintra.name}</h3>
            <p>รับบทโดย แพรว</p>
            <p>{mintra.about}</p>
          </div>
        </div>
        <dl>
          {cast.map(([role, member]) => (
            <div key={role}>
              <dt>{role}</dt>
              <dd>รับบทโดย {member}</dd>
            </div>
          ))}
        </dl>
      </aside>
      <div className="seriesShelf">
        <Tabs
          label="ซีซัน"
          items={seasons.map((s) => s.name)}
          value={name}
          change={setName}
        />
        <div className="episodes" key={name}>
          <div className="seasonNote">
            <h3>{season.heading}</h3>
            <p>{season.about}</p>
          </div>
          <div className="episodeRow">
            {season.clips.map((id) => {
              const clip = archive.find((c) => c.id === id);
              return clip && <Player key={id} clip={clip} small />;
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
