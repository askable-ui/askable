// @vitest-environment node
import { describe, it, expect } from 'vitest';
import { render } from 'svelte/server';
import AllHooksSsr from './AllHooksSsr.svelte';

// Svelte runs onDestroy during server rendering (onMount never runs there), so a
// hook that touches `window` or `document` in onDestroy throws for the whole request.
describe('runes hooks during SSR', () => {
  it('render on the server without touching browser globals', () => {
    expect(typeof document).toBe('undefined');
    expect(typeof window).toBe('undefined');
    expect(render(AllHooksSsr).body).toContain('rendered');
  });
});
