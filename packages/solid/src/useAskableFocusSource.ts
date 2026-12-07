import { createEffect, createSignal, onCleanup } from 'solid-js';
import { createAskableFocusSource, elementToFocusSnapshot } from '@askable-ui/core';
import type {
  AskableCreateFocusSourceOptions,
  AskableFocusedElementSnapshot,
  AskableFocusSourceSnapshot,
} from '@askable-ui/core';
import { useAskableSource, type UseAskableSourceOptions, type UseAskableSourceResult } from './useAskableSource.js';

export type { AskableFocusedElementSnapshot, AskableFocusSourceSnapshot };

export interface UseAskableFocusSourceOptions
  extends UseAskableSourceOptions,
    Omit<AskableCreateFocusSourceOptions, 'getSnapshot'> {
  /** Source registration id. Defaults to "focus". */
  id?: string;
}

export interface UseAskableFocusSourceResult extends UseAskableSourceResult {
  snapshot: () => AskableFocusSourceSnapshot | null;
}

/**
 * SolidJS primitive that tracks which element currently has keyboard focus and
 * exposes it to AI assistants so they can provide field-specific assistance.
 *
 * @example
 * ```tsx
 * const { snapshot } = useAskableFocusSource();
 * ```
 */
export function useAskableFocusSource(
  options: UseAskableFocusSourceOptions = {},
): UseAskableFocusSourceResult {
  const { id = 'focus', describe, kind, enabled, ctx, name, events } = options;

  const [snapshot, setSnapshot] = createSignal<AskableFocusSourceSnapshot | null>({
    focused: null, hasFocus: false, focusChangeCount: 0, lastChangedAt: null,
  });

  const source = createAskableFocusSource({ describe, kind, getSnapshot: snapshot });
  const result = useAskableSource(id, source, { enabled, ctx, name, events });

  let changeCount = 0;

  createEffect(() => {
    if (typeof document === 'undefined') return;
    const doc = document;
    let blurTimer: ReturnType<typeof setTimeout> | undefined;

    const cancelBlur = () => {
      if (blurTimer !== undefined) clearTimeout(blurTimer);
      blurTimer = undefined;
    };

    function handleFocusIn(e: FocusEvent): void {
      cancelBlur();
      const el = e.target as Element | null;
      changeCount += 1;
      setSnapshot({ focused: el ? elementToFocusSnapshot(el) : null, hasFocus: el != null, focusChangeCount: changeCount, lastChangedAt: new Date().toISOString() });
      result.notifyChanged();
    }

    function handleFocusOut(): void {
      cancelBlur();
      blurTimer = setTimeout(() => {
        blurTimer = undefined;
        const active = doc.activeElement;
        if (!active || active === doc.body) {
          setSnapshot({ focusChangeCount: changeCount, focused: null, hasFocus: false, lastChangedAt: new Date().toISOString() });
          result.notifyChanged();
        }
      }, 0);
    }

    const active = doc.activeElement;
    const focused = active && active !== doc.body ? active : null;
    setSnapshot({ focused: focused ? elementToFocusSnapshot(focused) : null, hasFocus: focused !== null, focusChangeCount: changeCount, lastChangedAt: null });
    result.notifyChanged();

    doc.addEventListener('focusin', handleFocusIn);
    doc.addEventListener('focusout', handleFocusOut);
    onCleanup(() => {
      cancelBlur();
      doc.removeEventListener('focusin', handleFocusIn);
      doc.removeEventListener('focusout', handleFocusOut);
    });
  });

  return { ...result, snapshot };
}
