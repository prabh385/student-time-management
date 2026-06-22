"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  AlarmClock,
  Briefcase,
  CalendarClock,
  CheckCircle2,
  Circle,
  Clock3,
  Flame,
  ListChecks,
  Plus,
  RotateCcw,
  Sparkles,
  Target,
  TimerReset,
} from "lucide-react";
import { generateStudentPlan } from "@/lib/api";

type Category = "Academic" | "Job Application" | "Resume" | "Skill Development" | "Interview Preparation";
type Matrix = "Do First" | "Schedule" | "Delegate" | "Eliminate";
type Focus = "Internship" | "Campus Placement" | "Interview Prep" | "Skill Building";
type Level = "Beginner" | "Intermediate" | "Advanced";
type Technique = "AI Recommended" | "Pomodoro" | "Time Blocking" | "Eat That Frog" | "Eisenhower Matrix";

interface StudentProfile {
  name: string;
  goal: Focus;
  level: Level;
  dailyMinutes: number;
  targetRole: string;
  technique: Technique;
}

interface StudentTask {
  id: string;
  day: number;
  title: string;
  category: Category;
  matrix: Matrix;
  minutes: number;
  completed: boolean;
  source?: string;
}

interface StudentState {
  profile: StudentProfile | null;
  tasks: StudentTask[];
  completedDates: string[];
}

const STORAGE_KEY = "kendrabindu.student_time_management.duo";

const defaultState: StudentState = {
  profile: null,
  tasks: [],
  completedDates: [],
};

const focusOptions: Focus[] = ["Internship", "Campus Placement", "Interview Prep", "Skill Building"];
const levelOptions: Level[] = ["Beginner", "Intermediate", "Advanced"];
const techniqueOptions: Technique[] = ["AI Recommended", "Pomodoro", "Time Blocking", "Eat That Frog", "Eisenhower Matrix"];
const categories: Category[] = ["Academic", "Job Application", "Resume", "Skill Development", "Interview Preparation"];
const matrixOptions: Matrix[] = ["Do First", "Schedule", "Delegate", "Eliminate"];

const techniqueGuides: Record<Technique, { summary: string; bestFor: string }> = {
  "AI Recommended": {
    summary: "Lets AI choose the best mix based on your goal, level, role, and available time.",
    bestFor: "Students who are unsure which method fits their current workload.",
  },
  Pomodoro: {
    summary: "Breaks work into short focused sessions, commonly 25 minutes of work followed by a short break.",
    bestFor: "Avoiding procrastination and making difficult tasks feel smaller.",
  },
  "Time Blocking": {
    summary: "Assigns each task to a clear time block so the day has a visible structure.",
    bestFor: "Students balancing classes, applications, interviews, and skill practice.",
  },
  "Eat That Frog": {
    summary: "Starts the day with the hardest or most important task before easier work.",
    bestFor: "Finishing high-impact career work before energy drops.",
  },
  "Eisenhower Matrix": {
    summary: "Sorts tasks by urgency and importance: do, schedule, delegate, or eliminate.",
    bestFor: "Students with too many tasks who need priority clarity.",
  },
};

function todayKey() {
  return new Date().toISOString().slice(0, 10);
}

function loadSavedState(): StudentState {
  if (typeof window === "undefined") return defaultState;

  const saved = window.localStorage.getItem(STORAGE_KEY);
  if (!saved) return defaultState;

  try {
    const parsed = JSON.parse(saved) as StudentState;
    if (!parsed || !Array.isArray(parsed.tasks) || !Array.isArray(parsed.completedDates)) return defaultState;
    return parsed;
  } catch {
    window.localStorage.removeItem(STORAGE_KEY);
    return defaultState;
  }
}

function addDays(date: Date, days: number) {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

function calculateStreak(completedDates: string[]) {
  const completed = new Set(completedDates);
  let streak = 0;
  let cursor = new Date();

  while (completed.has(cursor.toISOString().slice(0, 10))) {
    streak += 1;
    cursor = addDays(cursor, -1);
  }

  return streak;
}

function taskSet(profile: StudentProfile, day: number): StudentTask[] {
  const role = profile.targetRole || "target role";
  const minutes = profile.dailyMinutes;
  const shorter = Math.max(20, Math.round(minutes * 0.22));
  const medium = Math.max(25, Math.round(minutes * 0.32));
  const deeper = Math.max(30, Math.round(minutes * 0.46));

  const focusMap: Record<Focus, StudentTask[]> = {
    Internship: [
      { id: `${day}-frog`, day, title: `Apply to ${day + 1} ${role} internships`, category: "Job Application", matrix: "Do First", minutes: deeper, completed: false },
      { id: `${day}-resume`, day, title: "Improve resume keywords for internship roles", category: "Resume", matrix: "Schedule", minutes: medium, completed: false },
      { id: `${day}-prep`, day, title: "Practice one project explanation", category: "Interview Preparation", matrix: "Schedule", minutes: shorter, completed: false },
    ],
    "Campus Placement": [
      { id: `${day}-frog`, day, title: "Finish the highest-priority placement topic", category: "Academic", matrix: "Do First", minutes: deeper, completed: false },
      { id: `${day}-skill`, day, title: "Complete timed aptitude or DSA practice", category: "Skill Development", matrix: "Schedule", minutes: medium, completed: false },
      { id: `${day}-prep`, day, title: "Revise HR and technical interview answers", category: "Interview Preparation", matrix: "Schedule", minutes: shorter, completed: false },
    ],
    "Interview Prep": [
      { id: `${day}-frog`, day, title: `Prepare ${role} interview questions`, category: "Interview Preparation", matrix: "Do First", minutes: deeper, completed: false },
      { id: `${day}-skill`, day, title: "Solve one practical coding scenario", category: "Skill Development", matrix: "Schedule", minutes: medium, completed: false },
      { id: `${day}-resume`, day, title: "Refine resume stories for interviews", category: "Resume", matrix: "Schedule", minutes: shorter, completed: false },
    ],
    "Skill Building": [
      { id: `${day}-frog`, day, title: `Build one ${role} portfolio feature`, category: "Skill Development", matrix: "Do First", minutes: deeper, completed: false },
      { id: `${day}-academic`, day, title: "Review notes and convert them into practice tasks", category: "Academic", matrix: "Schedule", minutes: medium, completed: false },
      { id: `${day}-job`, day, title: "Save two suitable roles for later applications", category: "Job Application", matrix: "Delegate", minutes: shorter, completed: false },
    ],
  };

  return focusMap[profile.goal].map((task, index) => {
    const techniqueTitle = profile.technique === "Pomodoro"
      ? `${task.title} in Pomodoro cycles`
      : profile.technique === "Time Blocking"
        ? `Time block: ${task.title}`
        : profile.technique === "Eat That Frog" && index === 0
          ? `Frog task: ${task.title}`
          : profile.technique === "Eisenhower Matrix"
            ? `${task.matrix}: ${task.title}`
            : task.title;

    return {
      ...task,
      title: profile.level === "Beginner" ? techniqueTitle : profile.level === "Advanced" ? `${techniqueTitle} with advanced difficulty` : techniqueTitle,
      minutes: profile.technique === "Pomodoro" ? Math.min(task.minutes, 50) : task.minutes,
    };
  });
}

function generatePlan(profile: StudentProfile) {
  return Array.from({ length: 7 }, (_, index) => taskSet(profile, index + 1)).flat();
}

function Panel({ children, delay = 0, style }: { children: React.ReactNode; delay?: number; style?: React.CSSProperties }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      style={{
        background: "rgba(12, 12, 12, 0.94)",
        border: "1px solid rgba(255,255,255,0.08)",
        borderRadius: 16,
        boxShadow: "inset 0 1px 0 rgba(255,255,255,0.04)",
        ...style,
      }}
    >
      {children}
    </motion.div>
  );
}

function SectionTitle({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <div style={{ marginBottom: 14 }}>
      <h2 style={{ color: "var(--text)", fontSize: 16, fontWeight: 800, letterSpacing: 0 }}>{title}</h2>
      <p style={{ color: "var(--muted)", fontSize: 12, marginTop: 3 }}>{subtitle}</p>
    </div>
  );
}

function clampProgress(value: number) {
  return Math.max(0, Math.min(100, Math.round(value)));
}

function makeSchedule(tasks: StudentTask[], technique: Technique) {
  const startMinutes = 8 * 60 + 30;

  return tasks.map((task, index) => {
    const blockStart = startMinutes + index * 90;
    const hour = Math.floor(blockStart / 60);
    const minute = blockStart % 60;
    const displayHour = hour > 12 ? hour - 12 : hour;
    const suffix = hour >= 12 ? "PM" : "AM";
    const isFrog = index === 0 && task.matrix === "Do First";

    return {
      time: `${displayHour}:${minute.toString().padStart(2, "0")} ${suffix}`,
      title: isFrog ? "Eat That Frog" : task.title,
      detail: isFrog ? task.title : `${task.category} block for ${task.minutes} minutes.`,
      tag: technique === "AI Recommended" ? (task.minutes <= 50 ? "Pomodoro" : "Time block") : technique,
    };
  });
}

export default function StudentTimeManagementPage() {
  const [state, setState] = useState<StudentState>(loadSavedState);
  const [profileForm, setProfileForm] = useState<StudentProfile>({
    name: "",
    goal: "Internship",
    level: "Beginner",
    dailyMinutes: 90,
    targetRole: "Backend Developer",
    technique: "AI Recommended",
  });
  const [taskForm, setTaskForm] = useState({
    title: "",
    category: "Skill Development" as Category,
    matrix: "Do First" as Matrix,
    minutes: 25,
  });
  const [planStatus, setPlanStatus] = useState("");
  const [planLoading, setPlanLoading] = useState(false);
  const [techniqueMenuOpen, setTechniqueMenuOpen] = useState(false);
  const [hoveredTechnique, setHoveredTechnique] = useState<Technique>("AI Recommended");
  const [editingTaskId, setEditingTaskId] = useState("");
  const [editForm, setEditForm] = useState({
    title: "",
    category: "Skill Development" as Category,
    matrix: "Do First" as Matrix,
    minutes: 25,
  });

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }, [state]);

  const activeDay = Math.min(state.completedDates.length + 1, 7);
  const todayTasks = state.tasks.filter((task) => task.day === activeDay);
  const pendingToday = todayTasks.filter((task) => !task.completed);
  const completedToday = todayTasks.filter((task) => task.completed);
  const totalMinutes = todayTasks.reduce((sum, task) => sum + task.minutes, 0);
  const completedMinutes = completedToday.reduce((sum, task) => sum + task.minutes, 0);
  const productivityScore = todayTasks.length ? clampProgress((completedToday.length / todayTasks.length) * 55 + (completedMinutes / Math.max(totalMinutes, 1)) * 45) : 0;
  const streak = calculateStreak(state.completedDates);
  const selectedTechnique = state.profile?.technique ?? "AI Recommended";
  const schedule = useMemo(() => makeSchedule(pendingToday, selectedTechnique), [pendingToday, selectedTechnique]);
  const applicationTasks = state.tasks.filter((task) => task.category === "Job Application");
  const completedApplicationTasks = applicationTasks.filter((task) => task.completed).length;
  const pomodoroCycles = Math.max(1, Math.ceil(pendingToday.reduce((sum, task) => sum + task.minutes, 0) / 25));

  const matrixGroups = useMemo(() => {
    return matrixOptions.map((matrix) => {
      const grouped = todayTasks.filter((task) => task.matrix === matrix && !task.completed);
      return {
        title: matrix,
        text: grouped.length ? grouped.slice(0, 2).map((task) => task.title).join(", ") : "No active tasks",
        tone: matrix === "Do First" ? "Urgent + Important" : matrix === "Schedule" ? "Important" : matrix === "Delegate" ? "Low focus" : "Distraction",
      };
    });
  }, [todayTasks]);

  const stats = [
    { label: "Current Streak", value: `${streak} days`, icon: Flame },
    { label: "Journey Day", value: `${activeDay}/7`, icon: CalendarClock },
    { label: "Pending Today", value: `${pendingToday.length}`, icon: ListChecks },
    { label: "Productivity Score", value: `${productivityScore}%`, icon: Target },
  ];

  const preparationStats = [
    { label: "Applications", value: `${completedApplicationTasks}/${Math.max(applicationTasks.length, 1)}`, icon: Briefcase },
    { label: "Daily focus", value: `${Math.round(totalMinutes / 60)}h`, icon: AlarmClock },
    { label: "Pomodoro cycles", value: `${pomodoroCycles}`, icon: TimerReset },
    { label: "Completed today", value: `${completedToday.length}`, icon: CheckCircle2 },
  ];

  async function registerStudent(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const profile = {
      ...profileForm,
      name: profileForm.name.trim() || "Student",
      targetRole: profileForm.targetRole.trim() || "Target Role",
      dailyMinutes: Number(profileForm.dailyMinutes) || 90,
    };

    setPlanLoading(true);
    setPlanStatus("Generating a personalized Groq plan...");
    let generatedTasks = generatePlan(profile);

    try {
      const data = await generateStudentPlan({
        name: profile.name,
        goal: profile.goal,
        level: profile.level,
        daily_minutes: profile.dailyMinutes,
        target_role: profile.targetRole,
        technique: profile.technique,
      });
      if (Array.isArray(data.tasks) && data.tasks.length >= 21) {
        generatedTasks = data.tasks.map((task: StudentTask, index: number) => ({
          ...task,
          id: task.id || `groq-${index}`,
          completed: false,
        }));
        setPlanStatus("Groq generated your personalized 7-day path.");
      } else {
        setPlanStatus("Groq response was incomplete, so a local plan was used.");
      }
    } catch {
      setPlanStatus("Groq plan could not be generated, so a local fallback plan was used.");
    }

    setState({
      profile,
      tasks: generatedTasks,
      completedDates: [],
    });
    setPlanLoading(false);
  }

  function toggleTask(taskId: string) {
    setState((current) => {
      const nextTasks = current.tasks.map((task) => task.id === taskId ? { ...task, completed: !task.completed } : task);
      const nextDay = Math.min(current.completedDates.length + 1, 7);
      const nextTodayTasks = nextTasks.filter((task) => task.day === nextDay);
      const completedDay = nextTodayTasks.length > 0 && nextTodayTasks.every((task) => task.completed);
      const date = todayKey();
      const nextDates = completedDay && !current.completedDates.includes(date)
        ? [...current.completedDates, date]
        : current.completedDates;

      return { ...current, tasks: nextTasks, completedDates: nextDates };
    });
  }

  function addTask(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const title = taskForm.title.trim();
    if (!title) return;

    setState((current) => ({
      ...current,
      tasks: [
        {
          id: `custom-${Date.now()}`,
          day: activeDay,
          title,
          category: taskForm.category,
          matrix: taskForm.matrix,
          minutes: Number(taskForm.minutes) || 25,
          completed: false,
        },
        ...current.tasks,
      ],
    }));
    setTaskForm((current) => ({ ...current, title: "" }));
  }

  function startEditingTask(task: StudentTask) {
    setEditingTaskId(task.id);
    setEditForm({
      title: task.title,
      category: task.category,
      matrix: task.matrix,
      minutes: task.minutes,
    });
  }

  function saveEditedTask(taskId: string) {
    const title = editForm.title.trim();
    if (!title) return;

    setState((current) => ({
      ...current,
      tasks: current.tasks.map((task) => task.id === taskId
        ? {
          ...task,
          title,
          category: editForm.category,
          matrix: editForm.matrix,
          minutes: Number(editForm.minutes) || task.minutes,
        }
        : task),
    }));
    setEditingTaskId("");
  }

  function resetJourney() {
    window.localStorage.removeItem(STORAGE_KEY);
    setState(defaultState);
  }

  if (!state.profile) {
    return (
      <div style={{ display: "flex", flexDirection: "column", gap: 22, width: "100%" }}>
        <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}>
          <div style={{ display: "inline-flex", alignItems: "center", gap: 8, padding: "6px 10px", borderRadius: 999, background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)", color: "var(--text-secondary)", fontSize: 11, fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 12 }}>
            <Sparkles size={13} />
            Student Onboarding
          </div>
          <h1 style={{ fontSize: 26, fontWeight: 850, letterSpacing: 0, color: "var(--text)" }}>Build Your 7-Day Study Streak</h1>
          <p style={{ color: "var(--muted)", fontSize: 14, marginTop: 4 }}>
            Answer a few questions and KendraBind will create your first daily task path.
          </p>
        </motion.div>

        <Panel style={{ padding: 22, maxWidth: 860 }}>
          <form onSubmit={registerStudent} style={{ display: "grid", gap: 14 }}>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 12 }}>
              <label style={{ display: "grid", gap: 7 }}>
                <span style={{ color: "var(--text-secondary)", fontSize: 12, fontWeight: 720 }}>Your name</span>
                <input value={profileForm.name} onChange={(event) => setProfileForm((current) => ({ ...current, name: event.target.value }))} placeholder="Example: Abhishek" />
              </label>
              <label style={{ display: "grid", gap: 7 }}>
                <span style={{ color: "var(--text-secondary)", fontSize: 12, fontWeight: 720 }}>Target role</span>
                <input value={profileForm.targetRole} onChange={(event) => setProfileForm((current) => ({ ...current, targetRole: event.target.value }))} placeholder="Example: Backend Developer" />
              </label>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 12 }}>
              <label style={{ display: "grid", gap: 7 }}>
                <span style={{ color: "var(--text-secondary)", fontSize: 12, fontWeight: 720 }}>Main goal</span>
                <select value={profileForm.goal} onChange={(event) => setProfileForm((current) => ({ ...current, goal: event.target.value as Focus }))}>
                  {focusOptions.map((option) => <option key={option}>{option}</option>)}
                </select>
              </label>
              <label style={{ display: "grid", gap: 7 }}>
                <span style={{ color: "var(--text-secondary)", fontSize: 12, fontWeight: 720 }}>Current level</span>
                <select value={profileForm.level} onChange={(event) => setProfileForm((current) => ({ ...current, level: event.target.value as Level }))}>
                  {levelOptions.map((option) => <option key={option}>{option}</option>)}
                </select>
              </label>
              <label style={{ display: "grid", gap: 7 }}>
                <span style={{ color: "var(--text-secondary)", fontSize: 12, fontWeight: 720 }}>Daily minutes</span>
                <input type="number" min={30} max={240} step={15} value={profileForm.dailyMinutes} onChange={(event) => setProfileForm((current) => ({ ...current, dailyMinutes: Number(event.target.value) }))} />
              </label>
              <label style={{ display: "grid", gap: 7, position: "relative" }}>
                <span style={{ color: "var(--text-secondary)", fontSize: 12, fontWeight: 720 }}>Planning technique</span>
                <button
                  type="button"
                  onClick={() => {
                    setHoveredTechnique(profileForm.technique);
                    setTechniqueMenuOpen((open) => !open);
                  }}
                  style={{
                    width: "100%",
                    minHeight: 42,
                    padding: "11px 16px",
                    borderRadius: 8,
                    border: "1px solid var(--border)",
                    background: "var(--bg-input)",
                    color: "var(--text)",
                    textAlign: "left",
                    fontWeight: 650,
                  }}
                >
                  {profileForm.technique}
                </button>
                {techniqueMenuOpen && (
                  <div
                    style={{
                      position: "absolute",
                      top: "calc(100% + 8px)",
                      left: 0,
                      zIndex: 20,
                      width: "min(560px, calc(100vw - 48px))",
                      display: "grid",
                      gridTemplateColumns: "190px minmax(0, 1fr)",
                      gap: 0,
                      overflow: "hidden",
                      borderRadius: 12,
                      border: "1px solid rgba(255,255,255,0.12)",
                      background: "rgba(5,5,5,0.98)",
                      boxShadow: "0 22px 60px rgba(0,0,0,0.68)",
                    }}
                  >
                    <div style={{ padding: 6, borderRight: "1px solid rgba(255,255,255,0.08)" }}>
                      {techniqueOptions.map((technique) => (
                        <button
                          key={technique}
                          type="button"
                          onMouseEnter={() => setHoveredTechnique(technique)}
                          onFocus={() => setHoveredTechnique(technique)}
                          onClick={() => {
                            setProfileForm((current) => ({ ...current, technique }));
                            setHoveredTechnique(technique);
                            setTechniqueMenuOpen(false);
                          }}
                          style={{
                            width: "100%",
                            padding: "10px 11px",
                            borderRadius: 8,
                            background: profileForm.technique === technique || hoveredTechnique === technique ? "rgba(255,255,255,0.075)" : "transparent",
                            color: profileForm.technique === technique ? "var(--text)" : "var(--text-secondary)",
                            textAlign: "left",
                            fontSize: 12.5,
                            fontWeight: 760,
                          }}
                        >
                          {technique}
                        </button>
                      ))}
                    </div>
                    <div style={{ padding: 14 }}>
                      <div style={{ color: "var(--text)", fontSize: 14, fontWeight: 820 }}>{hoveredTechnique}</div>
                      <p style={{ color: "var(--text-secondary)", fontSize: 12.5, lineHeight: 1.55, marginTop: 8 }}>
                        {techniqueGuides[hoveredTechnique].summary}
                      </p>
                      <p style={{ color: "var(--muted)", fontSize: 11.5, lineHeight: 1.5, marginTop: 10 }}>
                        {techniqueGuides[hoveredTechnique].bestFor}
                      </p>
                    </div>
                  </div>
                )}
              </label>
            </div>

            <button className="btn-primary" type="submit" style={{ width: "fit-content", display: "inline-flex", alignItems: "center", gap: 8, padding: "11px 15px" }}>
              <Sparkles size={15} />
              {planLoading ? "Generating..." : "Generate my path"}
            </button>
            {planStatus && (
              <div style={{ color: "var(--text-secondary)", fontSize: 12.5, lineHeight: 1.5 }}>
                {planStatus}
              </div>
            )}
          </form>
        </Panel>
      </div>
    );
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 22, width: "100%" }}>
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}>
        <div style={{ display: "inline-flex", alignItems: "center", gap: 8, padding: "6px 10px", borderRadius: 999, background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)", color: "var(--text-secondary)", fontSize: 11, fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 12 }}>
          <Clock3 size={13} />
          Student Time Management
        </div>
        <h1 style={{ fontSize: 26, fontWeight: 850, letterSpacing: 0, color: "var(--text)" }}>
          {state.profile.name}&apos;s Daily Path
        </h1>
        <p style={{ color: "var(--muted)", fontSize: 14, marginTop: 4 }}>
          {state.profile.goal} plan for {state.profile.targetRole}, shaped by {state.profile.technique}. Complete today&apos;s tasks to keep your streak alive.
        </p>
      </motion.div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: 14 }}>
        {stats.map(({ label, value, icon: Icon }, index) => (
          <Panel key={label} delay={index * 0.05} style={{ padding: 18, minHeight: 116 }}>
            <Icon size={18} color="#D8D8D8" />
            <div style={{ color: "var(--text)", fontSize: 24, fontWeight: 850, marginTop: 12 }}>{value}</div>
            <div style={{ color: "var(--muted)", fontSize: 11, fontWeight: 750, textTransform: "uppercase", letterSpacing: "0.05em" }}>{label}</div>
          </Panel>
        ))}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: 14, alignItems: "start" }}>
        <Panel delay={0.1} style={{ padding: 20 }}>
          <SectionTitle title={`Day ${activeDay} Tasks`} subtitle="AI gives the roadmap, but you can edit any task before completing it." />
          <div style={{ display: "flex", flexDirection: "column", gap: 9 }}>
            {todayTasks.map((task) => (
              <div key={task.id} style={{ display: "flex", gap: 10, padding: 12, borderRadius: 12, background: task.completed ? "rgba(255,255,255,0.055)" : "rgba(255,255,255,0.035)", border: "1px solid rgba(255,255,255,0.07)", width: "100%" }}>
                <button type="button" onClick={() => toggleTask(task.id)} style={{ width: 26, height: 26, flex: "0 0 auto", display: "grid", placeItems: "center", background: "transparent", color: "#D8D8D8", padding: 0 }}>
                  {task.completed ? <CheckCircle2 size={16} /> : <Circle size={16} />}
                </button>
                {editingTaskId === task.id ? (
                  <div style={{ minWidth: 0, flex: 1, display: "grid", gap: 8 }}>
                    <input value={editForm.title} onChange={(event) => setEditForm((current) => ({ ...current, title: event.target.value }))} />
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 8 }}>
                      <select value={editForm.category} onChange={(event) => setEditForm((current) => ({ ...current, category: event.target.value as Category }))}>
                        {categories.map((category) => <option key={category}>{category}</option>)}
                      </select>
                      <select value={editForm.matrix} onChange={(event) => setEditForm((current) => ({ ...current, matrix: event.target.value as Matrix }))}>
                        {matrixOptions.map((matrix) => <option key={matrix}>{matrix}</option>)}
                      </select>
                      <input type="number" min={10} step={5} value={editForm.minutes} onChange={(event) => setEditForm((current) => ({ ...current, minutes: Number(event.target.value) }))} />
                    </div>
                    <div style={{ display: "flex", gap: 8 }}>
                      <button className="btn-primary" type="button" onClick={() => saveEditedTask(task.id)} style={{ padding: "8px 11px" }}>Save</button>
                      <button className="btn-ghost" type="button" onClick={() => setEditingTaskId("")} style={{ padding: "8px 11px" }}>Cancel</button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div style={{ color: "var(--text)", fontSize: 13, fontWeight: 760, textDecoration: task.completed ? "line-through" : "none" }}>{task.title}</div>
                      <div style={{ color: "var(--muted)", fontSize: 11.5, marginTop: 3 }}>{task.category} / {task.matrix} / {task.minutes} min</div>
                    </div>
                    <button className="btn-ghost" type="button" onClick={() => startEditingTask(task)} style={{ alignSelf: "flex-start", padding: "7px 10px", fontSize: 12 }}>Edit</button>
                  </>
                )}
              </div>
            ))}
          </div>
        </Panel>

        <Panel delay={0.15} style={{ padding: 20 }}>
          <SectionTitle title="Today&apos;s Time Blocks" subtitle="Generated from pending tasks using Eat That Frog, Pomodoro, and time blocking." />
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {schedule.length ? schedule.map((item) => (
              <div key={`${item.time}-${item.title}`} style={{ display: "grid", gridTemplateColumns: "86px minmax(0, 1fr) auto", gap: 12, alignItems: "center", padding: 13, borderRadius: 12, background: "rgba(255,255,255,0.035)", border: "1px solid rgba(255,255,255,0.07)" }}>
                <span style={{ color: "var(--text)", fontSize: 13, fontWeight: 800 }}>{item.time}</span>
                <div style={{ minWidth: 0 }}>
                  <div style={{ color: "var(--text)", fontSize: 13.5, fontWeight: 780 }}>{item.title}</div>
                  <div style={{ color: "var(--text-secondary)", fontSize: 12, marginTop: 2 }}>{item.detail}</div>
                </div>
                <span style={{ padding: "5px 9px", borderRadius: 999, background: "rgba(255,255,255,0.055)", border: "1px solid rgba(255,255,255,0.08)", color: "var(--text-secondary)", fontSize: 11, fontWeight: 760, whiteSpace: "nowrap" }}>{item.tag}</span>
              </div>
            )) : (
              <div style={{ padding: 18, borderRadius: 12, background: "rgba(255,255,255,0.035)", border: "1px solid rgba(255,255,255,0.07)", color: "var(--text-secondary)", fontSize: 13 }}>
                Daily lesson complete. Your streak has been recorded for today.
              </div>
            )}
          </div>
        </Panel>

        <Panel delay={0.2} style={{ padding: 20 }}>
          <SectionTitle title="Add Bonus Task" subtitle="Extra practice stays on the active journey day." />
          <form onSubmit={addTask} style={{ display: "grid", gap: 10 }}>
            <input value={taskForm.title} onChange={(event) => setTaskForm((current) => ({ ...current, title: event.target.value }))} placeholder="Example: Practice Python interview questions" />
            <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 10 }}>
              <select value={taskForm.category} onChange={(event) => setTaskForm((current) => ({ ...current, category: event.target.value as Category }))}>
                {categories.map((category) => <option key={category}>{category}</option>)}
              </select>
              <select value={taskForm.matrix} onChange={(event) => setTaskForm((current) => ({ ...current, matrix: event.target.value as Matrix }))}>
                {matrixOptions.map((matrix) => <option key={matrix}>{matrix}</option>)}
              </select>
            </div>
            <div style={{ display: "flex", gap: 10 }}>
              <input type="number" min={10} step={5} value={taskForm.minutes} onChange={(event) => setTaskForm((current) => ({ ...current, minutes: Number(event.target.value) }))} />
              <button className="btn-primary" type="submit" style={{ display: "inline-flex", alignItems: "center", gap: 8, padding: "10px 14px", whiteSpace: "nowrap" }}>
                <Plus size={15} />
                Add
              </button>
            </div>
          </form>
        </Panel>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: 14 }}>
        <Panel delay={0.25} style={{ padding: 20 }}>
          <SectionTitle title="Streak Path" subtitle="Each completed day adds one streak mark." />
          <div style={{ display: "grid", gridTemplateColumns: "repeat(7, minmax(0, 1fr))", gap: 8 }}>
            {Array.from({ length: 7 }, (_, index) => {
              const day = index + 1;
              const complete = day < activeDay || (day === activeDay && pendingToday.length === 0);
              return (
                <div key={day} style={{ minHeight: 68, display: "grid", placeItems: "center", borderRadius: 12, background: complete ? "rgba(255,255,255,0.09)" : "rgba(255,255,255,0.035)", border: "1px solid rgba(255,255,255,0.07)" }}>
                  <div style={{ textAlign: "center" }}>
                    <Flame size={16} color={complete ? "#F4F4F4" : "var(--muted)"} />
                    <div style={{ color: complete ? "var(--text)" : "var(--muted)", fontSize: 11, fontWeight: 800, marginTop: 4 }}>Day {day}</div>
                  </div>
                </div>
              );
            })}
          </div>
        </Panel>

        <Panel delay={0.3} style={{ padding: 20 }}>
          <SectionTitle title="Preparation Status" subtitle="Quick scan of applications, focus, and progress." />
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(130px, 1fr))", gap: 10 }}>
            {preparationStats.map(({ label, value, icon: Icon }) => (
              <div key={label} style={{ padding: 13, borderRadius: 12, background: "rgba(255,255,255,0.035)", border: "1px solid rgba(255,255,255,0.07)", minHeight: 100 }}>
                <Icon size={16} color="#D8D8D8" />
                <div style={{ color: "var(--text)", fontSize: 21, fontWeight: 850, marginTop: 10 }}>{value}</div>
                <div style={{ color: "var(--muted)", fontSize: 11, fontWeight: 750, textTransform: "uppercase", letterSpacing: "0.05em" }}>{label}</div>
              </div>
            ))}
          </div>
        </Panel>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: 14 }}>
        <Panel delay={0.35} style={{ padding: 20 }}>
          <SectionTitle title="Eisenhower Matrix" subtitle="Generated from today&apos;s task priorities." />
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 10 }}>
            {matrixGroups.map((item) => (
              <div key={item.title} style={{ padding: 13, borderRadius: 12, background: "rgba(255,255,255,0.035)", border: "1px solid rgba(255,255,255,0.07)", minHeight: 100 }}>
                <div style={{ color: "var(--text)", fontSize: 13, fontWeight: 800 }}>{item.title}</div>
                <div style={{ color: "var(--text-secondary)", fontSize: 12, marginTop: 7, lineHeight: 1.45 }}>{item.text}</div>
                <div style={{ color: "var(--muted)", fontSize: 10.5, fontWeight: 760, textTransform: "uppercase", letterSpacing: "0.05em", marginTop: 9 }}>{item.tone}</div>
              </div>
            ))}
          </div>
        </Panel>

        <Panel delay={0.4} style={{ padding: 20 }}>
          <SectionTitle title="Journey Controls" subtitle="Use reset when you want to answer the onboarding questions again." />
          <button className="btn-ghost" type="button" onClick={resetJourney} style={{ display: "inline-flex", alignItems: "center", gap: 8, padding: "10px 14px" }}>
            <RotateCcw size={15} />
            Reset journey
          </button>
        </Panel>
      </div>
    </div>
  );
}
