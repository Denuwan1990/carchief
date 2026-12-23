import type { VehicleSummary } from '../../src/domain';

export const mediaPath = '/api/v1/media/';

const mediaTypes = { avif: 'image/avif', webp: 'image/webp' } as const;

export interface MediaFile {
  readonly name: string;
  readonly width: number;
  readonly mediaType: (typeof mediaTypes)[keyof typeof mediaTypes];
}

/** The file name in an address of the build, for example `suzuki-swift-800.webp`. */
function mediaFile(url: string, width: number): MediaFile {
  const [, name, format] = /([a-z0-9-]+\.(avif|webp))$/.exec(url) ?? [];
  if (name === undefined || format === undefined)
    throw new Error('A demonstration photograph has no usable name.');
  return { name, width, mediaType: mediaTypes[format as keyof typeof mediaTypes] };
}

/** Every size and format of a photograph. */
export function filesOf(image: NonNullable<VehicleSummary['image']>): readonly MediaFile[] {
  const sets = [...(image.sources ?? []).map((source) => source.srcSet), image.srcSet ?? ''];
  return sets.flatMap((set) =>
    set
      .split(', ')
      .filter(Boolean)
      .map((entry) => {
        const [url = '', width = ''] = entry.split(' ');
        return mediaFile(url, Number.parseInt(width, 10));
      }),
  );
}

/**
 * The photographs that may be served, by name. A request only ever picks an
 * entry of this list; its text never becomes part of a path on the disk.
 */
export const listMedia = (vehicles: readonly VehicleSummary[]): ReadonlyMap<string, MediaFile> =>
  new Map(
    vehicles.flatMap(({ image }) =>
      image === undefined ? [] : filesOf(image).map((file) => [file.name, file] as const),
    ),
  );
