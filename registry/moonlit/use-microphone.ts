"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * How loud the microphone is, twenty times a second, for Voice's `live`. It asks for the microphone when `start` is
 * called and not before, and lets go of it on `stop` or when the part leaves the page.
 */
export function useMicrophone() {
  const [levels, setLevels] = useState<number[]>([]);
  const [error, setError] = useState<Error | null>(null);
  const end = useRef<() => void>(() => {});
  const stop = useCallback(() => {
    end.current();
    end.current = () => {};
  }, []);
  const start = useCallback(async () => {
    end.current();
    setLevels([]);
    setError(null);
    let over = false;
    end.current = () => void (over = true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const letGo = () => stream.getTracks().forEach((t) => t.stop());
      // stopped before permission was given
      if (over) return letGo();
      const audio = new AudioContext();
      const ear = audio.createAnalyser();
      ear.fftSize = 1024;
      audio.createMediaStreamSource(stream).connect(ear);
      const wave = new Float32Array(ear.fftSize);
      const timer = window.setInterval(() => {
        ear.getFloatTimeDomainData(wave);
        const loud = Math.sqrt(wave.reduce((n, v) => n + v * v, 0) / wave.length);
        // speech is quiet by the numbers; this puts an ordinary voice near the middle
        setLevels((all) => [...all.slice(-1200), Math.min(1, (loud * 9) ** 0.7)]);
      }, 50);
      end.current = () => {
        clearInterval(timer);
        letGo();
        void audio.close();
      };
    } catch (e) {
      setError(e instanceof Error ? e : new Error(String(e)));
    }
  }, []);
  useEffect(() => stop, [stop]);
  return { levels, error, start, stop };
}
