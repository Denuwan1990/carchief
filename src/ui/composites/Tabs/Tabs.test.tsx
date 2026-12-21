import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { I18nProvider } from 'react-aria-components';
import { describe, expect, it } from 'vitest';

import { Tabs } from './Tabs';

const items = [
  { id: 'japan', label: 'Japan', content: <p>Vehicles shipped from Japan</p> },
  { id: 'uk', label: 'United Kingdom', content: <p>Vehicles shipped from the UK</p> },
  { id: 'thailand', label: 'Thailand', content: <p>Vehicles shipped from Thailand</p> },
] as const;

describe('Tabs', () => {
  it('renders a named tab list with the first panel shown', () => {
    render(<Tabs label="Source country" items={items} />);
    expect(screen.getByRole('tablist', { name: 'Source country' })).toBeInTheDocument();
    expect(screen.getAllByRole('tab')).toHaveLength(3);
    expect(screen.getByRole('tab', { name: 'Japan' })).toHaveAttribute('aria-selected', 'true');
    const panel = screen.getByRole('tabpanel');
    expect(panel).toHaveTextContent('Vehicles shipped from Japan');
    expect(panel).toHaveAccessibleName('Japan');
  });

  it('honours defaultSelectedId', () => {
    render(<Tabs label="Source country" items={items} defaultSelectedId="uk" />);
    expect(screen.getByRole('tab', { name: 'United Kingdom' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tabpanel')).toHaveTextContent('Vehicles shipped from the UK');
  });

  it('moves selection with the arrow keys, Home and End', async () => {
    const user = userEvent.setup();
    render(<Tabs label="Source country" items={items} />);
    await user.tab();
    expect(screen.getByRole('tab', { name: 'Japan' })).toHaveFocus();
    await user.keyboard('{ArrowRight}');
    expect(screen.getByRole('tab', { name: 'United Kingdom' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tabpanel')).toHaveTextContent('Vehicles shipped from the UK');
    await user.keyboard('{End}');
    expect(screen.getByRole('tab', { name: 'Thailand' })).toHaveAttribute('aria-selected', 'true');
    await user.keyboard('{Home}');
    expect(screen.getByRole('tab', { name: 'Japan' })).toHaveAttribute('aria-selected', 'true');
    await user.keyboard('{ArrowLeft}');
    expect(screen.getByRole('tab', { name: 'Thailand' })).toHaveAttribute('aria-selected', 'true');
  });

  it('moves forward with ArrowLeft in right-to-left languages', async () => {
    const user = userEvent.setup();
    render(
      <I18nProvider locale="ar">
        <Tabs label="بلد المصدر" items={items} />
      </I18nProvider>,
    );
    await user.tab();
    await user.keyboard('{ArrowLeft}');
    expect(screen.getByRole('tab', { name: 'United Kingdom' })).toHaveAttribute('aria-selected', 'true');
  });

  it('selects a tab on click', async () => {
    const user = userEvent.setup();
    render(<Tabs label="Source country" items={items} />);
    await user.click(screen.getByRole('tab', { name: 'Thailand' }));
    expect(screen.getByRole('tabpanel')).toHaveTextContent('Vehicles shipped from Thailand');
  });
});
