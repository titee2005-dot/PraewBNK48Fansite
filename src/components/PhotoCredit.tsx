import { license, photographer } from "@/content/site";
export function PhotoCredit({ source }: { source: string }) {
  return (
    <span className="photoCredit">
      <a href={source}>© {photographer}</a> · <a href={license}>CC BY-SA 4.0</a>
    </span>
  );
}
