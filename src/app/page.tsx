import { FrontPage } from "@/components/front-page";
import { RegisterWorker } from "@/components/register";

export default function Home() {
  return (
    <>
      <link rel="preload" href="/api/news" as="fetch" crossOrigin="anonymous" />
      <RegisterWorker />
      <FrontPage />
      <noscript>Tech Brief needs JavaScript to load stories.</noscript>
    </>
  );
}
