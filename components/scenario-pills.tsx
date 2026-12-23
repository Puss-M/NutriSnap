"use client";

import { Store, UtensilsCrossed, ShoppingBag, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export interface Scenario {
  id: "convenience_store" | "canteen" | "takeout";
  label: string;
  hint: string;
  icon: LucideIcon;
}

export const SCENARIOS: Scenario[] = [
  {
    id: "convenience_store",
    label: "便利店",
    hint: "看配料表与蛋白质含量：茶叶蛋、无糖酸奶、即食鸡胸肉通常更稳。",
    icon: Store,
  },
  {
    id: "canteen",
    label: "食堂",
    hint: "一荤一素加一份主食；用小碗盛饭，酱汁少浇一点。",
    icon: UtensilsCrossed,
  },
  {
    id: "takeout",
    label: "外卖",
    hint: "备注少油少盐、酱汁分装；优先有整块蛋白和蔬菜的套餐。",
    icon: ShoppingBag,
  },
];

export type ScenarioId = Scenario["id"];

export function scenarioLabel(id?: string | null): string | undefined {
  return SCENARIOS.find((scenario) => scenario.id === id)?.label;
}

export function scenarioHint(id?: string | null): string | undefined {
  return SCENARIOS.find((scenario) => scenario.id === id)?.hint;
}

interface ScenarioPillsProps {
  selected?: string;
  onSelect: (scenarioId: ScenarioId) => void;
}

export function ScenarioPills({ selected, onSelect }: ScenarioPillsProps) {
  return (
    <div role="radiogroup" aria-label="用餐场景" className="grid grid-cols-3 gap-2.5">
      {SCENARIOS.map((scenario) => {
        const active = selected === scenario.id;
        const Icon = scenario.icon;
        return (
          <button
            key={scenario.id}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onSelect(scenario.id)}
            className={cn(
              "group flex flex-col items-start gap-2.5 rounded-[22px] border px-3.5 py-3.5 text-left transition-all duration-200 active:scale-[0.97]",
              active
                ? "border-ink bg-ink text-[#f3f1ea] shadow-[0_16px_32px_-20px_rgba(23,32,27,0.9)]"
                : "border-line bg-paper text-ink hover:border-ink/20",
            )}
          >
            <span
              className={cn(
                "grid h-8 w-8 place-items-center rounded-full transition-colors",
                active ? "bg-white/[0.12] text-[#e7f0e9]" : "bg-canvas text-ink-soft group-hover:text-ink",
              )}
            >
              <Icon size={16} strokeWidth={1.8} />
            </span>
            <span className="text-[13px] font-medium tracking-tight">{scenario.label}</span>
          </button>
        );
      })}
    </div>
  );
}
