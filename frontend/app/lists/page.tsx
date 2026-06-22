"use client";

import ComingSoonPage from "@/components/ComingSoonPage";
import { List } from "lucide-react";

export default function ListsPage() {
  return (
    <ComingSoonPage
      title="Lists"
      description="Group recruiters, companies, and target roles into organized lists."
      icon={List}
      items={["Recruiter lists", "Company groups", "Role segments"]}
    />
  );
}
