/**
 * Clipboard detection hook — automatically detects an eFootball room code
 * when the app returns to the foreground (background → active).
 *
 * - Reads the clipboard via expo-clipboard on AppState change.
 * - If the clipboard contains a valid room code, calls `onDetected(code)`.
 * - Remembers the last detected code so the same code is never shown twice.
 */
import { useCallback, useEffect, useRef } from 'react';
import { AppState } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { normalizeRoomCode } from '@/lib/room-code';

/** Keep the last detected code in memory so we don't re-prompt for the same code. */
let lastDetectedCode: string | null = null;

interface Options {
  /** Called when a valid room code is detected on the clipboard. */
  onDetected?: (code: string) => void;
  /** Optional: only trigger when the app transitions background → active. */
  enabled?: boolean;
}

/**
 * Watch AppState and read the clipboard when the app becomes active.
 * Returns the currently detected code (if any) for immediate display.
 */
export function useClipboardDetection({ onDetected, enabled = true }: Options = {}) {
  const onDetectedRef = useRef(onDetected);
  onDetectedRef.current = onDetected;

  useEffect(() => {
    if (!enabled) return;

    let active = true;

    const checkClipboard = async () => {
      try {
        const text = await Clipboard.getStringAsync();
        if (!text) return;
        const code = normalizeRoomCode(text);
        if (!code) return;
        // Don't re-prompt for the same code we already surfaced.
        if (code === lastDetectedCode) return;
        lastDetectedCode = code;
        if (active) onDetectedRef.current?.(code);
      } catch {
        // Clipboard read failed — ignore silently.
      }
    };

    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') checkClipboard();
    });

    // Also check once on mount (covers the case where the app launches
    // straight into a state where the code was already copied).
    checkClipboard();

    return () => {
      active = false;
      subscription.remove();
    };
  }, [enabled]);

  /** Allow a caller to manually reset the "already seen" guard. */
  const reset = useCallback(() => {
    lastDetectedCode = null;
  }, []);

  return { reset };
}
