"use client";

import ComingSoonPage from "@/components/ComingSoonPage";
import { FileText } from "lucide-react";

export default function TemplatesPage() {
  return (
    <ComingSoonPage
      title="Templates"
      description="Store reusable recruiter emails, cover letters, and outreach copy."
      icon={FileText}
      items={["Email templates", "Cover letters", "Personalization blocks"]}
    />
  );
}
