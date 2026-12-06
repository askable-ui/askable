import { describe, expect, it, afterEach, vi } from 'vitest';
import { mount } from '@vue/test-utils';
import { defineComponent } from 'vue';
import { createAskableContext } from '@askable-ui/core';
import { useAskableFocusSource, type UseAskableFocusSourceResult } from '../useAskableFocusSource.js';

function mountFocus(ctx: ReturnType<typeof createAskableContext>) {
  let hook!: UseAskableFocusSourceResult;
  const wrapper = mount(defineComponent({
    setup() { hook = useAskableFocusSource({ ctx }); return {}; },
    template: '<div />',
  }), { attachTo: document.body });
  return { hook, wrapper };
}

describe('useAskableFocusSource (Vue)', () => {
  afterEach(() => {
    document.body.replaceChildren();
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it('captures an element that is already focused when it mounts', async () => {
    const ctx = createAskableContext();
    const input = document.createElement('input');
    input.id = 'already-focused';
    document.body.append(input);
    input.focus();

    const { hook, wrapper } = mountFocus(ctx);
    expect(hook.snapshot.value).toMatchObject({ focused: { id: 'already-focused' }, hasFocus: true, focusChangeCount: 0 });
    expect((await hook.resolve()).data).toEqual(hook.snapshot.value);

    wrapper.unmount();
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
    const { hook, wrapper } = mountFocus(ctx);

    first.focus();
    second.focus();
    vi.runOnlyPendingTimers();
    expect(hook.snapshot.value).toMatchObject({ focused: { id: 'second' }, hasFocus: true, focusChangeCount: 2 });

    second.blur();
    vi.runOnlyPendingTimers();
    expect(hook.snapshot.value).toMatchObject({ focused: null, hasFocus: false, focusChangeCount: 2 });

    wrapper.unmount();
    ctx.destroy();
  });

  it('removes listeners and cancels a pending blur timer on unmount', () => {
    vi.useFakeTimers();
    const ctx = createAskableContext();
    const { wrapper } = mountFocus(ctx);
    const timersBeforeBlur = vi.getTimerCount();

    document.dispatchEvent(new FocusEvent('focusout'));
    document.dispatchEvent(new FocusEvent('focusout'));
    expect(vi.getTimerCount()).toBe(timersBeforeBlur + 1);

    wrapper.unmount();
    expect(vi.getTimerCount()).toBe(timersBeforeBlur);
    document.dispatchEvent(new FocusEvent('focusout'));
    expect(vi.getTimerCount()).toBe(timersBeforeBlur);
    ctx.destroy();
  });
});
