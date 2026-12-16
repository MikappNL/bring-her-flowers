import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { initial } from '../../lib/avatar';
import { Avatar } from './Avatar';

describe('Avatar', () => {
  it('shows the emoji when there is one', () => {
    const { container } = render(<Avatar name="Jess" colour="Teal" emoji="🌷" />);
    expect(container).toHaveTextContent('🌷');
  });

  it('shows the first letter otherwise', () => {
    render(<Avatar name="jess" colour="Teal" />);
    expect(screen.getByText('J')).toHaveClass('bg-avatar-teal');
  });

  it.each([
    ['Émile', 'É'],
    ['  mika', 'M'],
    ['', '?'],
  ])('takes %j as %s', (name, expected) => {
    expect(initial(name)).toBe(expected);
  });
});
