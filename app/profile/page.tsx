"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Check, LogOut } from "lucide-react";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/components/auth-provider";
import {
  calculateBMI,
  calculateNutritionTargets,
  getBMICategory,
  validateUserMetrics,
  type UserMetrics,
} from "@/lib/calculators";
import {
  APP_CONFIG,
  type ActivityLevel as ActivityLevelType,
  type Goal as GoalType,
} from "@/lib/config";
import { getUserProfile, updateUserProfile } from "@/lib/supabase";

const SELECT_CLASS =
  "h-12 w-full appearance-none rounded-2xl border border-line bg-paper px-4 text-[15px] text-ink transition-all duration-200 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/[0.15]";

export default function ProfilePage() {
  const { demo, signOut } = useAuth();
  const [metrics, setMetrics] = useState<UserMetrics>({
    weight: 55,
    height: 164,
    age: 20,
    gender: "女",
    activityLevel: "中度活动 (每周3-5次)",
    goal: "维持",
    bodyFat: undefined,
  });

  const [loading, setLoading] = useState(false);
  const [saved, setSaved] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    let active = true;
    getUserProfile()
      .then((profile) => {
        if (!active) return;
        if (profile && profile.weight) {
          setMetrics({
            weight: profile.weight,
            height: profile.height,
            age: profile.age,
            gender: profile.gender as "男" | "女",
            activityLevel: profile.activity_level as ActivityLevelType,
            goal: profile.goal as GoalType,
            bodyFat: profile.body_fat ?? undefined,
          });
        }
      })
      .catch(() => {
        // Keep defaults; saving will surface any real problem.
      })
      .finally(() => {
        if (active) setHydrated(true);
      });
    return () => {
      active = false;
    };
  }, []);

  const bmi = calculateBMI(metrics.weight, metrics.height);
  const targets = calculateNutritionTargets(metrics);

  const handleSave = async () => {
    const validationErrors = validateUserMetrics(metrics);
    if (validationErrors.length > 0) {
      setErrors(validationErrors);
      return;
    }

    setLoading(true);
    setErrors([]);

    try {
      await updateUserProfile({
        weight: metrics.weight,
        height: metrics.height,
        age: metrics.age,
        gender: metrics.gender,
        activity_level: metrics.activityLevel,
        goal: metrics.goal,
        body_fat: metrics.bodyFat ?? null,
        daily_calories_target: targets.calories,
      });
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch {
      setErrors(["保存失败，请稍后再试。"]);
    } finally {
      setLoading(false);
    }
  };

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
          <h1 className="text-[21px] font-semibold leading-none tracking-tight">个人档案</h1>
          <p className="mt-1.5 text-[12px] text-ink-soft">
            {demo ? "演示档案 · 修改只保存在本机" : "身体数据只用于计算你的每日目标"}
          </p>
        </div>
      </header>

      <section
        aria-label="身体概览"
        className="animate-rise relative mt-6 overflow-hidden rounded-[28px] bg-ink p-5 text-[#f3f1ea] shadow-[0_28px_56px_-32px_rgba(23,32,27,0.7)] [animation-delay:60ms]"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-16 -top-20 h-48 w-48 rounded-full bg-[radial-gradient(circle,rgba(47,154,111,0.5),transparent_66%)]"
        />
        <div className="relative flex items-start justify-between gap-4">
          <div>
            <p className="text-[11px] tracking-[0.14em] text-[#a9bdb1]">BMI</p>
            <p className="tabular mt-2 text-[44px] font-semibold leading-none tracking-[-0.03em]">
              {hydrated ? bmi : "--"}
            </p>
            <p className="mt-2 text-[12px] text-[#c5d3ca]">{getBMICategory(bmi)}</p>
          </div>
          <div className="text-right">
            <p className="text-[11px] tracking-[0.14em] text-[#a9bdb1]">每日目标</p>
            <p className="tabular mt-2 text-[30px] font-semibold leading-none tracking-[-0.02em]">
              {targets.calories}
              <span className="ml-1 text-[12px] font-normal text-[#a9bdb1]">kcal</span>
            </p>
            <p className="tabular mt-2 text-[11.5px] leading-relaxed text-[#c5d3ca]">
              蛋白 {targets.protein} g · 碳水 {targets.carbs} g
              <br />
              脂肪 {targets.fat} g
            </p>
          </div>
        </div>
      </section>

      <section
        aria-labelledby="body-data"
        className="animate-rise mt-4 rounded-[28px] border border-line/80 bg-paper p-5 shadow-[0_1px_0_rgba(23,32,27,0.02),0_26px_52px_-38px_rgba(23,32,27,0.35)] [animation-delay:100ms]"
      >
        <h2 id="body-data" className="text-[15px] font-semibold tracking-tight">
          身体数据
        </h2>
        <p className="mt-1 text-[12px] text-ink-soft">用于估算基础代谢与每日营养目标。</p>

        <div className="mt-5 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="weight" className="mb-1.5 block text-[12px] font-medium text-ink-soft">
                体重 (kg)
              </label>
              <Input
                id="weight"
                type="number"
                inputMode="decimal"
                value={metrics.weight}
                onChange={(e) => setMetrics({ ...metrics, weight: Number(e.target.value) })}
              />
            </div>
            <div>
              <label htmlFor="height" className="mb-1.5 block text-[12px] font-medium text-ink-soft">
                身高 (cm)
              </label>
              <Input
                id="height"
                type="number"
                inputMode="decimal"
                value={metrics.height}
                onChange={(e) => setMetrics({ ...metrics, height: Number(e.target.value) })}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="age" className="mb-1.5 block text-[12px] font-medium text-ink-soft">
                年龄
              </label>
              <Input
                id="age"
                type="number"
                inputMode="numeric"
                value={metrics.age}
                onChange={(e) => setMetrics({ ...metrics, age: Number(e.target.value) })}
              />
            </div>
            <div>
              <label htmlFor="gender" className="mb-1.5 block text-[12px] font-medium text-ink-soft">
                性别
              </label>
              <select
                id="gender"
                value={metrics.gender}
                onChange={(e) => setMetrics({ ...metrics, gender: e.target.value as "男" | "女" })}
                className={SELECT_CLASS}
              >
                <option value="女">女</option>
                <option value="男">男</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="body-fat" className="mb-1.5 block text-[12px] font-medium text-ink-soft">
              体脂率 % <span className="font-normal text-ink-soft/70">（选填）</span>
            </label>
            <Input
              id="body-fat"
              type="number"
              inputMode="decimal"
              placeholder="例如 22；填写后使用 Katch-McArdle 公式"
              value={metrics.bodyFat ?? ""}
              onChange={(e) =>
                setMetrics({
                  ...metrics,
                  bodyFat: e.target.value ? Number(e.target.value) : undefined,
                })
              }
            />
          </div>

          <div>
            <label htmlFor="activity" className="mb-1.5 block text-[12px] font-medium text-ink-soft">
              活动水平
            </label>
            <select
              id="activity"
              value={metrics.activityLevel}
              onChange={(e) =>
                setMetrics({ ...metrics, activityLevel: e.target.value as ActivityLevelType })
              }
              className={SELECT_CLASS}
            >
              {Object.keys(APP_CONFIG.ACTIVITY_FACTORS).map((level) => (
                <option key={level} value={level}>
                  {level}
                </option>
              ))}
            </select>
          </div>

          <div>
            <span className="mb-1.5 block text-[12px] font-medium text-ink-soft">健身目标</span>
            <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="健身目标">
              {Object.keys(APP_CONFIG.MACRO_CONFIGS).map((goal) => {
                const active = metrics.goal === goal;
                return (
                  <button
                    key={goal}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => setMetrics({ ...metrics, goal: goal as GoalType })}
                    className={
                      active
                        ? "rounded-2xl bg-ink py-3 text-[13.5px] font-medium text-[#f3f1ea] transition-all duration-200 active:scale-[0.97]"
                        : "rounded-2xl border border-line bg-paper py-3 text-[13.5px] font-medium text-ink-soft transition-all duration-200 hover:border-ink/20 hover:text-ink active:scale-[0.97]"
                    }
                  >
                    {goal}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {errors.length > 0 && (
          <div
            role="alert"
            className="mt-5 rounded-[16px] border border-fat/30 bg-fat/10 px-3.5 py-2.5 text-[12.5px] leading-relaxed text-ink"
          >
            {errors.map((err, idx) => (
              <p key={idx}>{err}</p>
            ))}
          </div>
        )}

        <button
          type="button"
          onClick={handleSave}
          disabled={loading}
          className="mt-6 flex h-[52px] w-full items-center justify-center gap-2 rounded-[18px] bg-ink text-[15px] font-medium text-[#f3f1ea] shadow-[0_18px_36px_-22px_rgba(23,32,27,0.9)] transition-all duration-200 hover:bg-primary active:scale-[0.985] disabled:pointer-events-none disabled:opacity-60"
        >
          {loading ? "保存中…" : saved ? (
            <>
              <Check size={17} />
              已保存
            </>
          ) : (
            "保存设置"
          )}
        </button>

        <button
          type="button"
          onClick={() => void signOut()}
          className="mt-3 flex h-11 w-full items-center justify-center gap-2 rounded-[16px] text-[13px] text-ink-soft transition-colors hover:bg-ink/[0.04] hover:text-ink"
        >
          <LogOut size={15} />
          {demo ? "退出访客演示" : "退出登录"}
        </button>
      </section>
    </div>
  );
}
