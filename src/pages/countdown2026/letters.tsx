import { base } from "@/content/site";
import { About } from "@/countdown/About";
import { WallPage } from "@/countdown/Wall";

export const getStaticProps = () => ({ props: { base } });
export default function Page({ base }: { base: string }) {
  return (
    <>
      <About
        address={base + "/countdown2026/letters"}
        title="จดหมายถึงแพรว"
        description="ข้อความจากแฟนๆ ในแผนที่ข้ามปี 2027 รวมไว้ให้อ่านในที่เดียว โดย Beside Praew"
        picture={base + "/images/countdown2026/share-letters.jpg"}
      />
      <WallPage />
    </>
  );
}
