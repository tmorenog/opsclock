"use client";

import { Pod } from "@/lib/config";

type Props = {
  pods: Pod[];
  onSelect: (podId: number) => void;
  onOpenSettings: () => void;
};

export default function PodSelector({ pods, onSelect, onOpenSettings }: Props) {
  return (
    <div className="min-h-screen p-6">
      <div className="mx-auto max-w-4xl">
        <header className="mb-10 mt-6 text-center">
          <h1 className="text-3xl font-bold sm:text-4xl">
            Digital Operations: Project Showcase Timer
          </h1>
          <p className="mt-2 text-white/60">
            Select your pod to begin. Each device runs its own timer.
          </p>
        </header>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {pods.map((pod) => (
            <button
              key={pod.id}
              onClick={() => onSelect(pod.id)}
              className="group flex flex-col items-start rounded-2xl border border-white/10 bg-white/5 p-6 text-left transition hover:border-sky-400/50 hover:bg-white/10"
            >
              <div className="text-xs uppercase tracking-widest text-white/50">
                Pod {pod.id}
              </div>
              <div className="mt-1 text-2xl font-semibold">{pod.name}</div>
              <div className="mt-4 text-sm text-white/60">
                {pod.presenters.length} presenter
                {pod.presenters.length === 1 ? "" : "s"}
              </div>
            </button>
          ))}
        </div>
        <div className="mt-8 text-center">
          <button
            onClick={onOpenSettings}
            className="rounded-md border border-white/15 px-4 py-2 text-sm hover:bg-white/5"
          >
            Settings
          </button>
        </div>
      </div>
    </div>
  );
}
