"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { BookOpenCheck, Briefcase, CalendarDays, Flame, Mail, Target, Trophy, User } from "lucide-react";
import { getStreakHistory } from "@/lib/api";

interface StreakSend {
  event_id: number;
  application_id: number;
  hr_email: string;
  hr_name: string;
  company: string;
  position: string;
  status: string;
  created_at: string;
}

interface StreakDay {
  event_date: string;
  total_sends: number;
  sends: StreakSend[];
}

interface StreakHistory {
  current_streak: number;
  best_streak: number;
  total_sends: number;
  today_sends: number;
  goal: number;
  days: StreakDay[];
}

interface StudentTask {
  day: number;
  completed: boolean;
}

interface StudentStreakState {
  profile?: {
    name?: string;
    goal?: string;
    targetRole?: string;
  } | null;
  tasks?: StudentTask[];
  completedDates?: string[];
}

const STUDENT_STREAK_KEY = "kendrabindu.student_time_management.duo";

function addDays(date: Date, days: number) {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

function calculateStudentStreak(completedDates: string[]) {
  const completed = new Set(completedDates);
  let streak = 0;
  let cursor = new Date();

  while (completed.has(cursor.toISOString().slice(0, 10))) {
    streak += 1;
    cursor = addDays(cursor, -1);
  }

  return streak;
}

function loadStudentStreakState() {
  if (typeof window === "undefined") return null;

  const savedStudentStreak = window.localStorage.getItem(STUDENT_STREAK_KEY);
  if (!savedStudentStreak) return null;

  try {
    return JSON.parse(savedStudentStreak) as StudentStreakState;
  } catch {
    window.localStorage.removeItem(STUDENT_STREAK_KEY);
    return null;
  }
}

export default function StreakPage() {
  const [history, setHistory] = useState<StreakHistory | null>(null);
  const [studentStreak] = useState<StudentStreakState | null>(loadStudentStreakState);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    getStreakHistory()
      .then(setHistory)
      .catch((e: unknown) => setError(e instanceof Error ? e.message : "Could not load streak history"))
      .finally(() => setLoading(false));
  }, []);

  const studentCompletedDates = studentStreak?.completedDates ?? [];
  const studentTasks = studentStreak?.tasks ?? [];
  const studentCurrentStreak = calculateStudentStreak(studentCompletedDates);
  const studentActiveDay = Math.min(studentCompletedDates.length + 1, 7);
  const studentTodayTasks = studentTasks.filter((task) => task.day === studentActiveDay);
  const studentTodayCompleted = studentTodayTasks.filter((task) => task.completed).length;
  const studentProgress = studentTodayTasks.length ? Math.round((studentTodayCompleted / studentTodayTasks.length) * 100) : 0;

  const stats = [
    { label: "Application Current", value: `${history?.current_streak ?? 0} days`, icon: Flame },
    { label: "Application Best", value: `${history?.best_streak ?? 0} days`, icon: Trophy },
    { label: "Application Today", value: `${history?.today_sends ?? 0}/${history?.goal ?? 3}`, icon: Target },
    { label: "Student Streak", value: `${studentCurrentStreak} days`, icon: BookOpenCheck },
  ];

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 22, width: "100%" }}>
      <div>
        <h1 style={{ fontSize: 24, fontWeight: 800, letterSpacing: 0, color: "var(--text)" }}>Streak Tracker</h1>
        <p style={{ color: "var(--muted)", fontSize: 13, marginTop: 4 }}>Application momentum and student daily learning progress in one streak view.</p>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: 14 }}>
        {stats.map(({ label, value, icon: Icon }, index) => (
          <motion.div
            key={label}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.05 }}
            style={{
              background: "rgba(12, 12, 12, 0.94)",
              border: "1px solid rgba(255,255,255,0.08)",
              borderRadius: 16,
              padding: 18,
              minHeight: 116,
            }}
          >
            <Icon size={18} color="#D8D8D8" />
            <div style={{ color: "var(--text)", fontSize: 24, fontWeight: 850, marginTop: 12 }}>{value}</div>
            <div style={{ color: "var(--muted)", fontSize: 11, fontWeight: 750, textTransform: "uppercase", letterSpacing: "0.05em" }}>{label}</div>
          </motion.div>
        ))}
      </div>

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        style={{
          background: "rgba(12, 12, 12, 0.94)",
          border: "1px solid rgba(255,255,255,0.08)",
          borderRadius: 18,
          overflow: "hidden",
        }}
      >
        <div style={{ padding: "20px 22px", borderBottom: "1px solid rgba(255,255,255,0.06)", display: "flex", justifyContent: "space-between", gap: 14, alignItems: "center", flexWrap: "wrap" }}>
          <div>
            <h2 style={{ color: "var(--text)", fontSize: 16, fontWeight: 800, letterSpacing: 0 }}>Student Learning Streak</h2>
            <p style={{ color: "var(--muted)", fontSize: 12, marginTop: 3 }}>
              {studentStreak?.profile
                ? `${studentStreak.profile.name || "Student"} is on day ${studentActiveDay}/7 for ${studentStreak.profile.targetRole || studentStreak.profile.goal || "career prep"}.`
                : "Start the student time-management journey to begin tracking daily study streaks."}
            </p>
          </div>
          <Link href="/student-time-management" style={{ textDecoration: "none" }}>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 8, padding: "9px 12px", borderRadius: 8, background: "rgba(255,255,255,0.055)", border: "1px solid rgba(255,255,255,0.09)", color: "var(--text)", fontSize: 12, fontWeight: 760 }}>
              <BookOpenCheck size={14} />
              Open Student Path
            </span>
          </Link>
        </div>

        <div style={{ padding: "18px 22px", display: "grid", gridTemplateColumns: "minmax(220px, 0.55fr) minmax(0, 1fr)", gap: 14 }}>
          <div style={{ padding: 16, borderRadius: 12, background: "rgba(255,255,255,0.035)", border: "1px solid rgba(255,255,255,0.07)" }}>
            <Flame size={18} color="#D8D8D8" />
            <div style={{ color: "var(--text)", fontSize: 28, fontWeight: 850, marginTop: 10 }}>{studentCurrentStreak} days</div>
            <div style={{ color: "var(--muted)", fontSize: 11, fontWeight: 750, textTransform: "uppercase", letterSpacing: "0.05em" }}>Current student streak</div>
            <div style={{ height: 7, marginTop: 14, overflow: "hidden", borderRadius: 999, background: "rgba(255,255,255,0.06)" }}>
              <div style={{ width: `${studentProgress}%`, height: "100%", borderRadius: 999, background: "linear-gradient(90deg, #777, #F2F2F2)", boxShadow: "0 0 18px rgba(255,255,255,0.14)" }} />
            </div>
            <div style={{ color: "var(--text-secondary)", fontSize: 12, marginTop: 8 }}>{studentTodayCompleted}/{studentTodayTasks.length || 0} tasks completed today</div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(7, minmax(0, 1fr))", gap: 8 }}>
            {Array.from({ length: 7 }, (_, index) => {
              const day = index + 1;
              const complete = day <= studentCompletedDates.length;
              const active = day === studentActiveDay && !complete;
              return (
                <div key={day} style={{ minHeight: 86, display: "grid", placeItems: "center", borderRadius: 12, background: complete ? "rgba(255,255,255,0.09)" : active ? "rgba(255,255,255,0.055)" : "rgba(255,255,255,0.03)", border: active ? "1px solid rgba(255,255,255,0.16)" : "1px solid rgba(255,255,255,0.07)" }}>
                  <div style={{ textAlign: "center" }}>
                    <Flame size={17} color={complete ? "#F4F4F4" : "var(--muted)"} />
                    <div style={{ color: complete || active ? "var(--text)" : "var(--muted)", fontSize: 11, fontWeight: 800, marginTop: 5 }}>Day {day}</div>
                    <div style={{ color: "var(--muted)", fontSize: 10, marginTop: 1 }}>{complete ? "Done" : active ? "Today" : "Locked"}</div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        style={{
          background: "rgba(12, 12, 12, 0.94)",
          border: "1px solid rgba(255,255,255,0.08)",
          borderRadius: 18,
          overflow: "hidden",
        }}
      >
        <div style={{ padding: "20px 22px", borderBottom: "1px solid rgba(255,255,255,0.06)" }}>
          <h2 style={{ color: "var(--text)", fontSize: 16, fontWeight: 800, letterSpacing: 0 }}>Past Streak Details</h2>
          <p style={{ color: "var(--muted)", fontSize: 12, marginTop: 3 }}>Grouped by day with who received each application.</p>
        </div>

        {loading ? (
          <div style={{ padding: 24, color: "var(--muted)", fontSize: 13 }}>Loading streak history...</div>
        ) : error ? (
          <div style={{ padding: 24, color: "var(--text-secondary)", fontSize: 13 }}>{error}</div>
        ) : !history?.days.length ? (
          <div style={{ padding: 24, color: "var(--muted)", fontSize: 13 }}>No streak events yet.</div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column" }}>
            {history.days.map((day) => (
              <div key={day.event_date} style={{ padding: "18px 22px", borderBottom: "1px solid rgba(255,255,255,0.05)" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 14, marginBottom: 12 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <CalendarDays size={16} color="#D8D8D8" />
                    <div>
                      <div style={{ color: "var(--text)", fontSize: 14, fontWeight: 800 }}>
                        {new Date(`${day.event_date}T00:00:00`).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })}
                      </div>
                      <div style={{ color: "var(--muted)", fontSize: 11 }}>{day.total_sends} send{day.total_sends === 1 ? "" : "s"}</div>
                    </div>
                  </div>
                  <span style={{ padding: "5px 10px", borderRadius: 999, background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.09)", color: "var(--text-secondary)", fontSize: 12, fontWeight: 700 }}>
                    {day.total_sends}/{history.goal} daily goal
                  </span>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: 10 }}>
                  {day.sends.map((send) => (
                    <div key={send.event_id} style={{ padding: 13, borderRadius: 12, background: "rgba(255,255,255,0.035)", border: "1px solid rgba(255,255,255,0.07)" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 9, marginBottom: 8 }}>
                        <User size={14} color="#D8D8D8" />
                        <span style={{ color: "var(--text)", fontSize: 13, fontWeight: 750 }}>{send.hr_name || "Hiring Team"}</span>
                      </div>
                      <div style={{ display: "flex", alignItems: "center", gap: 8, color: "var(--text-secondary)", fontSize: 12, marginBottom: 5 }}>
                        <Mail size={12} color="var(--muted)" />
                        <span>{send.hr_email || "No email saved"}</span>
                      </div>
                      <div style={{ display: "flex", alignItems: "center", gap: 8, color: "var(--text-secondary)", fontSize: 12 }}>
                        <Briefcase size={12} color="var(--muted)" />
                        <span>{send.position || "Position not set"}{send.company ? ` at ${send.company}` : ""}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </motion.div>
    </div>
  );
}
