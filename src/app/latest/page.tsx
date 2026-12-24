import type { Metadata } from "next";
import { Suspense } from "react";
import { Latest } from "@/components/latest";

export const metadata: Metadata = { title: "Latest" };

export default function LatestPage() {
  return <Suspense><Latest /></Suspense>;
}
