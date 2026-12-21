import { act, renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it } from 'vitest';

import { destinationCountries, ports } from '@/data';

import { DestinationProvider, useDestination } from './DestinationProvider';

const wrapper = ({ children }: { children: ReactNode }) => (
  <DestinationProvider countries={destinationCountries.map((country) => country.code)} ports={ports}>
    {children}
  </DestinationProvider>
);

describe('DestinationProvider', () => {
  it('starts with no destination', () => {
    const { result } = renderHook(() => useDestination(), { wrapper });
    expect(result.current.selection).toEqual({ countryCode: null, portId: null });
    expect(result.current.port).toBeNull();
  });

  it('choosing a port also sets its country', () => {
    const { result } = renderHook(() => useDestination(), { wrapper });
    act(() => {
      result.current.setPort('LKHBA');
    });
    expect(result.current.selection).toEqual({ countryCode: 'LK', portId: 'LKHBA' });
    expect(result.current.port?.id).toBe('LKHBA');
  });

  it('changing to another country clears a port that does not belong to it and reports it', () => {
    const { result } = renderHook(() => useDestination(), { wrapper });
    act(() => {
      result.current.setPort('LKHBA');
    });
    let cleared = false;
    act(() => {
      cleared = result.current.setCountry('KE').portCleared;
    });
    expect(cleared).toBe(true);
    expect(result.current.selection).toEqual({ countryCode: 'KE', portId: null });
  });

  it('keeps a port that belongs to the chosen country', () => {
    const { result } = renderHook(() => useDestination(), { wrapper });
    act(() => {
      result.current.setPort('LKCMB');
    });
    act(() => {
      result.current.setCountry('LK');
    });
    expect(result.current.selection.portId).toBe('LKCMB');
  });

  it('lists the ports of a country', () => {
    const { result } = renderHook(() => useDestination(), { wrapper });
    expect(result.current.portsFor('LK').map((port) => port.id)).toEqual(['LKCMB', 'LKHBA']);
    expect(result.current.portsFor(null)).toHaveLength(6);
  });

  it('clears the destination', () => {
    const { result } = renderHook(() => useDestination(), { wrapper });
    act(() => {
      result.current.setPort('ZADUR');
    });
    act(() => {
      result.current.clear();
    });
    expect(result.current.selection).toEqual({ countryCode: null, portId: null });
  });

  it('ignores an unknown port', () => {
    const { result } = renderHook(() => useDestination(), { wrapper });
    act(() => {
      result.current.setPort('XXXXX');
    });
    expect(result.current.selection.portId).toBeNull();
  });
});
