"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Lock, Mail } from "lucide-react";
import { BrandMark } from "@/components/brand";
import { Input } from "@/components/ui/input";
import { enterDemoMode, linkProfileToUser, signIn } from "@/lib/supabase";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const data = await signIn(email, password);
      if (data.user) {
        await linkProfileToUser(data.user.id, data.user.email || "");
      }
      // Full navigation so AuthProvider re-reads the real session.
      window.location.assign("/");
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "";
      if (/invalid login|invalid credentials/i.test(message)) {
        setError("邮箱或密码不正确，请再试一次。");
      } else if (/failed to fetch|network|load failed/i.test(message) || err instanceof TypeError) {
        setError("登录服务暂时不可用。可以先用下方的访客模式体验。");
      } else {
        setError(message || "登录失败，请检查邮箱和密码。");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleDemo = () => {
    enterDemoMode();
    window.location.assign("/");
  };

  return (
    <div className="flex min-h-dvh flex-col px-6 pb-10 pt-14">
      <div className="animate-rise">
        <div className="flex items-center gap-3">
          <BrandMark className="h-11 w-11" />
          <div>
            <p className="text-[20px] font-semibold leading-none tracking-tight">NutriSnap</p>
            <p className="mt-1.5 text-[12px] text-ink-soft">吃得明白，不必计算</p>
          </div>
        </div>
        <h1 className="mt-10 text-[32px] font-semibold leading-[1.18] tracking-[-0.035em]">
          欢迎回来，
          <br />
          今天也好好吃饭。
        </h1>
        <p className="mt-3 text-[13.5px] leading-relaxed text-ink-soft">
          登录以同步你的营养记录，或先以访客身份体验一次。
        </p>
      </div>

      <div className="animate-rise mt-8 rounded-[28px] border border-line/80 bg-paper p-5 shadow-[0_1px_0_rgba(23,32,27,0.02),0_28px_56px_-38px_rgba(23,32,27,0.35)] [animation-delay:80ms]">
        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label htmlFor="email" className="mb-1.5 block text-[12px] font-medium text-ink-soft">
              邮箱
            </label>
            <div className="relative">
              <Mail
                size={16}
                aria-hidden="true"
                className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-ink-soft/70"
              />
              <Input
                id="email"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="pl-11"
                required
              />
            </div>
          </div>

          <div>
            <label htmlFor="password" className="mb-1.5 block text-[12px] font-medium text-ink-soft">
              密码
            </label>
            <div className="relative">
              <Lock
                size={16}
                aria-hidden="true"
                className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-ink-soft/70"
              />
              <Input
                id="password"
                type="password"
                autoComplete="current-password"
                placeholder="至少 6 位"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="pl-11"
                required
                minLength={6}
              />
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-[16px] border border-fat/30 bg-fat/10 px-3.5 py-2.5 text-[12.5px] leading-relaxed text-ink"
            >
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="flex h-[52px] w-full items-center justify-center gap-2 rounded-[18px] bg-ink text-[15px] font-medium text-[#f3f1ea] shadow-[0_18px_36px_-22px_rgba(23,32,27,0.9)] transition-all duration-200 hover:bg-primary active:scale-[0.985] disabled:pointer-events-none disabled:opacity-60"
          >
            {loading ? (
              "登录中…"
            ) : (
              <>
                登录
                <ArrowRight size={17} />
              </>
            )}
          </button>
        </form>

        <p className="mt-5 text-center text-[12.5px] text-ink-soft">
          还没有账号？{" "}
          <Link href="/signup" className="font-medium text-primary underline-offset-4 hover:underline">
            创建一个
          </Link>
        </p>
      </div>

      <div className="mt-auto pt-8">
        <button
          type="button"
          onClick={handleDemo}
          className="flex h-[52px] w-full items-center justify-center gap-2 rounded-[20px] border border-line bg-paper/70 text-[14px] font-medium text-ink transition-all duration-200 hover:border-ink/20 hover:bg-paper active:scale-[0.985]"
        >
          先以访客身份体验
          <ArrowRight size={16} />
        </button>
        <p className="mt-3 text-center text-[11.5px] leading-relaxed text-ink-soft">
          访客模式会载入一份示例数据，记录只保存在本机浏览器。
        </p>
      </div>
    </div>
  );
}
