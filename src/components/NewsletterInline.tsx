"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { CheckCircle2, X, Loader2 } from "lucide-react";
import { newsletterAPI } from "../services/api";

export default function NewsletterInline() {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [errorMsg, setErrorMsg] = useState("");
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setState("loading");
    try {
      const res = await newsletterAPI.subscribe(email.trim());
      if (res.data.success) {
        setState("success");
        setEmail("");
      } else {
        setErrorMsg(res.data.message || "Could not subscribe.");
        setState("error");
      }
    } catch (err: any) {
      setErrorMsg(err.response?.data?.message || "Something went wrong.");
      setState("error");
    }
  };

  return (
    <section aria-labelledby="newsletter-heading" className="w-full border-y border-zinc-300 dark:border-zinc-700 py-7 sm:py-9">
      <div className="grid gap-5 sm:grid-cols-[minmax(0,1fr)_minmax(280px,420px)] sm:items-center">
        <div className="space-y-2">
          <p className="text-[10px] font-mono font-semibold uppercase tracking-[0.18em] text-editorial-accent dark:text-editorial-gold">
            The Bylines letter
          </p>
          <h2 id="newsletter-heading" className="text-2xl font-serif font-semibold text-neutral-900 dark:text-neutral-100">
            Good writing, occasionally.
          </h2>
          <p className="max-w-xl text-sm leading-relaxed text-neutral-600 dark:text-neutral-400">
            A considered note when there is something worth sharing. Unsubscribe whenever you like.
          </p>
        </div>

        <div className="relative w-full">
      <AnimatePresence mode="wait">
        {state === "success" ? (
          <motion.div
            key="success"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            role="status"
            className="flex items-center gap-3 px-4 py-3 border border-green-700/25 bg-green-50 dark:bg-green-950/30 text-green-800 dark:text-green-300"
          >
            <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
            <span className="text-xs font-semibold">You&apos;re subscribed — welcome aboard!</span>
          </motion.div>
        ) : (
          <motion.form
            key="form"
            onSubmit={handleSubmit}
            className="flex flex-col gap-2 sm:flex-row"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
          >
            <div className="relative flex-1">
              <input
                type="email"
                required
                aria-label="Email address"
                value={email}
                onChange={(e) => { setEmail(e.target.value); if (state === "error") setState("idle"); }}
                placeholder="Email address"
                className={`w-full px-3.5 py-3 text-sm bg-white dark:bg-zinc-950 border text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 outline-none focus:border-editorial-accent transition-colors ${
                  state === "error" ? "border-red-500" : "border-zinc-300 dark:border-zinc-700"
                }`}
              />
            </div>
            <button
              type="submit"
              disabled={state === "loading"}
              className="bg-neutral-900 hover:bg-editorial-accent dark:bg-neutral-100 dark:text-neutral-900 dark:hover:bg-editorial-gold text-white px-5 py-3 text-xs font-semibold transition-colors disabled:opacity-60 flex items-center justify-center gap-1.5 min-w-[112px]"
            >
              {state === "loading" ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                "Subscribe"
              )}
            </button>
          </motion.form>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {state === "error" && (
          <motion.p
            role="alert"
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="mt-1.5 text-[10px] text-red-400 flex items-center gap-1"
          >
            <X className="w-3 h-3" /> {errorMsg}
          </motion.p>
        )}
      </AnimatePresence>
        </div>
      </div>
    </section>
  );
}
