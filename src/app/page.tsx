"use client";

import React from "react";
import { useTaxAI } from "@/lib/store";
import { AuthScreen } from "@/components/AuthScreen";
import { OnboardingScreen } from "@/components/OnboardingScreen";
import { AppShell } from "@/components/AppShell";

export default function HomePage() {
  const { hydrated, phone, business } = useTaxAI();

  if (!hydrated) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 text-slate-500 text-sm">
        Loading TaxAI...
      </div>
    );
  }

  if (!phone) {
    return <AuthScreen />;
  }

  if (!business) {
    return <OnboardingScreen />;
  }

  return <AppShell />;
}
