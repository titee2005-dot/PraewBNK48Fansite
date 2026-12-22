import { albums } from "@/content/site";
import { Gallery } from "@/components/Gallery";
import Link from "next/link";
import { ArrowLeft, Images } from "lucide-react";
import { notFound } from "next/navigation";
export const generateStaticParams = () => albums.map(({ slug }) => ({ slug }));
export const dynamicParams = false;
type Props = { params: Promise<{ slug: string }> };
async function get({ params }: Props) {
  const { slug } = await params;
  return albums.find((a) => a.slug === slug) ?? notFound();
}
export async function generateMetadata(props: Props) {
  const album = await get(props);
  return {
    title: album.title,
    description: album.credit,
    alternates: { canonical: "/gallery/" + album.slug },
  };
}
export default async function Album(props: Props) {
  const album = await get(props);
  return (
    <div className="inner" data-page="gallery">
      <div className="mast">
        <Link className="backHome" href="/gallery">
          <ArrowLeft size={16} />
          Gallery
        </Link>
        <p className="label">อัลบั้มภาพ</p>
        <h1>{album.title}</h1>
        <Images className="mastTrain" aria-hidden size={26} />
      </div>
      <Gallery album={album} />
    </div>
  );
}
