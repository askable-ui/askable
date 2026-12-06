import { render } from '@testing-library/react';
import { createAskableContext } from '@askable-ui/core';
import { useAskableCartSource } from '../useAskableCartSource.js';
import { useAskableDialogSource } from '../useAskableDialogSource.js';
import { useAskableWindowSource } from '../useAskableWindowSource.js';
import { useAskableTableSource } from '../useAskableTableSource.js';

type Ctx = ReturnType<typeof createAskableContext>;

// Each hook memoizes its core source; a describe callback passed on a later
// render must still reach the prompt rather than the one from the first render.
const cases: Array<[string, string, (props: { ctx: Ctx; label: string }) => null]> = [
  ['useAskableCartSource', 'cart', ({ ctx, label }) => { useAskableCartSource({ ctx, describe: () => label }); return null; }],
  ['useAskableDialogSource', 'dialogs', ({ ctx, label }) => { useAskableDialogSource({ ctx, describe: () => label }); return null; }],
  ['useAskableWindowSource', 'window', ({ ctx, label }) => { useAskableWindowSource({ ctx, describe: () => label }); return null; }],
  ['useAskableTableSource', 'table', ({ ctx, label }) => { useAskableTableSource({ ctx, rows: [], describe: label }); return null; }],
];

describe.each(cases)('%s', (_name, id, Consumer) => {
  it('uses the describe from the latest render', async () => {
    const ctx = createAskableContext();
    const view = render(<Consumer ctx={ctx} label="first description" />);
    expect(await ctx.toPromptContextAsync({ sources: [id] })).toContain('first description');

    view.rerender(<Consumer ctx={ctx} label="second description" />);
    const prompt = await ctx.toPromptContextAsync({ sources: [id] });
    expect(prompt).toContain('second description');
    expect(prompt).not.toContain('first description');

    view.unmount();
    ctx.destroy();
  });
});
