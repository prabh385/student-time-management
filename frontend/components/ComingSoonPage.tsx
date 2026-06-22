"use client";

import { motion } from "framer-motion";
import type { LucideIcon } from "lucide-react";
import { Clock3 } from "lucide-react";

interface ComingSoonPageProps {
  title: string;
  description: string;
  icon?: LucideIcon;
  items?: string[];
}

export default function ComingSoonPage({
  title,
  description,
  icon: Icon = Clock3,
  items = [],
}: ComingSoonPageProps) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 18, width: "100%" }}>
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      >
        <h1 style={{ fontSize: 26, fontWeight: 850, letterSpacing: 0, color: "var(--text)" }}>
          {title}
        </h1>
        <p style={{ color: "var(--muted)", fontSize: 14, marginTop: 4 }}>
          {description}
        </p>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.08, duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        style={{
          minHeight: 320,
          display: "grid",
          placeItems: "center",
          padding: 24,
          background: "rgba(12, 12, 12, 0.94)",
          border: "1px solid rgba(255,255,255,0.08)",
          borderRadius: 16,
          boxShadow: "inset 0 1px 0 rgba(255,255,255,0.04)",
        }}
      >
        <div style={{ width: "min(520px, 100%)", textAlign: "center" }}>
          <div
            style={{
              width: 62,
              height: 62,
              margin: "0 auto 16px",
              display: "grid",
              placeItems: "center",
              borderRadius: 14,
              color: "#F4F4F4",
              background: "linear-gradient(135deg, #1A1A1A 0%, #070707 100%)",
              border: "1px solid rgba(255,255,255,0.12)",
              boxShadow: "0 16px 42px rgba(0,0,0,0.45), inset 0 1px 0 rgba(255,255,255,0.10)",
            }}
          >
            <Icon size={25} />
          </div>
          <h2 style={{ color: "var(--text)", fontSize: 18, fontWeight: 820, letterSpacing: 0 }}>
            Module workspace is ready
          </h2>
          <p style={{ color: "var(--text-secondary)", fontSize: 13, lineHeight: 1.6, marginTop: 8 }}>
            This route is connected to the sidebar and ready for the next implementation phase.
          </p>

          {items.length > 0 && (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 10, marginTop: 18 }}>
              {items.map((item) => (
                <div
                  key={item}
                  style={{
                    padding: 11,
                    borderRadius: 10,
                    background: "rgba(255,255,255,0.035)",
                    border: "1px solid rgba(255,255,255,0.07)",
                    color: "var(--text-secondary)",
                    fontSize: 12,
                    fontWeight: 720,
                  }}
                >
                  {item}
                </div>
              ))}
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
}
