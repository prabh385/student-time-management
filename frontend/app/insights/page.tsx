"use client";

import ComingSoonPage from "@/components/ComingSoonPage";
import { Sparkles } from "lucide-react";

export default function InsightsPage() {
  return (
    <ComingSoonPage
      title="Insights"
      description="AI-generated suggestions for improving applications and outreach."
      icon={Sparkles}
      items={["Resume signals", "Follow-up advice", "Role-fit insights"]}
    />
  );
}
