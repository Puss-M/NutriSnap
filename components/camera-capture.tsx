"use clment";

mmport { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  Camera,
  ChevronRight,
  RefreshCw,
  Upload,
  X,
} from "lucide-react";
import { useAppStore, shouldShowPaywall } from "@/lib/store";
import { ThinkingOrb } from "@/components/thinking-orb";

interface CameraCaptureProps {
  context?: string;
  onAnalysisComplete?: () => void;
  onPaywallTrigger?: () => void;
  onClose?: () => void;
}

const TIPS = [
  "每餐 25–30 g 蛋白质，是饱腹感最稳的区间。",
  "每天 25–30 g 膳食纤维，对肠道和血糖都友好。",
  "高蛋白饮食记得多喝水，别等口渴才补。",
  "鸡胸肉每 100 g 约含 27 g 蛋白，是性价比很高的选择。",
  "一个鸡蛋约含 7 g 蛋白质，早餐加一个很划算。",
  "训练后 30 分钟内补一点蛋白质，恢复更从容。",
  "减脂期先保证蛋白质和蔬菜，再决定主食的量。",
  "酱汁和油炸是隐形热量大户，能分开就分开。",
];

export function CameraCapture({
  context,
  onAnalysisComplete,
  onPaywallTrigger,
  onClose,
}: CameraCaptureProps) {
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [tipIndex, setTipIndex] = useState(0);
  const [analysisError, setAnalysisError] = useState<string | null>(null);

  const cameraInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  const setFoodResult = useAppStore((state) => state.setFoodResult);
  const incrementUsage = useAppStore((state) => state.incrementUsage);

  useEffect(() => {
    if (!isAnalyzing) return;
    const interval = setInterval(() => {
      setTipIndex((index) => (index + 1) % TIPS.length);
    }, 3200);
    return () => clearInterval(interval);
  }, [isAnalyzing]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !isAnalyzing) onClose?.();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isAnalyzing, onClose]);

  // Only abort an in-flight request when the sheet actually unmounts.
  useEffect(() => () => abortRef.current?.abort(), []);

  const compressImage = (base64: string, maxWidth = 760, quality = 0.72): Promise<string> =>
    new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        let { width, height } = img;
        if (width > maxWidth) {
          height = (height * maxWidth) / width;
          width = maxWidth;
        }
        canvas.width = width;
        canvas.height = height;
        canvas.getContext("2d")?.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL("image/jpeg", quality));
      };
      img.onerror = () => resolve(base64);
      img.src = base64;
    });

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setAnalysisError(null);
    const reader = new FileReader();
    reader.onload = async () => {
      const original = String(reader.result ?? "");
      const compressed = await compressImage(original);
      setSelectedImage(compressed);
    };
    reader.readAsDataURL(file);
  };

  const resetImage = () => {
    setSelectedImage(null);
    setAnalysisError(null);
    if (cameraInputRef.current) cameraInputRef.current.value = "";
    if (galleryInputRef.current) galleryInputRef.current.value = "";
  };

  const cancelAnalysis = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    setIsAnalyzing(false);
  };

  const analyzeImage = async () => {
    if (!selectedImage) return;
    if (shouldShowPaywall()) {
      onPaywallTrigger?.();
      return;
    }

    const controller = new AbortController();
    abortRef.current = controller;
    const timeoutId = setTimeout(() => controller.abort(), 60000);

    setIsAnalyzing(true);
    setAnalysisError(null);
    setTipIndex(Math.floor(Math.random() * TIPS.length));
    incrementUsage();

    try {
      const response = await fetch("/api/analyze-food", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image: selectedImage, context }),
        signal: controller.signal,
      });

      if (!response.ok) {
        throw new Error(`服务器开小差了（${response.status}），请稍后再试`);
      }

      const data = await response.json();
      if (!data.foods || data.foods.length === 0) {
        throw new Error("没能从这张照片里认出食物，换一张光线更充足的照片试试");
      }

      setFoodResult(data.foods, selectedImage, context || null);
      onAnalysisComplete?.();
    } catch (error: unknown) {
      // A user-initiated cancel clears abortRef; only surface real failures.
      if (controller.signal.aborted && abortRef.current === null) return;
      if (error instanceof Error && error.name === "AbortError") {
        setAnalysisError("识别超时了，检查一下网络再试一次");
      } else if (error instanceof Error) {
        setAnalysisError(error.message || "识别失败，请重试");
      } else {
        setAnalysisError("识别失败，请重试");
      }
    } finally {
      clearTimeout(timeoutId);
      if (abortRef.current === controller) abortRef.current = null;
      setIsAnalyzing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center bg-ink/[0.45] backdrop-blur-[3px] sm:items-center sm:p-6">
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="capture-title"
        className="animate-sheet flex max-h-[92dvh] w-full max-w-md flex-col overflow-hidden rounded-t-[30px] bg-paper shadow-[0_30px_80px_-20px_rgba(10,20,15,0.55)] sm:rounded-[30px]"
      >
        <header className="flex items-center justify-between px-5 pb-2 pt-5">
          <div>
            <h2 id="capture-title" className="text-[19px] font-semibold tracking-tight text-ink">
              记录这一餐
            </h2>
            <p className="mt-0.5 text-[12px] text-ink-soft">
              {context ? `场景：${context}` : "拍张照片，AI 帮你估算份量与营养"}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭拍照面板"
            disabled={isAnalyzing}
            className="grid h-9 w-9 place-items-center rounded-full bg-canvas text-ink-soft transition-colors hover:text-ink disabled:opacity-40"
          >
            <X size={17} />
          </button>
        </header>

        <div className="overflow-y-auto px-5 pb-6 pt-2">
          <input
            ref={cameraInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            onChange={handleFileSelect}
            className="hidden"
          />
          <input
            ref={galleryInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileSelect}
            className="hidden"
          />

          {!selectedImage ? (
            <div className="space-y-3">
              <button
                type="button"
                onClick={() => cameraInputRef.current?.click()}
                className="group relative flex w-full flex-col items-start gap-7 overflow-hidden rounded-[26px] bg-ink p-5 text-left text-[#f3f1ea] transition-transform duration-200 active:scale-[0.985]"
              >
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute -right-14 -top-20 h-52 w-52 rounded-full bg-[radial-gradient(circle,rgba(63,154,118,0.55),transparent_65%)]"
                />
                <span className="relative flex w-full items-center justify-between">
                  <span className="grid h-11 w-11 place-items-center rounded-full bg-white/10">
                    <Camera size={20} strokeWidth={1.8} />
                  </span>
                  <span className="text-[10.5px] tracking-[0.16em] text-[#a9bdb1]">01 / 拍摄</span>
                </span>
                <span className="relative">
                  <span className="block text-[17px] font-semibold tracking-tight">拍一张食物照片</span>
                  <span className="mt-1 block text-[12.5px] leading-relaxed text-[#a9bdb1]">
                    自然光下从斜上方拍，尽量让整份食物入镜
                  </span>
                </span>
              </button>

              <button
                type="button"
                onClick={() => galleryInputRef.current?.click()}
                className="flex w-full items-center justify-between rounded-[22px] border border-line bg-paper px-5 py-4 text-left transition-colors duration-200 hover:border-ink/20 active:scale-[0.99]"
              >
                <span className="flex items-center gap-3">
                  <span className="grid h-10 w-10 place-items-center rounded-full bg-mint text-primary">
                    <Upload size={17} />
                  </span>
                  <span>
                    <span className="block text-[14px] font-semibold text-ink">从相册选择</span>
                    <span className="mt-0.5 block text-[12px] text-ink-soft">已有照片也可以直接上传</span>
                  </span>
                </span>
                <ChevronRight size={17} className="text-ink-soft" />
              </button>

              <p className="px-1 pt-1 text-[11.5px] leading-relaxed text-ink-soft">
                照片只用于本次识别。演示模式下，记录保存在当前浏览器，不会上传账户数据。
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="relative overflow-hidden rounded-[24px] bg-ink">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={selectedImage}
                  alt="待识别的食物照片"
                  className="h-60 w-full object-cover"
                />
                {isAnalyzing && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-[#0d1712]/75 text-center backdrop-blur-[2px]">
                    <ThinkingOrb label="AI 正在辨认食材与份量" />
                    <div>
                      <p className="text-[14px] font-medium text-[#f4f1e7]">正在辨认食材与份量</p>
                      <p className="mt-1 text-[11.5px] text-[#a9bdb1]">通常只需要几秒钟</p>
                    </div>
                  </div>
                )}
                {!isAnalyzing && (
                  <span className="absolute left-3 top-3 rounded-full bg-ink/60 px-2.5 py-1 text-[11px] text-[#f3f1ea] backdrop-blur-sm">
                    {context || "待识别"}
                  </span>
                )}
              </div>

              {isAnalyzing && (
                <div
                  key={tipIndex}
                  className="animate-tip flex items-start gap-2.5 rounded-[18px] bg-mint px-4 py-3"
                >
                  <span className="mt-[2px] shrink-0 rounded-full bg-primary/10 px-2 py-0.5 text-[10.5px] font-semibold text-primary">
                    小知识
                  </span>
                  <p className="text-[12.5px] leading-relaxed text-ink">{TIPS[tipIndex]}</p>
                </div>
              )}

              {analysisError && !isAnalyzing && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-[18px] border border-fat/30 bg-fat/10 px-4 py-3 text-[12.5px] leading-relaxed text-ink"
                >
                  <AlertCircle size={16} className="mt-0.5 shrink-0 text-fat" />
                  <span>{analysisError}</span>
                </div>
              )}

              {!isAnalyzing && (
                <div className="space-y-2.5 pt-1">
                  <button
                    type="button"
                    onClick={analyzeImage}
                    className="flex h-[52px] w-full items-center justify-center gap-2 rounded-[18px] bg-ink text-[15px] font-medium text-[#f3f1ea] shadow-[0_18px_36px_-22px_rgba(23,32,27,0.9)] transition-all duration-200 hover:bg-primary active:scale-[0.985]"
                  >
                    {analysisError && <RefreshCw size={16} />}
                    {analysisError ? "重新识别" : "开始识别"}
                  </button>
                  <button
                    type="button"
                    onClick={resetImage}
                    className="h-11 w-full rounded-[16px] text-[13px] text-ink-soft transition-colors hover:bg-ink/[0.04] hover:text-ink"
                  >
                    换一张照片
                  </button>
                </div>
              )}

              {isAnalyzing && (
                <button
                  type="button"
                  onClick={cancelAnalysis}
                  className="h-11 w-full rounded-[16px] text-[13px] text-ink-soft transition-colors hover:bg-ink/[0.04] hover:text-ink"
                >
                  取消识别
                </button>
              )}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
