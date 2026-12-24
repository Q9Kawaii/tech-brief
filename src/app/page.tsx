import { FrontPage } from "@/components/front-page";
import { RegisterWorker } from "@/components/register";
import { BASE } from "@/lib/config";

export const metadata = { alternates: { canonical: BASE } };

export default function Home() {
  return (
    <>
      <link rel="preload" href={`${BASE}/api/news`} as="fetch" crossOrigin="anonymous" />
      <RegisterWorker />
      <FrontPage />
      <noscript>Tech Brief needs JavaScript to load stories.</noscript>
    </>
  );
}
