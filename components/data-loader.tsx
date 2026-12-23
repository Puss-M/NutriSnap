"use client";

import { useEffect } from "react";
import { getTodayLogs, getUserProfile } from "@/lib/supabase";
import { useAppStore } from "@/lib/store";
import { calculateNutritionTargets, type UserMetrics } from "@/lib/calculators";
import type { ActivityLevel, Goal } from "@/lib/config";

export function DataLoader({ children }: { children: React.ReactNode }) {
  const { updateTodayTotals, setCaloriesTarget, setMacroTargets, setVIP } = useAppStore();

  useEffect(() => {
    let active = true;

    async function loadData() {
      try {
        const profile = await getUserProfile();
        if (!active) return;

        if (profile) {
          setVIP(Boolean(profile.is_vip));

          if (profile.weight && profile.height && profile.age) {
            const targets = calculateNutritionTargets({
              weight: profile.weight,
              height: profile.height,
              age: profile.age,
              gender: profile.gender as "男" | "女",
              activityLevel: profile.activity_level as ActivityLevel,
              goal: profile.goal as Goal,
              bodyFat: profile.body_fat ?? undefined,
            } satisfies UserMetrics);

            // Fall back to the stored target if the formula produced anything odd.
            if (Number.isFinite(targets.calories) && targets.calories > 0) {
              setCaloriesTarget(profile.daily_calories_target || targets.calories);
              setMacroTargets(
                Number.isFinite(targets.protein) ? targets.protein : 66,
                Number.isFinite(targets.carbs) ? targets.carbs : 316,
                Number.isFinite(targets.fat) ? targets.fat : 57,
              );
            } else {
              setCaloriesTarget(profile.daily_calories_target || 2000);
              setMacroTargets(66, 316, 57);
            }
          } else {
            setCaloriesTarget(profile.daily_calories_target || 2000);
            setMacroTargets(66, 316, 57);
          }
        }

        const logs = await getTodayLogs();
        if (!active) return;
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
        // Keep the default targets rendered; the screen stays usable offline.
      }
    }

    void loadData();
    return () => {
      active = false;
    };
  }, [updateTodayTotals, setCaloriesTarget, setMacroTargets, setVIP]);

  return <>{children}</>;
}
