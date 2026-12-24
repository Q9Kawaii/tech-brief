import type { Metadata } from "next";
import { Suspense } from "react";
import { PastBriefs } from "@/components/past-briefs";

export const metadata: Metadata = { title: "Past briefs" };

export default function Digests() {
  return <Suspense><PastBriefs /></Suspense>;
}
