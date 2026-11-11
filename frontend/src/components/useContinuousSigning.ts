"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { API_URL } from "@/lib/api";
import { FrameQueue } from "@/lib/frameQueue";
import { alignConfidences, percent, type AcceptedSign } from "@/lib/conversation";
import type { LandmarkFrame } from "@/lib/landmarks";
import { connectPredict, predictUrl, type LiveSign, type PredictChannel, type PredictClient, type StreamStatus } from "@/lib/predictSocket";
import type { LandmarkCapture } from "./useLandmarkCapture";

const CHUNK_MS = 250;
const MAX_LOG = 6;

export interface SignLogEntry {
  id: number;
  accepted: boolean;
  /** The recognized gloss, or null for a sign below the threshold (shown as UNRECOGNIZED). */
  gloss: string | null;
  /** The model's confidence (0 to 1) for this sign, as reported by the server. */
  confidence: number;
  text: string;
}

/** What the interface prints for a sign the model did not accept: the word, the real best-guess confidence and the threshold. */
export const unrecognizedText = (confidence: number, threshold: number): string => `UNRECOGNIZED (best guess ${percent(confidence)}, below the ${percent(threshold)} threshold)`;

export interface ContinuousSigning {
  channel: PredictChannel;
  ready: boolean;
  /** True while a sign is being signed (the server sees raised, moving hands). */
  signing: boolean;
  sequence: string[];
  /** One entry per gloss of the sequence: the confidence the model reported for it (null when it cannot be matched). */
  confidences: (number | null)[];
  english: string;
  log: SignLogEntry[];
  error: string | null;
  undo: () => void;
  clear: () => void;
}

/**
 * Continuous sign recognition on the live prediction socket: while the camera runs, every extracted frame is queued and sent every 250 ms;
 * the server finds each sign and returns the running gloss sequence and English sentence. Landmarks only, never video.
 */
export function useContinuousSigning(capture: LandmarkCapture, enabled: boolean): ContinuousSigning {
  const { state, runId, setFrameListener } = capture;
  const running = state === "running";
  const [channel, setChannel] = useState<{ runId: number; value: PredictChannel } | null>(null);
  const [stream, setStream] = useState<{ runId: number; value: StreamStatus } | null>(null);
  const [log, setLog] = useState<SignLogEntry[]>([]);
  const [accepted, setAccepted] = useState<AcceptedSign[]>([]);
  const [error, setError] = useState<{ runId: number; message: string } | null>(null);
  const client = useRef<PredictClient | null>(null);
  const nextId = useRef(1);

  useEffect(() => {
    if (!running) return;
    const c = connectPredict(predictUrl(API_URL), {
      onState: (value) => {
        if (value.kind !== "connecting") setChannel({ runId, value });
      },
      onSign: (s: LiveSign) => {
        const gloss = s.gloss || s.label.toUpperCase(); // the same name the server puts in the sequence
        const text = s.accepted ? `${gloss} (${percent(s.confidence)})` : unrecognizedText(s.confidence, s.threshold);
        setLog((l) => [...l.slice(-(MAX_LOG - 1)), { id: nextId.current++, accepted: s.accepted, gloss: s.accepted ? gloss : null, confidence: s.confidence, text }]);
        if (s.accepted) setAccepted((a) => [...a.slice(-99), { gloss, confidence: s.confidence }]);
      },
      onStream: (value) => setStream({ runId, value }),
      onSequence: (u) => setStream((s) => ({ runId, value: { active: false, frames_seen: s?.value.frames_seen ?? 0, sequence: u.sequence, english: u.english } })),
      onError: (message) => setError({ runId, message }),
    });
    client.current = c;
    return () => {
      client.current = null;
      c.close();
    };
  }, [running, runId]);

  const current: PredictChannel = running ? (channel && channel.runId === runId ? channel.value : { kind: "connecting" }) : { kind: "idle" };
  const ready = current.kind === "ready";

  useEffect(() => {
    if (!running || !ready || !enabled) return;
    const q = new FrameQueue<LandmarkFrame>(300);
    setFrameListener((f) => q.push(f));
    const timer = setInterval(() => {
      const chunk = q.drain();
      if (chunk.length) client.current?.frames(chunk);
    }, CHUNK_MS);
    return () => {
      clearInterval(timer);
      setFrameListener(null);
      const chunk = q.drain();
      if (chunk.length) client.current?.frames(chunk);
      client.current?.flush();
    };
  }, [running, ready, enabled, setFrameListener]);

  const st = running && stream && stream.runId === runId ? stream.value : null;
  const err = running && error && error.runId === runId ? error.message : null;
  const undo = useCallback(() => {
    client.current?.undo();
    setAccepted((a) => a.slice(0, -1)); // the server drops the last sign of the sequence; so does the list of confidences
  }, []);
  const clear = useCallback(() => {
    client.current?.reset();
    setStream(null);
    setLog([]);
    setAccepted([]);
  }, []);

  const sequence = st?.sequence ?? [];
  return { channel: current, ready, signing: !!st?.active, sequence, confidences: alignConfidences(sequence, accepted), english: st?.english ?? "", log, error: err, undo, clear };
}
