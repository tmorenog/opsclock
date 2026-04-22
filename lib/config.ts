export type Phase = "idle" | "presentation" | "feedback" | "done";

export type Presenter = {
  id: string;
  name: string;
};

export type Pod = {
  id: number;
  name: string;
  presenters: Presenter[];
};

export type AppConfig = {
  presentationSeconds: number;
  feedbackSeconds: number;
  warningSeconds: number;
  presentersPerPod: number;
  podCount: number;
};

export const DEFAULT_CONFIG: AppConfig = {
  presentationSeconds: 10 * 60,
  feedbackSeconds: 4 * 60,
  warningSeconds: 60,
  presentersPerPod: 3,
  podCount: 4,
};

const CONFIG_KEY = "opsclock:config:v1";
const PODS_KEY = "opsclock:pods:v1";

export function loadConfig(): AppConfig {
  if (typeof window === "undefined") return DEFAULT_CONFIG;
  try {
    const raw = window.localStorage.getItem(CONFIG_KEY);
    if (!raw) return DEFAULT_CONFIG;
    const parsed = JSON.parse(raw) as Partial<AppConfig>;
    return { ...DEFAULT_CONFIG, ...parsed };
  } catch {
    return DEFAULT_CONFIG;
  }
}

export function saveConfig(config: AppConfig): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(CONFIG_KEY, JSON.stringify(config));
}

export function buildDefaultPods(config: AppConfig): Pod[] {
  return Array.from({ length: config.podCount }, (_, i) => ({
    id: i + 1,
    name: `Pod ${i + 1}`,
    presenters: Array.from({ length: config.presentersPerPod }, (_, j) => ({
      id: `${i + 1}-${j + 1}-${Math.random().toString(36).slice(2, 8)}`,
      name: `Presenter ${j + 1}`,
    })),
  }));
}

export function loadPods(config: AppConfig): Pod[] {
  if (typeof window === "undefined") return buildDefaultPods(config);
  try {
    const raw = window.localStorage.getItem(PODS_KEY);
    if (!raw) return buildDefaultPods(config);
    const parsed = JSON.parse(raw) as Pod[];
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return buildDefaultPods(config);
    }
    return parsed;
  } catch {
    return buildDefaultPods(config);
  }
}

export function savePods(pods: Pod[]): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(PODS_KEY, JSON.stringify(pods));
}

export function clearPods(): void {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(PODS_KEY);
}

export function formatTime(totalSeconds: number): string {
  const clamped = Math.max(0, Math.ceil(totalSeconds));
  const m = Math.floor(clamped / 60);
  const s = clamped % 60;
  return `${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
}

export function newPresenter(index: number): Presenter {
  return {
    id: `${Date.now()}-${index}-${Math.random().toString(36).slice(2, 8)}`,
    name: `Presenter ${index}`,
  };
}
