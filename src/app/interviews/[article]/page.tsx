import { notFound } from "next/navigation";
import { Article } from "@/components/Article";
import { articles } from "@/content/interviews";
import { pageMeta } from "@/content/site";
import "../../subpages.css";
type Props = { params: Promise<{ article: string }> };
export const generateStaticParams = () =>
  articles.map(({ slug }) => ({ article: slug }));
export const dynamicParams = false;
const find = async (params: Props["params"]) => {
  const { article } = await params;
  return articles.find((one) => one.slug === article) ?? notFound();
};
export async function generateMetadata({ params }: Props) {
  const { slug, title, info } = await find(params);
  return pageMeta("/interviews/" + slug, title, info + " · Praew BNK48");
}
export default async function ArticlePage({ params }: Props) {
  const article = await find(params);
  return (
    <div data-page="article" className="inner mediaPage">
      <Article article={article} />
    </div>
  );
}
