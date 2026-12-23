"use clment";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowUpRight, ChevronRight, Send } from "lucide-react";
import { ScenarioPills, scenarioLabel } from "@/components/scenario-pills";
import { ThinkingOrb } from "@/components/thinking-orb";
import { CountUp } from "@/components/count-up";
import { useAppStore } from "@/lib/store";
import { getUserProfile, type Profile } from "@/lib/supabase";
import { cn } from "@/lib/utils";

interface Message {
  role: "user" | "assistant";
  content: string;
}

interface QuickPrompt {
  tag: string;
  text: string;
  prompt: string;
}

export default function ChatPage() {
  const [selectedScenario, setSelectedScenario] = useState<string>("");
  const { todayProtein, todayCarbs, todayFat, caloriesTarget } = useAppStore();
  const [userProfile, setUserProfile] = useState<Profile | null>(null);
  const [isProfileLoading, setIsProfileLoading] = useState(true);

  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const proteinTarget = (caloriesTarget * 0.3) / 4;
  const carbsTarget = (caloriesTarget * 0.5) / 4;
  const fatTarget = (caloriesTarget * 0.2) / 9;

  const macroDeficit = {
    protein: Math.max(0, proteinTarget - todayProtein),
    carbs: Math.max(0, carbsTarget - todayCarbs),
    fat: Math.max(0, fatTarget - todayFat),
  };

  useEffect(() => {
    let active = true;
    getUserProfile()
      .then((profile) => {
        if (active && profile) setUserProfile(profile);
      })
      .catch(() => {
        // The assistant still works with default targets when the profile is unavailable.
      })
      .finally(() => {
        if (active) setIsProfileLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleManualSubmit = async (e?: React.FormEvent, overridePrompt?: string) => {
    e?.preventDefault();
    const promptText = overridePrompt || input;
    if (!promptText.trim() || isLoading) return;

    const userMessage: Message = { role: "user", content: promptText };
    const history = [...messages, userMessage];
    setMessages(history);
    setInput("");
    setIsLoading(true);

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 20000);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: history,
          context: scenarioLabel(selectedScenario) || "便利店",
          macroDeficit,
          userProfile: {
            ...userProfile,
            goal: userProfile?.goal || "维持",
            targets: { protein: Math.round(proteinTarget) },
          },
        }),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        const errorData = await response.json().catch(() => null);
        throw new Error(errorData?.error || `服务器错误（${response.status}）`);
      }
      if (!response.body) throw new Error("没有收到回复内容");

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      const chunks: string[] = [];

      setMessages((prev) => [...prev, { role: "assistant", content: "" }]);

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        chunks.push(decoder.decode(value, { stream: true }));
        const partial = chunks.join("");
        setMessages((prev) =>
          prev.map((message, index) =>
            index === prev.length - 1 ? { ...message, content: partial } : message,
          ),
        );
      }

      chunks.push(decoder.decode());
      if (!chunks.join("").trim()) {
        setMessages((prev) =>
          prev.map((message, index) =>
            index === prev.length - 1
              ? { ...message, content: "这次没有收到有效回复，再问一次试试。" }
              : message,
          ),
        );
      }
    } catch (error: unknown) {
      const errorMessage =
        error instanceof Error && error.name === "AbortError"
          ? "等得有点久，先断开了。可以再问一次，或者换个更短的问题。"
          : `连接不上营养师：${error instanceof Error ? error.message : "网络错误"}`;
      setMessages((prev) => {
        const last = prev[prev.length - 1];
        if (last && last.role === "assistant" && last.content === "") {
          return prev.map((message, index) =>
            index === prev.length - 1 ? { ...message, content: errorMessage } : message,
          );
        }
        return [...prev, { role: "assistant", content: errorMessage }];
      });
    } finally {
      setIsLoading(false);
    }
  };

  if (isProfileLoading && !userProfile) {
    return (
      <div className="fixed inset-0 z-30 mx-auto flex w-full max-w-md flex-col items-center justify-center gap-4 bg-canvas">
        <ThinkingOrb label="正在准备营养师" />
        <p className="text-[12.5px] text-ink-soft">正在准备你的营养师…</p>
      </div>
    );
  }

  const userGoal = userProfile?.goal || "维持";
  const scene = scenarioLabel(selectedScenario) || "便利店";
  const hour = new Date().getHours();

  const greeting =
    hour < 11
      ? {
          eyebrow: "早上好",
          title: `今天的目标是${userGoal}`,
          message: `蛋白质目标约 ${Math.round(proteinTarget)} g。早餐先完成 25–30 g，会让后面两餐轻松很多。`,
        }
      : hour < 17
        ? {
            eyebrow: "下午好",
            title: "下午的加餐，是补齐缺口的好机会",
            message: `今天蛋白质已摄入 ${Math.round(todayProtein)} g，距离目标还差 ${Math.round(macroDeficit.protein)} g。`,
          }
        : {
            eyebrow: "晚上好",
            title: "晚餐是补齐今天缺口的最后一站",
            message: `今天蛋白质还差 ${Math.round(macroDeficit.protein)} g，碳水还差 ${Math.round(macroDeficit.carbs)} g。`,
          };

  const quickPrompts: QuickPrompt[] = [
    {
      tag: "补齐蛋白",
      text: `在${scene}怎么补足剩下的 ${Math.round(macroDeficit.protein)} g 蛋白质？`,
      prompt: `我在${scene}，今天蛋白质还差 ${Math.round(macroDeficit.protein)} g，具体吃什么、怎么搭配？`,
    },
    {
      tag: "解馋",
      text: "想吃顿火锅放松一下，怎么把影响降到最低？",
      prompt: "我今天想吃顿火锅放松一下，怎么把伤害降到最低？",
    },
    {
      tag: "购物清单",
      text: `生成一份本周${userGoal}饮食的采购清单`,
      prompt: `请帮我生成一份本周${userGoal}饮食的购物清单，按超市分区分类。`,
    },
    {
      tag: "晚餐搭配",
      text: `推荐一份科学的${scene}晚餐搭配`,
      prompt: `请根据我的${userGoal}目标，为我推荐一份科学的${scene}晚餐搭配。`,
    },
  ];

  if (userGoal === "增肌") {
    quickPrompts.splice(1, 0, {
      tag: "训练日",
      text: "今天训练，碳水应该怎么安排？",
      prompt: "今天是我的训练日，碳水应该怎么安排？推荐训练前后吃什么？",
    });
  }

  return (
    <div className="fixed inset-0 z-30 mx-auto flex w-full max-w-md flex-col bg-canvas">
      <header className="flex items-center gap-3 px-5 pb-3 pt-6">
        <Link
          href="/"
          aria-label="返回首页"
          className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-line bg-paper text-ink-soft transition-all duration-200 hover:text-ink active:scale-95"
        >
          <ArrowLeft size={18} />
        </Link>
        <div className="min-w-0">
          <h1 className="truncate text-[19px] font-semibold leading-none tracking-tight">
            小营 · AI 营养师
          </h1>
          <p className="mt-1.5 truncate text-[12px] text-ink-soft">
            结合你的今日缺口与用餐场景给出建议
          </p>
        </div>
      </header>

      <div className="px-5 pb-3">
        <ScenarioPills selected={selectedScenario} onSelect={setSelectedScenario} />
        <div className="mt-3 flex items-center justify-between gap-2 rounded-[18px] border border-line/80 bg-paper px-4 py-2.5">
          <span className="shrink-0 text-[11.5px] text-ink-soft">今日缺口</span>
          <div className="tabular flex items-center gap-3 text-[11.5px] text-ink-soft">
            <span className="flex items-center gap-1.5">
              <i aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-protein" />
              蛋白 <b className="font-semibold text-ink">{Math.round(macroDeficit.protein)} g</b>
            </span>
            <span className="flex items-center gap-1.5">
              <i aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-carbs" />
              碳水 <b className="font-semibold text-ink">{Math.round(macroDeficit.carbs)} g</b>
            </span>
            <span className="flex items-center gap-1.5">
              <i aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-fat" />
              脂肪 <b className="font-semibold text-ink">{Math.round(macroDeficit.fat)} g</b>
            </span>
          </div>
        </div>
      </div>

      <div className="flex-1 space-y-3.5 overflow-y-auto px-5 pb-4">
        {messages.length === 0 ? (
          <div className="space-y-4 pt-1">
            <div className="animate-rise rounded-[24px] border border-line/80 bg-paper p-4">
              <p className="text-[11px] font-medium tracking-[0.12em] text-primary">
                {greeting.eyebrow}
              </p>
              <p className="mt-2 text-[15px] font-semibold tracking-tight text-ink">
                {greeting.title}
              </p>
              <p className="mt-1.5 text-[12.5px] leading-relaxed text-ink-soft">
                {greeting.message}
              </p>
            </div>

            <div>
              <p className="mb-2 px-1 text-[11.5px] font-medium text-ink-soft">可以这样问</p>
              <div className="space-y-2">
                {quickPrompts.map((item) => (
                  <button
                    key={item.tag}
                    type="button"
                    onClick={() => handleManualSubmit(undefined, item.prompt)}
                    className="flex w-full items-center justify-between gap-3 rounded-[18px] border border-line/80 bg-paper px-4 py-3 text-left transition-all duration-200 hover:border-ink/20 active:scale-[0.99]"
                  >
                    <span className="flex min-w-0 items-center gap-2.5">
                      <span className="shrink-0 rounded-full bg-mint px-2.5 py-1 text-[10.5px] font-medium text-primary">
                        {item.tag}
                      </span>
                      <span className="truncate text-[12.5px] text-ink">{item.text}</span>
                    </span>
                    <ChevronRight size={15} className="shrink-0 text-ink-soft" />
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          messages.map((message, idx) => (
            <div
              key={idx}
              className={cn("flex", message.role === "user" ? "justify-end" : "justify-start")}
            >
              <div
                className={cn(
                  "flex max-w-[86%] flex-col",
                  message.role === "user" ? "items-end" : "items-start",
                )}
              >
                <span className="mb-1 px-1 text-[10.5px] text-ink-soft">
                  {message.role === "user" ? "你" : "小营"}
                </span>
                <div
                  className={cn(
                    "px-4 py-3 text-[13.5px] leading-relaxed",
                    message.role === "user"
                      ? "rounded-[20px] rounded-br-md bg-ink text-[#f3f1ea]"
                      : "rounded-[20px] rounded-bl-md border border-line/80 bg-paper text-ink",
                  )}
                >
                  {message.role === "assistant" && message.content === "" ? (
                    <span className="flex items-center gap-2.5 text-[12px] text-ink-soft">
                      <ThinkingOrb small label="小营正在思考" />
                      正在组织建议…
                    </span>
                  ) : (
                    <p className="whitespace-pre-wrap">{message.content}</p>
                  )}
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      <form
        onSubmit={handleManualSubmit}
        className="border-t border-line/60 bg-canvas/95 px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur"
      >
        <div className="relative flex items-center">
          <label htmlFor="chat-input" className="sr-only">
            输入你想问的问题
          </label>
          <input
            id="chat-input"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="例如：刚吃了一个汉堡，还要补多少蛋白？"
            className="h-[52px] w-full rounded-[20px] border border-line bg-paper pl-4 pr-14 text-[13.5px] text-ink transition-all duration-200 placeholder:text-ink-soft/60 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/[0.15]"
          />
          <button
            type="submit"
            aria-label="发送"
            disabled={!input.trim() || isLoading}
            className="absolute right-1.5 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-[15px] bg-ink text-[#f3f1ea] transition-all duration-200 hover:bg-primary active:scale-95 disabled:pointer-events-none disabled:opacity-40"
          >
            {isLoading ? <ArrowUpRight size={17} /> : <Send size={16} />}
          </button>
        </div>
        <p className="mt-2 text-center text-[10.5px] text-ink-soft">
          小营的建议仅供参考，不替代医生或注册营养师的意见。
        </p>
      </form>
    </div>
  );
}
