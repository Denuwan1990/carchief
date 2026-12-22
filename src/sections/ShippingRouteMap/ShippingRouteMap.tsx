import type { CSSProperties } from 'react';

import styles from './ShippingRouteMap.module.css';
import { landDots, mapSize, originPoint, routes, type MapPoint } from './routeMapDrawing';

export interface RouteMapPort {
  /** UN/LOCODE, for example "LKHBA". */
  readonly id: string;
  /** Translated port name. */
  readonly name: string;
}

export interface ShippingRouteMapProps {
  /** Translated name of the place every route starts from. */
  readonly originName: string;
  /** Ports to show. A port without a drawn route is left off the map. */
  readonly ports: readonly RouteMapPort[];
  readonly selectedPortId: string | null;
  /** Says that the drawing is schematic, and what the solid line means. Names the figure. */
  readonly caption: string;
}

/** Which side of its marker a label sits on, so close neighbours stay apart. */
const labelSide: Readonly<Record<string, 'left' | 'right' | 'above' | 'below'>> = {
  LKCMB: 'above',
  LKHBA: 'below',
  KEMBA: 'left',
  ZADUR: 'left',
  AEJEA: 'left',
};

const place = ({ x, y }: MapPoint) =>
  ({
    '--map-x': `${String((x / mapSize.width) * 100)}%`,
    '--map-y': `${String((y / mapSize.height) * 100)}%`,
  }) as CSSProperties;

/**
 * An original schematic of example routes from Japan. It illustrates the port
 * choice next to it and is not a control: everything it shows is also in that
 * list and in the caption, so the drawing itself is hidden from assistive
 * technology. The selected route differs by line style, width and label, not
 * only by colour. The map keeps its direction in right-to-left pages, because
 * geography does not mirror.
 */
export function ShippingRouteMap({ originName, ports, selectedPortId, caption }: ShippingRouteMapProps) {
  const drawn = ports.flatMap((port) => {
    const route = routes[port.id];
    return route === undefined ? [] : [{ ...port, route, isSelected: port.id === selectedPortId }];
  });
  // The selected route is painted last, so it is never crossed by a dashed one.
  const ordered = [...drawn].sort((a, b) => Number(a.isSelected) - Number(b.isSelected));

  return (
    <figure className={styles.figure}>
      <div className={styles.map} dir="ltr" aria-hidden="true">
        <svg
          className={styles.drawing}
          viewBox={`0 0 ${String(mapSize.width)} ${String(mapSize.height)}`}
          focusable="false"
          fill="none"
          strokeLinecap="round"
        >
          <path className={styles.land} d={landDots} strokeDasharray="0 10" />
          {ordered.map((port) => (
            <path
              key={port.id}
              className={styles.route}
              data-route={port.id}
              data-selected={port.isSelected || undefined}
              d={port.route.path}
            />
          ))}
          {ordered.map((port) => (
            <circle
              key={port.id}
              className={styles.port}
              data-selected={port.isSelected || undefined}
              cx={port.route.x}
              cy={port.route.y}
              r={port.isSelected ? 8 : 5}
            />
          ))}
          <circle className={styles.originRing} cx={originPoint.x} cy={originPoint.y} r="12" />
          <circle className={styles.origin} cx={originPoint.x} cy={originPoint.y} r="6" />
        </svg>
        <span className={styles.label} data-side="left" data-origin="" style={place(originPoint)}>
          {originName}
        </span>
        {drawn.map((port) => (
          <span
            key={port.id}
            className={styles.label}
            data-side={labelSide[port.id] ?? 'right'}
            data-selected={port.isSelected || undefined}
            style={place(port.route)}
          >
            {port.name}
          </span>
        ))}
      </div>
      <figcaption className={styles.caption}>{caption}</figcaption>
    </figure>
  );
}
