import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { QuestPin } from './QuestPin';

const circles = () => [...screen.getByRole('button').querySelectorAll(':scope > svg circle')];

describe('QuestPin', () => {
  it('keeps its broken ring without times', () => {
    render(<QuestPin kind="Flowers" label="Bring her flowers" />);
    expect(circles()).toHaveLength(1);
    expect(circles()[0]).toHaveAttribute('stroke-dasharray', '30 7.7');
  });

  it('lights a whole ring as far as the time has come, on a dark track', () => {
    render(<QuestPin kind="Food" label="Bring snacks" time="waiting" progress={{ kind: 'filling', fraction: 0.25 }} />);
    const [track, lit] = circles();
    expect(track).not.toHaveAttribute('stroke-dasharray');
    expect(lit).toHaveAttribute('stroke-dasharray', '25 100');
  });
});
