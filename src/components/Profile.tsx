import Image from "next/image";
import { Cake, Heart, Popcorn } from "lucide-react";
import { member } from "@/content/archive";
import { TalksLink } from "./Interviews";
import { Introduction } from "./Media";
import { Sayings } from "./Sayings";

export function Profile() {
  return (
    <div className="memberPass">
      <figure>
        <Image
          src={member.image.src}
          width={member.image.width}
          height={member.image.height}
          sizes="(max-width: 700px) 92vw, 380px"
          alt={member.image.alt}
        />
        <figcaption lang="en">Praew ♡</figcaption>
      </figure>
      <div>
        <p className="memberTeam">
          {member.team} · {member.generation}
        </p>
        <h3>{member.name}</h3>
        <p lang="en">{member.english}</p>
        <Sayings />
        <dl>
          {[
            ["วันเกิด", "23 พฤษภาคม 2551"],
            ["ของโปรด", member.likes],
            ["งานอดิเรก", member.hobbies],
          ].map(([label, value], i) => (
            <div key={label}>
              <dt>
                {i === 0 ? <Cake /> : i === 1 ? <Heart /> : <Popcorn />}
                {label}
              </dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
        <Introduction />
        <TalksLink />
      </div>
    </div>
  );
}
