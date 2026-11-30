"use client";

import { useState } from "react";
import { HeartHandshake } from "lucide-react";
import { signInAction } from "@/modules/auth/actions";
import { PaperCard } from "@/components/ui/PaperCard";

export default function LoginPage() {
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function handleSubmit(formData: FormData) {
    setPending(true);
    setError(null);
    const res = await signInAction(formData);
    if (res?.error) {
      setError(res.error);
      setPending(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#FAF6F0] p-4">
      <PaperCard className="w-full max-w-md p-8">
        <div className="text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#C86D5B]/12 text-[#C86D5B]">
            <HeartHandshake className="h-6 w-6" />
          </div>
          <h1 className="mt-4 font-serif-editorial text-2xl font-semibold text-[#2D2622]">
            Hành Trình Của Chúng Mình
          </h1>
          <p className="mt-1 text-sm text-[#786B63]">
            Không gian riêng tư dành cho hai người
          </p>
        </div>

        <form action={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-[#2D2622]">
              Email
            </label>
            <input
              name="email"
              type="email"
              required
              className="mt-1 w-full rounded-xl border border-[#EAE0D5] bg-[#FAF6F0]/60 px-3.5 py-2.5 text-sm outline-none focus:border-[#C86D5B]"
              placeholder="you@example.com"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-[#2D2622]">
              Mật khẩu
            </label>
            <input
              name="password"
              type="password"
              required
              className="mt-1 w-full rounded-xl border border-[#EAE0D5] bg-[#FAF6F0]/60 px-3.5 py-2.5 text-sm outline-none focus:border-[#C86D5B]"
              placeholder="••••••••"
            />
          </div>

          {error && (
            <p className="rounded-xl bg-[#C86D5B]/10 px-3 py-2 text-sm text-[#C86D5B]">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={pending}
            className="w-full rounded-xl bg-[#C86D5B] py-2.5 text-sm font-semibold text-white transition hover:bg-[#B35A49] disabled:opacity-60"
          >
            {pending ? "Đang mở cửa..." : "Vào không gian của chúng mình"}
          </button>
        </form>
      </PaperCard>
    </div>
  );
}
