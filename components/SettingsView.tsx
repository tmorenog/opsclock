"use client";

import { useState } from "react";
import { AppConfig, DEFAULT_CONFIG } from "@/lib/config";

type Props = {
  config: AppConfig;
  onSave: (config: AppConfig) => void;
  onResetPods: () => void;
  onBack: () => void;
};

type Draft = {
  presentationMinutes: string;
  feedbackMinutes: string;
  warningSeconds: string;
  presentersPerPod: string;
  podCount: string;
};

function toDraft(cfg: AppConfig): Draft {
  return {
    presentationMinutes: (cfg.presentationSeconds / 60).toString(),
    feedbackMinutes: (cfg.feedbackSeconds / 60).toString(),
    warningSeconds: cfg.warningSeconds.toString(),
    presentersPerPod: cfg.presentersPerPod.toString(),
    podCount: cfg.podCount.toString(),
  };
}

export default function SettingsView({
  config,
  onSave,
  onResetPods,
  onBack,
}: Props) {
  const [draft, setDraft] = useState<Draft>(toDraft(config));

  const parse = (v: string, fallback: number, min = 0, max = 9999) => {
    const n = Number.parseFloat(v);
    if (Number.isNaN(n)) return fallback;
    return Math.min(max, Math.max(min, n));
  };

  const handleSave = () => {
    const next: AppConfig = {
      presentationSeconds: Math.round(
        parse(draft.presentationMinutes, DEFAULT_CONFIG.presentationSeconds / 60, 0.1, 120) * 60,
      ),
      feedbackSeconds: Math.round(
        parse(draft.feedbackMinutes, DEFAULT_CONFIG.feedbackSeconds / 60, 0, 120) * 60,
      ),
      warningSeconds: Math.round(
        parse(draft.warningSeconds, DEFAULT_CONFIG.warningSeconds, 0, 3600),
      ),
      presentersPerPod: Math.round(
        parse(draft.presentersPerPod, DEFAULT_CONFIG.presentersPerPod, 1, 20),
      ),
      podCount: Math.round(
        parse(draft.podCount, DEFAULT_CONFIG.podCount, 1, 12),
      ),
    };
    onSave(next);
  };

  const resetDefaults = () => {
    setDraft(toDraft(DEFAULT_CONFIG));
  };

  const field = (
    label: string,
    key: keyof Draft,
    unit: string,
    hint?: string,
    step = "1",
  ) => (
    <label className="block">
      <div className="mb-1 text-sm font-medium text-white/80">{label}</div>
      <div className="flex items-center gap-2">
        <input
          type="number"
          step={step}
          min={0}
          value={draft[key]}
          onChange={(e) => setDraft({ ...draft, [key]: e.target.value })}
          className="w-32 rounded-md border border-white/15 bg-white/5 px-3 py-2 outline-none focus:border-sky-400 focus:ring-2 focus:ring-sky-400"
        />
        <span className="text-sm text-white/60">{unit}</span>
      </div>
      {hint && <div className="mt-1 text-xs text-white/50">{hint}</div>}
    </label>
  );

  return (
    <div className="min-h-screen p-6">
      <div className="mx-auto max-w-2xl">
        <div className="mb-6 flex items-center justify-between">
          <button
            onClick={onBack}
            className="rounded-md border border-white/10 px-3 py-1.5 text-sm hover:bg-white/5"
          >
            ← Back
          </button>
          <h1 className="text-xl font-semibold">Settings</h1>
          <div className="w-16" />
        </div>
        <div className="space-y-6 rounded-2xl border border-white/10 bg-white/5 p-6">
          {field(
            "Presentation time",
            "presentationMinutes",
            "minutes",
            "Default: 10 minutes",
            "0.5",
          )}
          {field(
            "Feedback time",
            "feedbackMinutes",
            "minutes",
            "Default: 4 minutes",
            "0.5",
          )}
          {field(
            "Warning threshold",
            "warningSeconds",
            "seconds",
            "Plays a bell when this many seconds remain in each phase. Default: 60 seconds.",
          )}
          {field(
            "Presenters per pod (default)",
            "presentersPerPod",
            "presenters",
            "Used when resetting pods. Default: 3. You can add or remove presenters inside each pod.",
          )}
          {field(
            "Number of pods",
            "podCount",
            "pods",
            "Default: 4. Changing this reshapes the pod list; per-pod data is preserved when possible.",
          )}
          <div className="flex flex-wrap gap-2 pt-2">
            <button
              onClick={handleSave}
              className="rounded-lg bg-sky-500 px-4 py-2 font-semibold hover:bg-sky-400"
            >
              Save
            </button>
            <button
              onClick={resetDefaults}
              className="rounded-lg border border-white/15 px-4 py-2 hover:bg-white/5"
            >
              Reset to defaults
            </button>
            <button
              onClick={() => {
                if (
                  window.confirm(
                    "Reset all pods and presenter names to defaults?",
                  )
                ) {
                  onResetPods();
                }
              }}
              className="ml-auto rounded-lg border border-rose-400/40 px-4 py-2 text-rose-200 hover:bg-rose-500/10"
            >
              Reset pods
            </button>
          </div>
        </div>
        <p className="mt-4 text-xs text-white/50">
          Settings are stored locally in your browser.
        </p>
      </div>
    </div>
  );
}
