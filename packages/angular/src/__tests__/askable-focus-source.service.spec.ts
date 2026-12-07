import { TestBed } from '@angular/core/testing';
import { AskableFocusSourceService } from '../askable-focus-source.service.js';

describe('AskableFocusSourceService', () => {
  let service: AskableFocusSourceService;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [AskableFocusSourceService] });
    service = TestBed.inject(AskableFocusSourceService);
  });

  afterEach(() => {
    TestBed.resetTestingModule();
    document.body.replaceChildren();
    vi.useRealTimers();
  });

  it('captures an element that is already focused at init', () => {
    const input = document.createElement('input');
    input.id = 'already-focused';
    document.body.append(input);
    input.focus();

    service.init();
    expect(service.snapshot).toMatchObject({ focused: { id: 'already-focused' }, hasFocus: true, focusChangeCount: 0 });
  });

  it('tracks focus changes and deferred blur', () => {
    vi.useFakeTimers();
    const first = document.createElement('input');
    const second = document.createElement('button');
    first.id = 'first';
    second.id = 'second';
    document.body.append(first, second);
    service.init();

    first.focus();
    second.focus();
    vi.runOnlyPendingTimers();
    expect(service.snapshot).toMatchObject({ focused: { id: 'second' }, hasFocus: true, focusChangeCount: 2 });

    second.blur();
    vi.runOnlyPendingTimers();
    expect(service.snapshot).toMatchObject({ focused: null, hasFocus: false, focusChangeCount: 2 });
  });

  it('does not let a blur from a previous init overwrite the next one', () => {
    vi.useFakeTimers();
    const input = document.createElement('input');
    input.id = 'kept';
    document.body.append(input);
    service.init();

    // Blur is deferred; re-initialising while it is pending must cancel it.
    document.dispatchEvent(new FocusEvent('focusout'));
    input.focus();
    service.init({ id: 'focus-2' });
    vi.runOnlyPendingTimers();

    expect(service.sourceId).toBe('focus-2');
    expect(service.snapshot).toMatchObject({ focused: { id: 'kept' }, hasFocus: true });
  });

  it('cancels a pending blur timer on unregister', () => {
    vi.useFakeTimers();
    service.init();
    const timersBeforeBlur = vi.getTimerCount();

    document.dispatchEvent(new FocusEvent('focusout'));
    expect(vi.getTimerCount()).toBe(timersBeforeBlur + 1);

    service.unregister();
    expect(vi.getTimerCount()).toBe(timersBeforeBlur);
  });
});
