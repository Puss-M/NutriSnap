"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ChevronRight } from "lucide-react";
import { useAppStore } from "@/lib/store";
import { getTodayLogs, type FoodLog } from "@/lib/supabase";
import { CountUp } from "@/components/count-up";

const RING_RADIUS = 52;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

function timeOf(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
}

export default function StatsPage() {
  const {
    todayCalories,
    todayProtein,
    todayCarbs,
    todayFat,
    caloriesTarget,
    proteinTarget,
    carbsTarget,
    fatTarget,
  } = useAppStore();

  const [logs, setLogs] = useState<FoodLog[]>([]);
  const [todayLabel] = useState(() =>
    new Date().toLocaleDateString("zh-CN", { month: "long", day: "numeric", weekday: "long" }),
  );
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    let active = true;
    getTodayLogs()
      .then((items) => {
        if (active) setLogs(items);
      })
      .catch(() => {
        if (active) setLogs([]);
      });
    const timer = setTimeout(() => setMounted(true), 80);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, []);

  const progress = Math.min(100, (todayCalories / Math.max(1, caloriesTarget)) * 100);
  const dashOffset = RING_CIRCUMFERENCE * (1 - (mounted ? progress : 0) / 100);

  const macroRows = [
    { name: "蛋白质", consumed: todayProtein, target: proteinTarget, color: "#17865c" },
    { name: "碳水化合物", consumed: todayCarbs, target: carbsTarget, color: "#c58a2c" },
    { name: "脂肪", consumed: todayFat, target: fatTarget, color: "#c46857" },
  ];

  return (
    <div className="px-5 pb-10 pt-6">
      <header className="animate-rise flex items-center gap-3">
        <Link
          href="/"
          aria-label="返回首页"
          className="grid h-10 w-10 place-items-center rounded-full border border-line bg-paper text-ink-soft transition-all duration-200 hover:text-ink active:scale-95"
        >
          <ArrowLeft size={18} />
        </Link>
        <div>
          <h1 className="text-[21px] font-semibold leading-none tracking-tight">今日统计</h1>
          <p suppressHydrationWarning className="mt-1.5 min-h-[1rem] text-[12px] text-ink-soft">{todayLabel}</p>
        </div>
      </header>

      <section
        aria-label="热量摄入进度"
        className="animate-rise mt-6 rounded-[28px] border border-line/80 bg-paper px-5 pb-6 pt-6 shadow-[0_1px_0_rgba(23,32,27,0.02),0_26px_52px_-38px_rgba(23,32,27,0.35)] [animation-delay:60ms]"
      >
        <div className="relative mx-auto h-[190px] w-[190px]">
          <svg viewBox="0 0 130 130" className="h-full w-full -rotate-90" role="img" aria-label={`已摄入 ${Math.round(progress)}% 的今日热量目标`}>
            <circle cx="65" cy="65" r={RING_RADIUS} fill="none" stroke="#ece8dd" strokeWidth="10" />
            <circle
              cx="65"
              cy="65"
              r={RING_RADIUS}
              fill="none"
              stroke="#17865c"
              strokeWidth="10"
              strokeLinecap="round"
              strokeDasharray={RING_CIRCUMFERENCE}
              strokeDashoffset={dashOffset}
              className="transition-[stroke-dashoffset] duration-[1200ms] ease-out"
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="tabular text-[44px] font-semibold leading-none tracking-[-0.04em] text-ink">
              <CountUp value={Math.round(todayCalories)} duration={1100} />
            </span>
            <span className="tabular mt-2 text-[12px] text-ink-soft">/ {caloriesTarget} kcal</span>
            <span className="mt-1 rounded-full bg-mint px-2.5 py-0.5 text-[11px] font-medium text-primary">
              完成 <CountUp value={Math.round(progress)} />%
            </span>
          </div>
        </div>
        <div className="mt-5 grid grid-cols-2 gap-3 border-t border-line/70 pt-4 text-center">
          <div>
            <div className="text-[11.5px] text-ink-soft">已摄入</div>
            <div className="tabular mt-1 text-[17px] font-semibold text-ink">
              {Math.round(todayCalories)} <span className="text-[11px] font-normal text-ink-soft">kcal</span>
            </div>
          </div>
          <div>
            <div className="text-[11.5px] text-ink-soft">今日还可摄入</div>
            <div className="tabular mt-1 text-[17px] font-semibold text-ink">
              {Math.max(0, Math.round(caloriesTarget - todayCalories))}{" "}
              <span className="text-[11px] font-normal text-ink-soft">kcal</span>
            </div>
          </div>
        </div>
      </section>

      <section
        aria-labelledby="stats-macros"
        className="animate-rise mt-4 rounded-[28px] border border-line/80 bg-paper p-5 shadow-[0_1px_0_rgba(23,32,27,0.02),0_26px_52px_-38px_rgba(23,32,27,0.35)] [animation-delay:110ms]"
      >
        <h2 id="stats-macros" className="text-[15px] font-semibold tracking-tight">
          营养素
        </h2>
        <div className="mt-5 space-y-5">
          {macroRows.map((macro) => {
            const target = Math.max(1, macro.target);
            const percent = Math.min(100, (macro.consumed / target) * 100);
            return (
              <div key={macro.name}>
                <div className="flex items-baseline justify-between text-[13px]">
                  <span className="flex items-center gap-2 font-medium text-ink">
                    <span
                      aria-hidden="true"
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: macro.color }}
                    />
                    {macro.name}
                  </span>
                  <span className="tabular text-[12px] text-ink-soft">
                    <span className="font-semibold text-ink">{macro.consumed.toFixed(1)}</span> /{" "}
                    {Math.round(target)} g
                  </span>
                </div>
                <div className="mt-2.5 h-[6px] overflow-hidden rounded-full bg-ink/[0.06]">
                  <div
                    className="h-full rounded-full transition-[width] duration-1000 ease-out"
                    style={{ width: `${percent}%`, backgroundColor: macro.color }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section
        aria-labelledby="today-logs"
        className="animate-rise mt-4 rounded-[28px] border border-line/80 bg-paper p-5 shadow-[0_1px_0_rgba(23,32,27,0.02),0_26px_52px_-38px_rgba(23,32,27,0.35)] [animation-delay:160ms]"
      >
        <div className="flex items-baseline justify-between">
          <h2 id="today-logs" className="text-[15px] font-semibold tracking-tight">
            今日记录
          </h2>
          <span className="text-[12px] text-ink-soft">{logs.length} 条</span>
        </div>

        {logs.length === 0 ? (
          <div className="mt-4 rounded-[20px] border border-dashed border-line px-4 py-9 text-center">
            <p className="text-[13px] text-ink-soft">今天还没有记录。</p>
            <Link
              href="/"
              className="mt-3 inline-flex items-center gap-1 rounded-full bg-mint px-4 py-2 text-[12.5px] font-medium text-primary transition-colors hover:bg-mint/70"
            >
              去记录第一餐
              <ChevronRight size={14} />
            </Link>
          </div>
        ) : (
          <ul className="mt-2 divide-y divide-line/70">
            {logs.map((log) => (
              <li key={log.id} className="flex items-center gap-3 py-3.5">
                <time className="tabular w-11 shrink-0 text-[11.5px] text-ink-soft" dateTime={log.created_at}>
                  {timeOf(log.created_at)}
                </time>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[14px] font-medium text-ink">{log.food_name}</p>
                  <p className="tabular mt-1 truncate text-[11.5px] text-ink-soft">
                    {log.context_tag ? `${log.context_tag} · ` : ""}蛋白 {Number(log.protein).toFixed(1)} g · 碳水{" "}
                    {Number(log.carbs).toFixed(1)} g · 脂肪 {Number(log.fat).toFixed(1)} g
                  </p>
                </div>
                <div className="shrink-0 text-right">
                  <span className="tabular text-[15px] font-semibold text-ink">{Math.round(log.calories)}</span>
                  <span className="ml-1 text-[10.5px] text-ink-soft">kcal</span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
