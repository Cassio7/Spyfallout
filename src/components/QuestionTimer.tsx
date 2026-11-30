import { useEffect, useRef, useState } from "react";
import { Arrow, Stepper } from "@/components/controls";

export const MIN_MINUTES = 1;
export const MAX_MINUTES = 15;

type Status = "idle" | "running" | "paused" | "done";

type Props = {
  minutes: number;
  onMinutesChange: (minutes: number) => void;
  // true quando il tempo è scaduto: il gruppo vota a voce, fuori dall'app
  onTimeUpChange: (timeUp: boolean) => void;
};

const formatTime = (ms: number) => {
  const total = Math.ceil(ms / 1000);
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
};

// Tre bip brevi e una vibrazione, generati sul dispositivo (nessun file audio)
function playAlarm(ctx: AudioContext | null) {
  navigator.vibrate?.([300, 150, 300, 150, 600]);
  if (!ctx) return;
  const now = ctx.currentTime;
  for (let i = 0; i < 3; i++) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.frequency.value = 880;
    const t = now + i * 0.35;
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.3, t + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.25);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.26);
  }
}

export default function QuestionTimer({ minutes, onMinutesChange, onTimeUpChange }: Props) {
  const [status, setStatus] = useState<Status>("idle");
  const [remaining, setRemaining] = useState(minutes * 60_000);
  const endsAt = useRef(0);
  const audio = useRef<AudioContext | null>(null);

  const duration = minutes * 60_000;

  // Finché il timer non parte, segue la durata scelta
  useEffect(() => {
    if (status === "idle") setRemaining(duration);
  }, [duration, status]);

  // Il conto alla rovescia si basa sull'orario di fine, così resta preciso anche se la scheda va in pausa
  useEffect(() => {
    if (status !== "running") return;
    const tick = () => {
      const left = Math.max(0, endsAt.current - Date.now());
      setRemaining(left);
      if (left === 0) setStatus("done");
    };
    tick();
    const id = window.setInterval(tick, 250);
    return () => window.clearInterval(id);
  }, [status]);

  useEffect(() => {
    onTimeUpChange(status === "done");
    if (status === "done") playAlarm(audio.current);
  }, [status]);

  // Tiene lo schermo acceso mentre il timer corre, dove il browser lo permette
  useEffect(() => {
    if (status !== "running" || !("wakeLock" in navigator)) return;
    let lock: WakeLockSentinel | null = null;
    let cancelled = false;
    const request = async () => {
      try {
        const next = await navigator.wakeLock.request("screen");
        if (cancelled) next.release();
        else lock = next;
      } catch {
        // Non disponibile: il timer funziona lo stesso
      }
    };
    const onVisible = () => document.visibilityState === "visible" && request();
    request();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", onVisible);
      lock?.release();
    };
  }, [status]);

  const start = () => {
    // L'audio va sbloccato con un tocco dell'utente, non a tempo scaduto
    try {
      audio.current ??= new AudioContext();
      audio.current.resume();
    } catch {
      audio.current = null;
    }
    endsAt.current = Date.now() + remaining;
    setStatus("running");
  };

  const pause = () => {
    setRemaining(Math.max(0, endsAt.current - Date.now()));
    setStatus("paused");
  };

  const reset = () => {
    setRemaining(duration);
    setStatus("idle");
  };

  const lastSeconds = status === "running" && remaining <= 30_000;

  return (
    <div className="mt-6 border-t border-line pt-6">
      <div className="flex items-baseline justify-between gap-4">
        <span className="label text-muted">Tempo per le domande</span>
        {status === "running" && <span className="label text-accent">In corso</span>}
        {status === "paused" && <span className="label text-muted">In pausa</span>}
      </div>

      <p
        role="timer"
        aria-label={`Tempo rimasto ${formatTime(remaining)}`}
        className={`mt-3 font-mono text-[72px] leading-none font-medium tracking-tight tabular-nums sm:text-[84px] ${
          status === "done" ? "time-up text-accent" : lastSeconds ? "text-accent" : "text-ink"
        }`}
      >
        {formatTime(remaining)}
      </p>

      <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-raised" aria-hidden="true">
        <div
          className="h-full origin-left rounded-full bg-accent transition-transform duration-300 ease-linear"
          style={{ transform: `scaleX(${duration ? remaining / duration : 0})` }}
        />
      </div>

      <p className="sr-only" aria-live="assertive">
        {status === "done" ? "Tempo scaduto. Votate chi è la spia." : ""}
      </p>

      {status === "idle" && (
        <>
          <div className="mt-5">
            <Stepper
              id="question-minutes"
              label="Durata"
              hint="In minuti"
              value={minutes}
              min={MIN_MINUTES}
              max={MAX_MINUTES}
              onChange={onMinutesChange}
            />
          </div>
          <button type="button" onClick={start} className="btn btn-primary btn-lg mt-5 w-full">
            Avvia il timer
            <Arrow />
          </button>
        </>
      )}

      {(status === "running" || status === "paused") && (
        <div className="mt-5 grid grid-cols-2 gap-2">
          {status === "running" ? (
            <button type="button" onClick={pause} className="btn btn-secondary btn-lg">
              Pausa
            </button>
          ) : (
            <button type="button" onClick={start} className="btn btn-primary btn-lg">
              Riprendi
            </button>
          )}
          <button type="button" onClick={reset} className="btn btn-secondary btn-lg">
            Azzera
          </button>
        </div>
      )}

      {status === "done" && (
        <button type="button" onClick={reset} className="btn btn-secondary mt-5 w-full">
          Azzera il timer
        </button>
      )}
    </div>
  );
}
