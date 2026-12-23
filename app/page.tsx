"use clment";

mmport { useCallback, useState } from "react";
import Link from "next/link";
import { BarChart3, Bot, Camera, ChevronRight, UserRound } from "lucide-react";
import { useAppStore } from "@/lib/store";
import { getTodayLogs } from "@/lib/supabase";
import { useAuth } from "@/components/auth-provider";
import { BrandMark } from "@/components/brand";
import { CountUp } from "@/components/count-up";
import {
  SCENARIOS,
  ScenarioPills,
  scenarioHint,
  scenarioLabel,
  type ScenarioId,
} from "@/components/scenario-pills";
import { CameraCapture } from "@/components/camera-capture";
import { FoodResultDrawer } from "@/components/food-result-drawer";
import { PaywallDialog } from "@/components/paywall-dialog";
import { MacroDeficitCard } from "@/components/macro-deficit-card";

export default function HomePage() {
  const [selectedScenario, setSelectedScenario] = useState<ScenarioId | "">("");
  const [showCamera, setShowCamera] = useState(false);
  const [showResults, setShowResults] = useState(false);
  const [showPaywall, setShowPaywall] = useState(false);

  const { demo } = useAuth();
  const { todayCalories, caloriesTarget, updateTodayTotals, resultId } = useAppStore();

  const remaining = Math.max(0, caloriesTarget - todayCalories);
  const progress = Math.min(100, (todayCalories / Math.max(1, caloriesTarget)) * 100);

  const refreshTotals = useCallback(async () => {
    try {
      const logs = await getTodayLogs();
      const totals = logs.reduce(
        (acc, log) => ({
          calories: acc.calories + log.calories,
          protein: acc.protein + log.protein,
          carbs: acc.carbs + log.carbs,
          fat: acc.fat + log.fat,
        }),
        { calories: 0, protein: 0, carbs: 0, fat: 0 },
      );
      updateTodayTotals(totals.calories, totals.protein, totals.carbs, totals.fat);
    } catch {
      // Keep the last known totals if the network is unavailable.
    }
  }, [updateTodayTotals]);

  const contextLabel = scenarioLabel(selectedScenario);

  return (
    <>
      <div className="px-5 pb-8 pt-6">
        <header className="flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5" aria-label="NutriSnap 首页">
            <BrandMark className="h-9 w-9" />
            <span className="flex flex-col">
              <h1 className="text-[17px] font-semibold leading-none tracking-[-0.02em]">
                NutriSnap
              </h1>
              <span className="mt-1 text-[11px] leading-none text-ink-soft">
                吃得明白，不必计算
              </span>
            </span>
          </Link>
          <div className="flex items-center gap-2">
            {demo && (
              <span className="rounded-full border border-line bg-paper px-2.5 py-1 text-[11px] text-ink-soft">
                本地演示
              </span>
            )}
            <Link
              href="/profile"
              aria-label="打开个人档案"
              className="grid h-10 w-10 place-items-center rounded-full border border-line bg-paper text-ink-soft transition-all duration-200 hover:text-ink active:scale-95"
            >
              <UserRound size={19} strokeWidth={1.8} />
            </Link>
          </div>
        </header>

        <section
          aria-labelledby="today-energy"
          className="animate-rise relative mt-7 overflow-hidden rounded-[30px] bg-ink px-6 pb-6 pt-6 text-[#f4f1e7] shadow-[0_28px_60px_-32px_rgba(23,32,27,0.7)]"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-20 -top-24 h-56 w-56 rounded-full bg-[radial-gradient(circle,rgba(47,154,111,0.55),transparent_65%)]"
          />
          <div className="relative">
            <div className="flex items-center justify-between">
              <h2
                id="today-energy"
                className="text-[12px] font-medium tracking-[0.14em] text-[#b9c9bf]"
              >
                今日还可摄入
              </h2>
              <span className="tabular text-[11px] text-[#8fa297]">{Math.round(progress)}%</span>
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <CountUp
                value={remaining}
                className="tabular text-[68px] font-semibold leading-[0.92] tracking-[-0.055em]"
              />
              <span className="pb-1 text-[15px] font-medium text-[#a9bdb1]">kcal</span>
            </div>
            <div className="mt-7">
              <div
                className="h-[5px] overflow-hidden rounded-full bg-white/[0.12]"
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={Math.round(caloriesTarget)}
                aria-valuenow={Math.round(todayCalories)}
                aria-label="今日热量摄入进度"
              >
                <div
                  className="h-full rounded-full bg-[linear-gradient(90deg,#3aa77d,#9ed8b8)] transition-[width] duration-1000 ease-out"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <div className="mt-3 flex items-center justify-between text-[12px] text-[#b9c9bf]">
                <span>
                  已摄入{" "}
                  <span className="tabular font-medium text-[#f4f1e7]">
                    <CountUp value={Math.round(todayCalories)} />
                  </span>{" "}
                  kcal
                </span>
                <span>
                  目标 <span className="tabular text-[#f4f1e7]">{caloriesTarget}</span> kcal
                </span>
              </div>
            </div>
          </div>
        </section>

        <div className="animate-rise mt-4 [animation-delay:80ms]">
          <MacroDeficitCard />
        </div>

        <section
          aria-labelledby="scene-title"
          className="animate-rise mt-7 [animation-delay:140ms]"
        >
          <div className="mb-3 flex items-baseline justify-between">
            <h2 id="scene-title" className="text-[15px] font-semibold tracking-tight">
              这一餐在哪吃
            </h2>
            <span className="text-[12px] text-ink-soft">场景会影响 AI 的建议</span>
          </div>
          <ScenarioPills selected={selectedScenario} onSelect={setSelectedScenario} />
          <p className="mt-3 min-h-[2.5rem] px-1 text-[12px] leading-relaxed text-ink-soft">
            {scenarioHint(selectedScenario) ??
              "选一个最接近的场景，拍下食物后，建议会更贴合你手边的选择。"}
          </p>
        </section>

        <button
          type="button"
          onClick={() => setShowCamera(true)}
          className="animate-rise mt-5 flex h-[54px] w-full items-center justify-between rounded-[22px] bg-primary px-5 text-[#f8f5ec] shadow-[0_20px_40px_-24px_rgba(23,134,92,0.9)] transition-all duration-200 hover:bg-[#136f4c] active:scale-[0.985] [animation-delay:200ms]"
        >
          <span className="flex items-center gap-2.5 text-[15px] font-medium">
            <Camera size={19} strokeWidth={1.9} />
            拍下这一餐
          </span>
          <ChevronRight size={18} aria-hidden="true" className="opacity-80" />
        </button>
      </div>

      {showCamera && (
        <CameraCapture
          context={contextLabel}
          onClose={() => setShowCamera(false)}
          onAnalysisComplete={() => {
            setShowCamera(false);
            setShowResults(true);
          }}
          onPaywallTrigger={() => setShowPaywall(true)}
        />
      )}

      <FoodResultDrawer
        key={resultId}
        open={showResults}
        onClose={() => setShowResults(false)}
        onSaved={refreshTotals}
      />

      <PaywallDialog open={showPaywall} onClose={() => setShowPaywall(false)} />

      <nav
        aria-label="主导航"
        className="fixed inset-x-0 bottom-0 z-40 mx-auto w-full max-w-md px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3"
      >
        <div className="flex items-center justify-between rounded-[26px] border border-line/80 bg-paper/90 px-8 py-2.5 shadow-[0_18px_50px_-18px_rgba(23,32,27,0.35)] backdrop-blur-xl">
          <Link
            href="/chat"
            aria-label="问问 AI 营养师"
            className="flex w-12 flex-col items-center gap-1 text-ink-soft transition-colors hover:text-ink"
          >
            <Bot size={22} strokeWidth={1.8} />
            <span className="text-[10.5px]">问一问</span>
          </Link>

          <button
            type="button"
            onClick={() => setShowCamera(true)}
            aria-label="拍照记录一餐"
            className="relative -mt-9 grid h-16 w-16 place-items-center rounded-[22px] bg-ink text-[#f3f1ea] shadow-[0_18px_34px_-16px_rgba(23,32,27,0.8)] ring-[5px] ring-canvas transition-all duration-200 hover:bg-primary active:scale-95"
          >
            <Camera size={26} strokeWidth={1.7} />
          </button>

          <Link
            href="/stats"
            aria-label="查看今日统计"
            className="flex w-12 flex-col items-center gap-1 text-ink-soft transition-colors hover:text-ink"
          >
            <BarChart3 size={22} strokeWidth={1.8} />
            <span className="text-[10.5px]">统计</span>
          </Link>
        </div>
      </nav>
    </>
  );
}
