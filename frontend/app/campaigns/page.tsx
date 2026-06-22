"use client";

import ComingSoonPage from "@/components/ComingSoonPage";
import { Megaphone } from "lucide-react";

export default function CampaignsPage() {
  return (
    <ComingSoonPage
      title="Campaigns"
      description="Plan and manage outreach campaigns from one workspace."
      icon={Megaphone}
      items={["Campaign drafts", "Audience targeting", "Send schedule"]}
    />
  );
}
