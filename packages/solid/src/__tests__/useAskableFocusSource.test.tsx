import { describe, it, expect, afterEach, vi } from 'vitest';
import { renderHook } from '@solidjs/testing-library';
import { createAskableContext } from '@askable-ui/core';
import { useAskableFocusSource } from '../useAskableFocusSource.js';

describe('useAskableFocusSource (SolidJS)', () => {
  afterEach(() => {
    document.body.replaceChildren();
    vi.useRealTimers();
  });

  it('captures an element that is already focused when it mounts', async () => {
    const ctx = createAskableContext();
    const input = document.createElement('input');
    input.id = 'already-focused';
    document.body.append(input);
    input.focus();

    const { result, cleanup } = renderHook(() => useAskableFocusSource({ ctx }));
    expect(result.snapshot()).toMatchObject({ focused: { id: 'already-focused' }, hasFocus: true, focusChangeCount: 0 });

    cleanup();
    ctx.destroy();
  });

  it('tracks focus changes and deferred blur', () => {
    vi.useFakeTimers();
    const ctx = createAskableContext();
    const first = document.createElement('input');
    const second = document.createElement('button');
    first.id = 'first';
    second.id = 'second';
    document.body.append(first, second);
    const { result, cleanup } = renderHook(() => useAskableFocusSource({ ctx }));

    first.focus();
    second.focus();
    vi.runOnlyPendingTimers();
    expect(result.snapshot()).toMatchObject({ focused: { id: 'second' }, hasFocus: true, focusChangeCount: 2 });

    second.blur();
    vi.runOnlyPendingTimers();
    expect(result.snapshot()).toMatchObject({ focused: null, hasFocus: false, focusChangeCount: 2 });

    cleanup();
    ctx.destroy();
  });

  it('cancels a pending blur timer on cleanup', () => {
    vi.useFakeTimers();
    const ctx = createAskableContext();
    const { cleanup } = renderHook(() => useAskableFocusSource({ ctx }));
    const timersBeforeBlur = vi.getTimerCount();

    document.dispatchEvent(new FocusEvent('focusout'));
    document.dispatchEvent(new FocusEvent('focusout'));
    expect(vi.getTimerCount()).toBe(timersBeforeBlur + 1);

    cleanup();
    expect(vi.getTimerCount()).toBe(timersBeforeBlur);
    document.dispatchEvent(new FocusEvent('focusout'));
    expect(vi.getTimerCount()).toBe(timersBeforeBlur);
    ctx.destroy();
  });
});
