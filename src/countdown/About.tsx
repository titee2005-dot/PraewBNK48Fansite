import Head from "next/head";

// What a page of the New Year map says about itself to browsers, and to chats it is sent in.
export function About({
  address,
  title,
  description,
  picture,
}: {
  address: string;
  title: string;
  description: string;
  picture: string;
}) {
  return (
    <Head>
      <title>{title}</title>
      <meta name="description" content={description} />
      <link rel="canonical" href={address} />
      <meta property="og:title" content={title} />
      <meta property="og:description" content={description} />
      <meta property="og:url" content={address} />
      <meta property="og:site_name" content="Beside Praew" />
      <meta property="og:type" content="website" />
      <meta property="og:locale" content="th_TH" />
      <meta property="og:image" content={picture} />
      <meta property="og:image:width" content="1200" />
      <meta property="og:image:height" content="630" />
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={title} />
      <meta name="twitter:description" content={description} />
      <meta name="twitter:image" content={picture} />
    </Head>
  );
}
