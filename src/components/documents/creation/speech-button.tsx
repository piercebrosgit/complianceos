"use client";

import { Mic, MicOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface SpeechButtonProps {
  isListening: boolean;
  isSupported: boolean;
  onToggle: () => void;
  className?: string;
}

export function SpeechButton({
  isListening,
  isSupported,
  onToggle,
  className,
}: SpeechButtonProps) {
  if (!isSupported) return null;

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      onClick={onToggle}
      title={isListening ? "Stop recording" : "Voice input"}
      className={cn(
        "h-9 w-9 shrink-0 transition-all",
        isListening &&
          "bg-red-100 text-red-600 hover:bg-red-200 dark:bg-red-900/40 dark:text-red-400 dark:hover:bg-red-900/60",
        className
      )}
    >
      {isListening ? (
        <MicOff className="h-4 w-4 animate-pulse" />
      ) : (
        <Mic className="h-4 w-4" />
      )}
    </Button>
  );
}
