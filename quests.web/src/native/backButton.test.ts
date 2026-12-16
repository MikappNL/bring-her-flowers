import { describe, expect, it, vi } from 'vitest';
import { closeTopSheet } from './backButton';

describe('closeTopSheet', () => {
  it('closes the sheet opened last, as Escape does', () => {
    document.body.innerHTML = '<dialog open id="first"></dialog><dialog open id="second"></dialog>';
    const cancelled: string[] = [];
    document.querySelectorAll('dialog').forEach((dialog) => dialog.addEventListener('cancel', () => cancelled.push(dialog.id)));

    expect(closeTopSheet()).toBe(true);
    expect(cancelled).toEqual(['second']);
  });

  it('says so when nothing is open, so back can leave the app', () => {
    document.body.innerHTML = '<dialog id="closed"></dialog>';
    const onCancel = vi.fn();
    document.querySelector('dialog')!.addEventListener('cancel', onCancel);

    expect(closeTopSheet()).toBe(false);
    expect(onCancel).not.toHaveBeenCalled();
  });
});
