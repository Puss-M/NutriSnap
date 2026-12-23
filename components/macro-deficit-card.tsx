"use client";

import { useAppStore } from "@/lib/store";

const MACROS = [
  { key: "protein", name: "蛋白质", color: "#17865c" },
  { key: "carbs", name: "碳水化合物", color: "#c58a2c" },
  { key: "fat", name: "脂肪", color: "#c46857" },
] as const;

export function MacroDeficitCard() {
  const { todayProtein, todayCarbs, todayFat, proteinTarget, carbsTarget, fatTarget } = useAppStore();

  const consumedByKey = { protein: todayProtein, carbs: todayCarbs, fat: todayFat };
  const targetByKey = { protein: proteinTarget, carbs: carbsTarget, fat: fatTarget };

  return (
    <section
      aria-labelledby="macros-title"
      className="rounded-[28px] border border-line/80 bg-paper p-5 shadow-[0_1px_0_rgba(23,32,27,0.02),0_24px_50px_-38px_rgba(23,32,27,0.35)]"
    >
      <div className="flex items-baseline justify-between">
        <h2 id="macros-title" className="text-[15px] font-semibold tracking-tight">
          营养素
        </h2>
        <span className="text-[12px] text-ink-soft">距离今日目标</span>
      </div>

      <div className="mt-5 space-y-5">
        {MACROS.map((macro) => {
          const consumed = consumedByKey[macro.key];
          const target = Math.max(1, targetByKey[macro.key]);
          const percent = Math.min(100, (consumed / target) * 100);
          const remaining = Math.max(0, target - consumed);
          return (
            <div key={macro.key}>
              <div className="flex items-baseline justify-between gap-3">
                <span className="flex items-center gap-2 text-[13.5px] font-medium text-ink">
                  <span
                    aria-hidden="true"
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: macro.color }}
                  />
                  {macro.name}
                </span>
                <span className="tabular text-[12.5px] text-ink-soft">
                  <span className="font-semibold text-ink">{Math.round(consumed)}</span>
                  <span className="mx-0.5 text-ink-soft/70">/</span>
                  {Math.round(target)} g
                </span>
              </div>
              <div className="mt-2.5 h-[6px] overflow-hidden rounded-full bg-ink/[0.06]">
                <div
                  className="h-full rounded-full transition-[width] duration-1000 ease-out"
                  style={{ width: `${percent}%`, backgroundColor: macro.color }}
                />
              </div>
              <p className="mt-1.5 text-[11.5px] leading-none text-ink-soft">
                {remaining > 0 ? `还差 ${Math.round(remaining)} g` : "已达到今日目标"}
              </p>
            </div>
          );
        })}
      </div>
    </section>
  );
}
