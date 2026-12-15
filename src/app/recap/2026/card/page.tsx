import type { Metadata } from "next";
import { CardOnly } from "@/components/recap/card-only";
import { getShareFacts } from "@/lib/recap-share";

export const metadata: Metadata = {
  title: "2026 in review, share card",
  robots: { index: false, follow: false },
};

export default async function RecapCardPage() {
  return <CardOnly facts={await getShareFacts()} />;
}
