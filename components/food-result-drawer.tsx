"use client";

import { useState } from "react";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import { Slider } from "@/components/ui/slider";
import { CountUp } from "@/components/count-up";
import { AlertCircle, Check, Loader2, Sparkles } from "lucide-react";
import { useAppStore, type RecognizedFood } from "@/lib/store";
import { getDeviceId, isDemoMode, saveFoodLog } from "@/lib/supabase";

interface FoodResultDrawerProps {
  open: boolean;
  onClose: () => void;
  onSaved?: () => void;
}

export function FoodResultDrawer({ open, onClose, onSaved }: FoodResultDrawerProps) {
  const { currentFoods, currentImageUrl, currentContext } = useAppStore();
  // HomePage remounts this drawer (key={resultId}) whenever a new result arrives.
  const [adjustedFoods, setAdjustedFoods] = useState<RecognizedFood[]>(() =>
    currentFoods ? [...currentFoods] : [],
  );
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const handleWeightChange = (index: number, newWeight: number) => {
    setAdjustedFoods((previous) => {
      const original = currentFoods[index];
      if (!original || original.weight_g <= 0) return previous;
      const updated = [...previous];
      const ratio = newWeight / original.weight_g;
      updated[index] = {
        ...updated[index],
        weight_g: newWeight,
        calories: Math.round(original.calories * ratio),
        protein: Math.round(original.protein * ratio * 10) / 10,
        carbs: Math.round(original.carbs * ratio * 10) / 10,
        fat: Math.round(original.fat * ratio * 10) / 10,
      };
      return updated;
    });
  };

  const handleSaveAll = async () => {
    if (adjustedFoods.length === 0) {
      setSaveError("没有可保存的食物数据");
      return;
    }

    setIsSaving(true);
    setSaveError(null);

    try {
      const deviceId = getDeviceId();

      if (isDemoMode()) {
        // Local demo: store directly in this browser, no Supabase round-trip.
        for (const food of adjustedFoods) {
          await saveFoodLog({
            device_id: deviceId,
            image_url: null,
            food_name: food.name,
            calories: food.calories,
            protein: food.protein,
            carbs: food.carbs,
            fat: food.fat,
            weight_g: food.weight_g,
            context_tag: currentContext,
            confidence: food.confidence,
          });
        }
      } else {
        const response = await fetch("/api/save-food", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            device_id: deviceId,
            foods: adjustedFoods.map((food) => ({
              device_id: deviceId,
              food_name: food.name,
              calories: food.calories,
              protein: food.protein,
              carbs: food.carbs,
              fat: food.fat,
              weight_g: food.weight_g,
              image_url: currentImageUrl,
              context_tag: currentContext,
              confidence: food.confidence,
            })),
          }),
        });

        const data = await response.json().catch(() => null);
        if (!response.ok) throw new Error(data?.error || "保存失败，请稍后重试");
      }

      await onSaved?.();
      onClose();
    } catch (error: unknown) {
      setSaveError(error instanceof Error ? error.message : "保存失败，请稍后重试");
    } finally {
      setIsSaving(false);
    }
  };

  const totals = adjustedFoods.reduce(
    (acc, food) => ({
      calories: acc.calories + food.calories,
      protein: acc.protein + food.protein,
      carbs: acc.carbs + food.carbs,
      fat: acc.fat + food.fat,
    }),
    { calories: 0, protein: 0, carbs: 0, fat: 0 },
  );

  if (!currentFoods || currentFoods.length === 0) return null;

  const summaryMacros = [
    { label: "蛋白质", value: totals.protein, color: "#7fcba7" },
    { label: "碳水", value: totals.carbs, color: "#e8be76" },
    { label: "脂肪", value: totals.fat, color: "#e39b8d" },
  ];

  return (
    <Drawer open={open} onOpenChange={(isOpen) => !isOpen && onClose()}>
      <DrawerContent className="max-h-[92dvh] rounded-t-[30px] border-0 bg-paper p-0 outline-none">
        <DrawerHeader className="px-6 pb-1 pt-6 text-left">
          <DrawerTitle className="text-[21px] font-semibold tracking-tight text-ink">
            识别结果
          </DrawerTitle>
          <DrawerDescription className="mt-1 text-[12.5px] text-ink-soft">
            拖动份量滑块，确认后加入今日饮食
          </DrawerDescription>
        </DrawerHeader>

        <div className="space-y-3.5 overflow-y-auto px-5 pb-8 pt-3">
          {currentImageUrl && (
            <div className="relative overflow-hidden rounded-[24px] bg-ink">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={currentImageUrl} alt="刚拍摄的食物" className="h-44 w-full object-cover" />
              <div className="absolute inset-x-0 bottom-0 flex items-center justify-between bg-gradient-to-t from-black/[0.65] to-transparent px-4 pb-3 pt-10 text-[11.5px] text-white/95">
                <span>{currentContext || "这一餐"}</span>
                <span>识别到 {adjustedFoods.length} 种食物</span>
              </div>
            </div>
          )}

          <section aria-label="本餐合计" className="rounded-[24px] bg-ink px-5 py-4 text-[#f3f1ea]">
            <div className="flex items-end justify-between">
              <span className="text-[12px] tracking-[0.08em] text-[#a9bdb1]">本餐合计</span>
              <span className="flex items-baseline gap-1.5">
                <CountUp
                  value={totals.calories}
                  className="tabular text-[34px] font-semibold leading-none tracking-[-0.03em]"
                />
                <span className="text-[12px] text-[#a9bdb1]">kcal</span>
              </span>
            </div>
            <div className="mt-4 grid grid-cols-3 gap-2 border-t border-white/10 pt-3">
              {summaryMacros.map((macro) => (
                <div key={macro.label}>
                  <div className="flex items-center gap-1.5 text-[11px] text-[#a9bdb1]">
                    <span
                      aria-hidden="true"
                      className="h-1.5 w-1.5 rounded-full"
                      style={{ backgroundColor: macro.color }}
                    />
                    {macro.label}
                  </div>
                  <div className="tabular mt-1 text-[15px] font-medium">
                    {macro.value.toFixed(1)}
                    <span className="ml-0.5 text-[11px] font-normal text-[#a9bdb1]">g</span>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {adjustedFoods.map((food, index) => (
            <article key={`${food.name}-${index}`} className="rounded-[24px] border border-line/80 bg-paper p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="text-[15.5px] font-semibold tracking-tight text-ink">{food.name}</h3>
                  <p className="tabular mt-1 text-[11.5px] text-ink-soft">
                    蛋白 {food.protein.toFixed(1)} g · 碳水 {food.carbs.toFixed(1)} g · 脂肪{" "}
                    {food.fat.toFixed(1)} g
                  </p>
                  {food.confidence < 0.7 && (
                    <p className="mt-1.5 inline-flex rounded-full bg-fat/10 px-2 py-0.5 text-[10.5px] font-medium text-fat">
                      估算置信度 {Math.round(food.confidence * 100)}%
                    </p>
                  )}
                </div>
                <div className="shrink-0 text-right">
                  <div className="tabular text-[19px] font-semibold leading-none tracking-tight text-ink">
                    {food.calories}
                  </div>
                  <div className="mt-1 text-[10.5px] text-ink-soft">kcal</div>
                </div>
              </div>

              <div className="mt-4">
                <div className="flex items-center justify-between text-[12px]">
                  <span className="text-ink-soft">份量</span>
                  <span className="tabular font-medium text-ink">{food.weight_g} g</span>
                </div>
                <Slider
                  value={[food.weight_g]}
                  onValueChange={(value) => handleWeightChange(index, value[0])}
                  min={10}
                  max={Math.max(500, Math.ceil((food.weight_g * 2) / 10) * 10)}
                  step={10}
                  aria-label={`调整${food.name}的份量`}
                  className="mt-2.5 w-full"
                />
              </div>

              {food.tips && (
                <p className="mt-3.5 flex items-start gap-2 rounded-[14px] bg-canvas px-3 py-2.5 text-[12px] leading-relaxed text-ink-soft">
                  <Sparkles size={13} className="mt-0.5 shrink-0 text-primary" />
                  <span>{food.tips}</span>
                </p>
              )}
            </article>
          ))}

          {saveError && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-[18px] border border-fat/30 bg-fat/10 px-4 py-3 text-[12.5px] leading-relaxed text-ink"
            >
              <AlertCircle size={16} className="mt-0.5 shrink-0 text-fat" />
              <span>{saveError}</span>
            </div>
          )}

          <button
            type="button"
            onClick={handleSaveAll}
            disabled={isSaving || adjustedFoods.length === 0}
            className="flex h-[54px] w-full items-center justify-center gap-2 rounded-[20px] bg-ink text-[15px] font-medium text-[#f3f1ea] shadow-[0_22px_40px_-24px_rgba(23,32,27,0.9)] transition-all duration-200 hover:bg-primary active:scale-[0.985] disabled:pointer-events-none disabled:opacity-60"
          >
            {isSaving ? (
              <>
                <Loader2 size={17} className="animate-spin" />
                保存中…
              </>
            ) : (
              <>
                <Check size={17} />
                加入今日饮食
              </>
            )}
          </button>
          <p className="pt-0.5 text-center text-[11px] text-ink-soft">
            保存后可在「统计」里查看今天的全部记录
          </p>
        </div>
      </DrawerContent>
    </Drawer>
  );
}
