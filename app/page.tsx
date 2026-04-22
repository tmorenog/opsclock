"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AppConfig,
  DEFAULT_CONFIG,
  Pod,
  buildDefaultPods,
  clearPods,
  loadConfig,
  loadPods,
  saveConfig,
  savePods,
} from "@/lib/config";
import PodSelector from "@/components/PodSelector";
import TimerView from "@/components/TimerView";
import SettingsView from "@/components/SettingsView";

type View =
  | { name: "select" }
  | { name: "settings" }
  | { name: "timer"; podId: number };

export default function HomePage() {
  const [ready, setReady] = useState(false);
  const [config, setConfig] = useState<AppConfig>(DEFAULT_CONFIG);
  const [pods, setPods] = useState<Pod[]>([]);
  const [view, setView] = useState<View>({ name: "select" });

  useEffect(() => {
    const cfg = loadConfig();
    setConfig(cfg);
    setPods(loadPods(cfg));
    setReady(true);
  }, []);

  const handleSaveConfig = (next: AppConfig) => {
    setConfig(next);
    saveConfig(next);
    setPods((prev) => {
      const reshaped = reshapePods(prev, next);
      savePods(reshaped);
      return reshaped;
    });
    setView({ name: "select" });
  };

  const handleUpdatePod = (pod: Pod) => {
    setPods((prev) => {
      const next = prev.map((p) => (p.id === pod.id ? pod : p));
      savePods(next);
      return next;
    });
  };

  const handleResetPods = () => {
    const fresh = buildDefaultPods(config);
    setPods(fresh);
    clearPods();
    savePods(fresh);
  };

  const activePod = useMemo(
    () => (view.name === "timer" ? pods.find((p) => p.id === view.podId) : undefined),
    [view, pods],
  );

  if (!ready) {
    return (
      <div className="flex min-h-screen items-center justify-center text-white/60">
        Loading…
      </div>
    );
  }

  if (view.name === "settings") {
    return (
      <SettingsView
        config={config}
        onSave={handleSaveConfig}
        onResetPods={handleResetPods}
        onBack={() => setView({ name: "select" })}
      />
    );
  }

  if (view.name === "timer" && activePod) {
    return (
      <TimerView
        pod={activePod}
        config={config}
        onUpdatePod={handleUpdatePod}
        onBack={() => setView({ name: "select" })}
      />
    );
  }

  return (
    <PodSelector
      pods={pods}
      onSelect={(podId) => setView({ name: "timer", podId })}
      onOpenSettings={() => setView({ name: "settings" })}
    />
  );
}

function reshapePods(existing: Pod[], config: AppConfig): Pod[] {
  const kept = existing.slice(0, config.podCount);
  while (kept.length < config.podCount) {
    const id = kept.length + 1;
    kept.push({
      id,
      name: `Pod ${id}`,
      presenters: Array.from({ length: config.presentersPerPod }, (_, j) => ({
        id: `${id}-${j + 1}-${Math.random().toString(36).slice(2, 8)}`,
        name: `Presenter ${j + 1}`,
      })),
    });
  }
  return kept;
}
