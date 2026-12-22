import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { ports } from '@/data';

import { routes } from './routeMapDrawing';
import { ShippingRouteMap } from './ShippingRouteMap';

const named = ports.map((port) => ({ id: port.id, name: `Port ${port.id}` }));

describe('ShippingRouteMap', () => {
  it('has an example route for every port the site offers', () => {
    expect(ports.filter((port) => routes[port.id] === undefined)).toEqual([]);
  });

  it('is a captioned figure whose drawing is hidden from assistive technology', () => {
    render(
      <ShippingRouteMap originName="Japan" ports={named} selectedPortId={null} caption="Example routes" />,
    );
    const figure = screen.getByRole('figure');
    expect(screen.getByText('Example routes').closest('figure')).toBe(figure);
    expect(figure.querySelector('[aria-hidden="true"]')).toHaveTextContent('Japan');
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('marks only the selected route', () => {
    const { container, rerender } = render(
      <ShippingRouteMap originName="Japan" ports={named} selectedPortId={null} caption="Example routes" />,
    );
    expect(container.querySelectorAll('path[data-route]')).toHaveLength(6);
    expect(container.querySelectorAll('[data-selected]')).toHaveLength(0);
    rerender(
      <ShippingRouteMap originName="Japan" ports={named} selectedPortId="LKHBA" caption="Example routes" />,
    );
    expect(container.querySelector('path[data-selected]')).toHaveAttribute('data-route', 'LKHBA');
    expect(container.querySelectorAll('path[data-selected]')).toHaveLength(1);
  });

  it('leaves a port without a drawing off the map instead of guessing where it is', () => {
    const { container } = render(
      <ShippingRouteMap
        originName="Japan"
        ports={[...named, { id: 'XXNEW', name: 'New port' }]}
        selectedPortId="XXNEW"
        caption="Example routes"
      />,
    );
    expect(container.querySelectorAll('path[data-route]')).toHaveLength(6);
    expect(screen.queryByText('New port')).not.toBeInTheDocument();
  });
});
