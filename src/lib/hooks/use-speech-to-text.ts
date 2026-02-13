"use client";

import { useState, useCallback, useRef, useEffect } from "react";

interface SpeechToTextResult {
  /** Whether the browser supports the Web Speech API */
  isSupported: boolean;
  /** Whether the microphone is currently recording */
  isListening: boolean;
  /** The current transcript (final + interim) */
  transcript: string;
  /** Start listening */
  start: () => void;
  /** Stop listening */
  stop: () => void;
  /** Clear the transcript buffer without stopping recognition */
  clearTranscript: () => void;
}

/**
 * Hook that wraps the browser Web Speech API (SpeechRecognition).
 * Works in Chrome, Edge, Safari 14.1+. Gracefully degrades in unsupported browsers.
 *
 * @param onResult - Called with the final transcript when speech is recognized
 */
export function useSpeechToText(
  onResult?: (transcript: string) => void
): SpeechToTextResult {
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState("");
  const recognitionRef = useRef<SpeechRecognition | null>(null);
  // Keep the accumulated final transcript in a ref so clearTranscript can
  // reset it even while recognition is still running.
  const finalTranscriptRef = useRef("");

  // Detect support inside useEffect so the value is consistent between
  // server render (always false) and client hydration (false initially,
  // then true after the effect runs). This avoids hydration mismatches.
  const [isSupported, setIsSupported] = useState(false);
  useEffect(() => {
    setIsSupported(
      typeof window !== "undefined" &&
        ("SpeechRecognition" in window || "webkitSpeechRecognition" in window)
    );
  }, []);

  useEffect(() => {
    return () => {
      // Cleanup on unmount
      if (recognitionRef.current) {
        recognitionRef.current.abort();
        recognitionRef.current = null;
      }
    };
  }, []);

  const start = useCallback(() => {
    if (!isSupported) return;

    // If already listening, don't start a second instance
    if (recognitionRef.current) return;

    const SpeechRecognitionAPI =
      window.SpeechRecognition || window.webkitSpeechRecognition;

    const recognition = new SpeechRecognitionAPI();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = "en-US";

    finalTranscriptRef.current = "";

    recognition.onresult = (event: SpeechRecognitionEvent) => {
      let interim = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        if (result.isFinal) {
          finalTranscriptRef.current += result[0].transcript + " ";
        } else {
          interim += result[0].transcript;
        }
      }
      const combined = (finalTranscriptRef.current + interim).trim();
      setTranscript(combined);
    };

    recognition.onerror = (event) => {
      console.error("[SpeechToText] Error:", event.error);
      if (event.error !== "aborted") {
        setIsListening(false);
      }
    };

    recognition.onend = () => {
      setIsListening(false);
      recognitionRef.current = null;
      if (finalTranscriptRef.current.trim() && onResult) {
        onResult(finalTranscriptRef.current.trim());
      }
    };

    recognitionRef.current = recognition;

    try {
      recognition.start();
      setIsListening(true);
      setTranscript("");
    } catch (err) {
      // start() can throw synchronously (NotAllowedError, InvalidStateError, etc.)
      console.error("[SpeechToText] Failed to start:", err);
      setIsListening(false);
      recognitionRef.current = null;
    }
  }, [isSupported, onResult]);

  const stop = useCallback(() => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
      // onend handler will clean up recognitionRef and set isListening
    }
  }, []);

  const clearTranscript = useCallback(() => {
    finalTranscriptRef.current = "";
    setTranscript("");
  }, []);

  return { isSupported, isListening, transcript, start, stop, clearTranscript };
}
