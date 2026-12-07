import { act, render } from '@testing-library/react';
import { createAskableContext } from '@askable-ui/core';
import { useAskableWindowSource } from '../useAskableWindowSource.js';

function WindowConsumer({ ctx, tick }: { ctx: ReturnType<typeof createAskableContext>; tick: number }) {
  useAskableWindowSource({ ctx, throttleMs: 100 });
  return <span>{tick}</span>;
}

describe('useAskableWindowSource', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it('does not re-subscribe window listeners when the host rerenders', () => {
    const ctx = createAskableContext();
    const add = vi.spyOn(window, 'addEventListener');
    const view = render(<WindowConsumer ctx={ctx} tick={0} />);
    const resizeSubscriptions = () => add.mock.calls.filter(([type]) => type === 'resize').length;
    const initial = resizeSubscriptions();

    view.rerender(<WindowConsumer ctx={ctx} tick={1} />);
    view.rerender(<WindowConsumer ctx={ctx} tick={2} />);

    expect(resizeSubscriptions()).toBe(initial);
    view.unmount();
    ctx.destroy();
  });

  it('keeps a pending throttled notification when the host rerenders', () => {
    vi.useFakeTimers();
    const ctx = createAskableContext();
    const view = render(<WindowConsumer ctx={ctx} tick={0} />);
    const changed = vi.fn();
    ctx.on('sourcechange', changed);

    act(() => { window.dispatchEvent(new Event('resize')); });
    view.rerender(<WindowConsumer ctx={ctx} tick={1} />);
    act(() => { vi.advanceTimersByTime(150); });

    expect(changed).toHaveBeenCalled();
    view.unmount();
    ctx.destroy();
  });
});
