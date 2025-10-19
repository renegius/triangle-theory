'use client';
/*
  Triangle Theory — React MVP
  - Single-file React component you can drop into a Next.js (app router) or Vite + React project.
  - Uses Tailwind classes only (no external UI libs) so it runs anywhere.
  - Includes: Hero, Triangle explainer, Calorie & Macro Calculator, simple FAQ, footer.
*/

import { useEffect, useMemo, useState } from "react";

// --- helpers ---------------------------------------------------------------
const cmToM = (cm) => cm / 100;

function mifflinStJeor({ sex, weightKg, heightCm, age }) {
  // weight in kg, height in cm, age in years
  // Male: BMR = 10W + 6.25H - 5A + 5
  // Female: BMR = 10W + 6.25H - 5A - 161
  const base = 10 * weightKg + 6.25 * heightCm - 5 * age;
  return sex === "male" ? base + 5 : base - 161;
}

const activityMap = {
  sedentary: 1.2,
  light: 1.375, // 1-3 days/week
  moderate: 1.55, // 3-5 days/week
  active: 1.725, // 6-7 days/week
  athlete: 1.9, // intense + physical job
};

function clamp(n, min, max) { return Math.min(max, Math.max(min, n)); }

function round(n, d = 0) {
  const p = Math.pow(10, d);
  return Math.round(n * p) / p;
}

function calcMacros({ calories, weightKg, goal }) {
  // Protein: default 1.8 g/kg (cut 2.0; bulk 1.6)
  // Fat: 0.8 g/kg (cut 0.7; bulk 0.9)
  // Carbs fill remaining calories
  const proteinGPerKg = goal === "cut" ? 2.0 : goal === "bulk" ? 1.6 : 1.8;
  const fatGPerKg = goal === "cut" ? 0.7 : goal === "bulk" ? 0.9 : 0.8;
  const proteinG = proteinGPerKg * weightKg;
  const fatG = fatGPerKg * weightKg;
  const proteinCal = proteinG * 4;
  const fatCal = fatG * 9;
  const carbsCal = clamp(calories - (proteinCal + fatCal), 0, 99999);
  const carbsG = carbsCal / 4;
  return {
    proteinG: round(proteinG),
    fatG: round(fatG),
    carbsG: round(carbsG),
  };
}

function goalAdjustment(goal) {
  // Recomp: 0% (or +/- 5% slider)
  // Cut: -15%
  // Bulk: +10%
  if (goal === "cut") return -0.15;
  if (goal === "bulk") return 0.10;
  return 0.0;
}

// --- components -----------------------------------------------------------
function Pill({ children }) {
  return (
    <span className="inline-flex items-center rounded-full bg-white/10 px-3 py-1 text-sm font-medium text-white ring-1 ring-white/20">
      {children}
    </span>
  );
}

function TriangleSVG() {
  return (
    <svg viewBox="0 0 200 180" className="mx-auto h-40 w-40 text-indigo-300">
      <defs>
        <linearGradient id="grad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="currentColor" stopOpacity="0.9" />
          <stop offset="100%" stopColor="currentColor" stopOpacity="0.2" />
        </linearGradient>
      </defs>
      <polygon points="100,10 190,170 10,170" fill="url(#grad)" stroke="currentColor" strokeWidth="2" />
      <text x="100" y="22" textAnchor="middle" className="fill-indigo-200" fontSize="10">Diet</text>
      <text x="178" y="165" textAnchor="middle" className="fill-indigo-200" fontSize="10">Gym</text>
      <text x="22" y="165" textAnchor="middle" className="fill-indigo-200" fontSize="10">Cardio</text>
    </svg>
  );
}

function Stat({ label, value, unit }) {
  return (
    <div className="rounded-xl border border-white/10 bg-white/5 p-4">
      <div className="text-sm text-white/70">{label}</div>
      <div className="text-2xl font-semibold text-white">{value}{unit && <span className="text-white/70 text-base"> {unit}</span>}</div>
    </div>
  );
}

function InputRow({ label, children }) {
  return (
    <label className="mb-3 grid items-center gap-2 md:grid-cols-3">
      <span className="text-sm text-white/80">{label}</span>
      <div className="md:col-span-2">{children}</div>
    </label>
  );
}

function NumberInput(props) {
  return (
    <input {...props} type="number" className="w-full rounded-lg border border-white/10 bg-white/10 px-3 py-2 text-white placeholder-white/50 focus:outline-none focus:ring-2 focus:ring-indigo-400" />
  );
}

function Select(props) {
  return (
    <select {...props} className="w-full rounded-lg border border-white/10 bg-white/10 px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-indigo-400">
      {props.children}
    </select>
  );
}

function CalorieCalculator() {
  const [sex, setSex] = useState("male");
  const [age, setAge] = useState(33);
  const [heightCm, setHeightCm] = useState(173);
  const [weightKg, setWeightKg] = useState(75);
  const [activity, setActivity] = useState("moderate");
  const [goal, setGoal] = useState("recomp");
  const [customDelta, setCustomDelta] = useState(0); // -5 to +5 % for recomp fine-tune

  // hydrate from localStorage
  useEffect(() => {
    const saved = localStorage.getItem("tri-calc");
    if (saved) {
      const v = JSON.parse(saved);
      setSex(v.sex ?? "male");
      setAge(v.age ?? 30);
      setHeightCm(v.heightCm ?? 170);
      setWeightKg(v.weightKg ?? 70);
      setActivity(v.activity ?? "moderate");
      setGoal(v.goal ?? "recomp");
      setCustomDelta(v.customDelta ?? 0);
    }
  }, []);

  useEffect(() => {
    const v = { sex, age, heightCm, weightKg, activity, goal, customDelta };
    localStorage.setItem("tri-calc", JSON.stringify(v));
  }, [sex, age, heightCm, weightKg, activity, goal, customDelta]);

  const bmr = useMemo(() => mifflinStJeor({ sex, weightKg, heightCm, age }), [sex, weightKg, heightCm, age]);
  const tdee = useMemo(() => bmr * activityMap[activity], [bmr, activity]);
  const adj = useMemo(() => goal === "recomp" ? customDelta / 100 : goalAdjustment(goal), [goal, customDelta]);
  const targetCalories = useMemo(() => round(tdee * (1 + adj)), [tdee, adj]);
  const macros = useMemo(() => calcMacros({ calories: targetCalories, weightKg, goal }), [targetCalories, weightKg, goal]);

  return (
    <section id="calculator" className="mx-auto max-w-4xl rounded-2xl border border-white/10 bg-white/5 p-6 shadow-xl">
      <h2 className="mb-1 text-2xl font-semibold text-white">Calorie & Macro Calculator</h2>
      <p className="mb-6 text-white/70">Based on Mifflin–St Jeor for BMR, activity multipliers for TDEE, and goal-based macro targets. Save locally in your browser.</p>

      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <InputRow label="Sex">
            <Select value={sex} onChange={(e) => setSex(e.target.value)}>
              <option value="male">Male</option>
              <option value="female">Female</option>
            </Select>
          </InputRow>
          <InputRow label="Age (years)">
            <NumberInput value={age} onChange={(e) => setAge(Number(e.target.value))} min={10} max={100} />
          </InputRow>
          <InputRow label="Height (cm)">
            <NumberInput value={heightCm} onChange={(e) => setHeightCm(Number(e.target.value))} min={120} max={230} />
          </InputRow>
          <InputRow label="Weight (kg)">
            <NumberInput value={weightKg} onChange={(e) => setWeightKg(Number(e.target.value))} min={30} max={200} />
          </InputRow>
        </div>
        <div>
          <InputRow label="Activity">
            <Select value={activity} onChange={(e) => setActivity(e.target.value)}>
              <option value="sedentary">Sedentary (little/no exercise)</option>
              <option value="light">Light (1–3 days/wk)</option>
              <option value="moderate">Moderate (3–5 days/wk)</option>
              <option value="active">Active (6–7 days/wk)</option>
              <option value="athlete">Athlete/very active</option>
            </Select>
          </InputRow>
          <InputRow label="Goal">
            <Select value={goal} onChange={(e) => setGoal(e.target.value)}>
              <option value="cut">Cut (fat loss)</option>
              <option value="recomp">Recomp (maintain/slow recomposition)</option>
              <option value="bulk">Lean bulk</option>
            </Select>
          </InputRow>
          {goal === "recomp" && (
            <InputRow label={`Fine‑tune Recomp (%)`}>
              <div className="flex items-center gap-3">
                <input type="range" min={-5} max={5} step={1} value={customDelta} onChange={(e) => setCustomDelta(Number(e.target.value))} className="w-full" />
                <span className="w-16 text-right text-white">{customDelta}%</span>
              </div>
            </InputRow>
          )}
        </div>
      </div>

      <div className="mt-6 grid gap-4 md:grid-cols-4">
        <Stat label="BMR" value={round(bmr)} unit="kcal" />
        <Stat label="TDEE" value={round(tdee)} unit="kcal" />
        <Stat label="Target" value={targetCalories} unit="kcal" />
        <Stat label="BMI" value={round(weightKg / (cmToM(heightCm) ** 2), 1)} />
      </div>

      <div className="mt-4 grid gap-4 md:grid-cols-3">
        <Stat label="Protein" value={macros.proteinG} unit="g" />
        <Stat label="Fat" value={macros.fatG} unit="g" />
        <Stat label="Carbs" value={macros.carbsG} unit="g" />
      </div>

      <p className="mt-4 text-xs text-white/60">Disclaimer: estimates only; adjust with weekly averages and body measurements.</p>
    </section>
  );
}

export default function Page() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-indigo-900 via-indigo-950 to-black">
      {/* NAV */}
      <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
        <div className="flex items-center gap-3">
          <div className="h-8 w-8 rounded-xl bg-indigo-400/20 ring-1 ring-indigo-300/40" />
          <span className="text-lg font-semibold text-white">Triangle Theory</span>
        </div>
        <nav className="hidden gap-6 text-white/80 md:flex">
          <a href="#idea" className="hover:text-white">Theory</a>
          <a href="#calculator" className="hover:text-white">Calculator</a>
          <a href="#faq" className="hover:text-white">FAQ</a>
        </nav>
      </header>

      {/* HERO */}
      <section className="mx-auto max-w-6xl px-6 py-12">
        <div className="grid items-center gap-10 md:grid-cols-2">
          <div>
            <h1 className="text-4xl font-bold leading-tight text-white md:text-5xl">Recompose your body with the <span className="text-indigo-300">Triangle</span> of <span className="whitespace-nowrap">Gym · Cardio · Diet</span></h1>
            <p className="mt-4 text-white/70">Simple system. Smart tracking. Consistency first. Use the calculator to set realistic calories and macros, then execute with training and conditioning.</p>
            <div className="mt-6 flex flex-wrap gap-2">
              <Pill>Progressive overload</Pill>
              <Pill>Zone 2 & HIIT</Pill>
              <Pill>Protein-centric</Pill>
              <Pill>Sleep & steps</Pill>
            </div>
            <div className="mt-8">
              <a href="#calculator" className="inline-flex items-center rounded-xl bg-indigo-500 px-5 py-3 font-semibold text-white shadow-lg ring-1 ring-white/20 hover:bg-indigo-400">Open Calculator</a>
            </div>
          </div>
          <div className="flex flex-col items-center">
            <TriangleSVG />
            <p className="mt-3 max-w-sm text-center text-white/70">Balance the three edges. Diet sets the direction, gym preserves and builds muscle, cardio improves recovery, health, and energy expenditure.</p>
          </div>
        </div>
      </section>

      {/* IDEA */}
      <section id="idea" className="mx-auto max-w-6xl px-6 py-8">
        <div className="grid gap-6 md:grid-cols-3">
          <div className="rounded-2xl border border-white/10 bg-white/5 p-5">
            <h3 className="text-xl font-semibold text-white">Gym</h3>
            <p className="mt-2 text-white/70">3–5 days/week. Push/Pull/Legs or Upper/Lower. Log lifts, aim for small weekly improvements. Include compound patterns: squat, hinge, push, pull.</p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/5 p-5">
            <h3 className="text-xl font-semibold text-white">Cardio</h3>
            <p className="mt-2 text-white/70">Base with Zone 2 (150–300 min/week) + 1 HIIT session if recovered. Steps 8–12k/day. Use the bike commute to stack effortless volume.</p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/5 p-5">
            <h3 className="text-xl font-semibold text-white">Diet</h3>
            <p className="mt-2 text-white/70">Protein ~1.6–2.2 g/kg, fats 0.7–1.0 g/kg, carbs fill. Use the calculator; adjust 5–10% after 2 weeks based on weight trend and photos.</p>
          </div>
        </div>
      </section>

      <div className="px-6 py-8">
        <CalorieCalculator />
      </div>

      {/* FAQ */}
      <section id="faq" className="mx-auto max-w-6xl px-6 pb-16 pt-8">
        <h2 className="mb-4 text-2xl font-semibold text-white">FAQ</h2>
        <div className="divide-y divide-white/10 rounded-2xl border border-white/10 bg-white/5">
          {[
            ["Is the calculator accurate?", "It provides a strong starting estimate. Track weight and waist weekly; adjust calories by 5–10% if trend is off for 2+ weeks."],
            ["What if I work a physical job?", "Select a higher activity level or use recomp +2–5%. Use step counts and cycling time to sanity-check."],
            ["How do I use macros?", "Hit protein and calories first; fats within target; carbs fill remaining. Distribute across 3–5 meals as you prefer."],
          ].map(([q, a]) => (
            <details key={q} className="px-5 py-4">
              <summary className="cursor-pointer list-none text-white">{q}</summary>
              <p className="mt-2 text-white/70">{a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* FOOTER */}
      <footer className="border-t border-white/10 bg-black/30 py-10">
        <div className="mx-auto max-w-6xl px-6">
          <p className="text-white/60">© {new Date().getFullYear()} Triangle Theory. Built for body recomposition.</p>
        </div>
      </footer>
    </div>
  );
}
