import type { Metadata } from "next";
import { TopicsScreen } from "@/features/path";

export const metadata: Metadata = { title: "Life in Germany" };

/** `/topics` (GAM-016 AC16, PD-086): in the tabs group, so the bottom nav shows. */
export default function TopicsPage() {
  return <TopicsScreen />;
}
