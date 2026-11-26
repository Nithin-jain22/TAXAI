"use client";

import React, { useState } from "react";
import { Phone, ShieldCheck, ArrowRight, Sparkles } from "lucide-react";
import { useTaxAI } from "@/lib/store";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";

export function AuthScreen() {
  const { loginWithPhone } = useTaxAI();
  const [phone, setPhone] = useState("");
  const [step, setStep] = useState<"PHONE" | "OTP">("PHONE");
  const [otp, setOtp] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const useLiveSupabaseOtp =
    isSupabaseConfigured &&
    process.env.NEXT_PUBLIC_USE_SUPABASE_PHONE_AUTH === "true";

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    const cleaned = phone.replace(/\D/g, "");
    if (cleaned.length !== 10) {
      setError("Please enter a valid 10-digit Indian mobile number.");
      return;
    }

    setLoading(true);
    try {
      if (useLiveSupabaseOtp && supabase) {
        const { error: sbErr } = await supabase.auth.signInWithOtp({
          phone: `+91${cleaned}`,
        });
        if (sbErr) throw sbErr;
      }
      setStep("OTP");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to send OTP");
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    const cleaned = phone.replace(/\D/g, "");

    setLoading(true);
    try {
      if (useLiveSupabaseOtp && supabase) {
        const { error: sbErr } = await supabase.auth.verifyOtp({
          phone: `+91${cleaned}`,
          token: otp.trim(),
          type: "sms",
        });
        if (sbErr) throw sbErr;
      } else {
        if (otp.trim() !== "123456") {
          setError("Invalid OTP. Use Demo OTP: 123456");
          setLoading(false);
          return;
        }
      }
      loginWithPhone(`+91${cleaned}`);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "OTP verification failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-orange-950 to-slate-900 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl p-8">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-11 h-11 rounded-xl bg-orange-600 text-white flex items-center justify-center font-bold text-xl">
            T
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900">TaxAI</h1>
            <p className="text-xs text-slate-500">Billing to Pre-Auditing Platform</p>
          </div>
        </div>

        <div className="mb-6 rounded-lg bg-orange-50 border border-orange-100 p-3 text-xs text-orange-800 flex items-start gap-2">
          <Sparkles className="w-4 h-4 shrink-0 mt-0.5 text-orange-600" />
          <span>
            {useLiveSupabaseOtp
              ? "Live Supabase Phone OTP is enabled."
              : "Free Prototype Mode: Enter any 10-digit mobile number and use OTP 123456."}
          </span>
        </div>

        {step === "PHONE" ? (
          <form onSubmit={handleSendOtp} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Mobile Number
              </label>
              <div className="flex items-center border border-slate-300 rounded-xl overflow-hidden focus-within:ring-2 focus-within:ring-orange-500">
                <span className="px-3 py-3 bg-slate-100 text-slate-600 font-medium text-sm border-r border-slate-300">
                  +91
                </span>
                <input
                  type="tel"
                  maxLength={10}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))}
                  placeholder="9876543210"
                  className="w-full px-3 py-3 outline-none text-slate-900 tracking-wide"
                  required
                />
              </div>
            </div>

            {error && <p className="text-sm text-red-600">{error}</p>}

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-orange-600 hover:bg-orange-700 text-white font-semibold py-3 rounded-xl flex items-center justify-center gap-2 transition"
            >
              <Phone className="w-4 h-4" />
              {loading ? "Sending OTP..." : "Send OTP"}
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerifyOtp} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Enter 6-Digit OTP sent to +91 {phone}
              </label>
              <input
                type="text"
                maxLength={6}
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                placeholder="123456"
                className="w-full px-4 py-3 border border-slate-300 rounded-xl outline-none focus:ring-2 focus:ring-orange-500 text-center text-xl tracking-[0.4em] font-semibold"
                required
              />
            </div>

            {error && <p className="text-sm text-red-600">{error}</p>}

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-semibold py-3 rounded-xl flex items-center justify-center gap-2 transition"
            >
              <ShieldCheck className="w-4 h-4" />
              {loading ? "Verifying..." : "Verify & Continue"}
            </button>

            <button
              type="button"
              onClick={() => {
                setStep("PHONE");
                setOtp("");
                setError("");
              }}
              className="w-full text-sm text-slate-500 hover:text-slate-800 py-1"
            >
              Change mobile number
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
