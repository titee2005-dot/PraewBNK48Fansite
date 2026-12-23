import Image from "next/image";
import { ArrowUpRight } from "lucide-react";
import { siInstagram, siLine, siX } from "simple-icons";
import { fanbase } from "@/content/archive";
import { BrandMark, external } from "./BrandMark";

export function Community() {
  return (
    <div className="fanStation">
      <div className="fanName">
        <span className="fanMark">
          <Image src="/images/beside-mark.png" width={84} height={84} alt="" />
        </span>
        <span>
          <strong>Beside Praew</strong>
          <small>Praew BNK48 Fanbase</small>
        </span>
      </div>
      <div className="fanRoutes">
        <a className="fanX" href={fanbase.x} {...external}>
          <BrandMark path={siX.path} />
          @BesidePraewTH
          <ArrowUpRight />
        </a>
        <a className="fanIG" href={fanbase.instagram} {...external}>
          <BrandMark path={siInstagram.path} />
          @besidepraew_th
          <ArrowUpRight />
        </a>
        <a className="fanLine" href={fanbase.chat} {...external}>
          <BrandMark path={siLine.path} />
          LINE OpenChat
          <ArrowUpRight />
        </a>
      </div>
    </div>
  );
}
