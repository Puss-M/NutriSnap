"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Check, Lock, Mail } from "lucide-react";
import { BrandMark } from "@/components/brand";
import { Input } from "@/components/ui/input";
import { linkProfileToUser, signUp } from "@/lib/supabase";

export default function SignupPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (password !== confirmPassword) {
      setError("两次输入的密码不一致。");
      return;
    }
    if (password.length < 6) {
      setError("密码长度至少为 6 位。");
      return;
    }

    setLoading(true);

    try {
      const data = await signUp(email, password);

      if (data.user && !data.user.email_confirmed_at) {
        setSuccess(true);
      } else if (data.user) {
        await linkProfileToUser(data.user.id, data.user.email || "");
        window.location.assign("/");
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "";
      if (/already registered|already exists/i.test(message)) {
        setError("这个邮箱已经注册过了，直接去登录吧。");
      } else if (/failed to fetch|network|load failed/i.test(message) || err instanceof TypeError) {
        setError("注册服务暂时不可用，请稍后再试，或先在登录页使用访客模式。");
      } else {
        setError(message || "注册失败，请稍后重试。");
      }
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="flex min-h-dvh flex-col justify-center px-6 pb-16">
        <div className="animate-rise rounded-[28px] border border-line/80 bg-paper p-7 text-center shadow-[0_28px_56px_-38px_rgba(23,32,27,0.35)]">
          <div className="mx-auto mb-5 grid h-14 w-14 place-items-center rounded-full bg-mint text-primary">
            <Check size={26} strokeWidth={1.8} />
          </div>
          <h1 className="text-[22px] font-semibold tracking-tight">去邮箱点一下确认链接</h1>
          <p className="mt-2.5 text-[13px] leading-relaxed text-ink-soft">
            确认邮件已发送到 <span className="font-medium text-ink">{email}</span>。
            验证完成后就可以回来登录了。
          </p>
          <Link
            href="/login"
            className="mt-6 flex h-[50px] w-full items-center justify-center rounded-[18px] bg-ink text-[14px] font-medium text-[#f3f1ea] transition-colors hover:bg-primary"
          >
            返回登录
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-dvh flex-col px-6 pb-12 pt-8">
      <Link
        href="/login"
        className="inline-flex w-fit items-center gap-1.5 text-[13px] text-ink-soft transition-colors hover:text-ink"
      >
        <ArrowLeft size={15} />
        返回登录
      </Link>

      <div className="animate-rise mt-8">
        <div className="flex items-center gap-3">
          <BrandMark className="h-10 w-10" />
          <span className="text-[19px] font-semibold tracking-tight">NutriSnap</span>
        </div>
        <h1 className="mt-7 text-[30px] font-semibold leading-tight tracking-[-0.03em]">
          创建账号
        </h1>
        <p className="mt-2 text-[13px] text-ink-soft">同步你的记录、目标与每日缺口。</p>
      </div>

      <div className="animate-rise mt-6 rounded-[28px] border border-line/80 bg-paper p-5 shadow-[0_1px_0_rgba(23,32,27,0.02),0_28px_56px_-38px_rgba(23,32,27,0.35)] [animation-delay:70ms]">
        <form onSubmit={handleSignup} className="space-y-4">
          <div>
            <label htmlFor="signup-email" className="mb-1.5 block text-[12px] font-medium text-ink-soft">
              邮箱
            </label>
            <div className="relative">
              <Mail
                size={16}
                aria-hidden="true"
                className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-ink-soft/70"
              />
              <Input
                id="signup-email"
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
            <label htmlFor="signup-password" className="mb-1.5 block text-[12px] font-medium text-ink-soft">
              密码
            </label>
            <div className="relative">
              <Lock
                size={16}
                aria-hidden="true"
                className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-ink-soft/70"
              />
              <Input
                id="signup-password"
                type="password"
                autoComplete="new-password"
                placeholder="至少 6 位"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="pl-11"
                required
                minLength={6}
              />
            </div>
          </div>

          <div>
            <label htmlFor="signup-confirm" className="mb-1.5 block text-[12px] font-medium text-ink-soft">
              确认密码
            </label>
            <div className="relative">
              <Lock
                size={16}
                aria-hidden="true"
                className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-ink-soft/70"
              />
              <Input
                id="signup-confirm"
                type="password"
                autoComplete="new-password"
                placeholder="再次输入密码"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="pl-11"
                required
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
              "注册中…"
            ) : (
              <>
                创建账号
                <ArrowRight size={17} />
              </>
            )}
          </button>
        </form>
      </div>

      <p className="mt-5 text-center text-[11.5px] leading-relaxed text-ink-soft">
        注册即表示你同意仅将 NutriSnap 的估算用于日常参考，不替代专业医疗建议。
      </p>
    </div>
  );
}
