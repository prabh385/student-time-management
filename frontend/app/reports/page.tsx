"use client";

import ComingSoonPage from "@/components/ComingSoonPage";
import { BarChart2 } from "lucide-react";

export default function ReportsPage() {
  return (
    <ComingSoonPage
      title="Reports"
      description="Review application performance and outreach conversion data."
      icon={BarChart2}
      items={["Weekly summary", "Conversion rate", "Application trends"]}
    />
  );
}
