import type { VehicleImage } from '@/domain';

/*
 * Local photograph files, by name and width. Vite adds a content hash to each
 * file and serves it from this app, so no image request leaves the site.
 * Sources, authors, licences and changes are listed in imageLicences.ts and,
 * with the two generated hero pictures, in photos/LICENCES.md.
 */
const files = import.meta.glob<string>('./photos/*.{avif,webp}', {
  eager: true,
  import: 'default',
  query: '?url',
});

function fileUrl(name: string, width: number, format: 'avif' | 'webp'): string {
  const url = files[`./photos/${name}-${String(width)}.${format}`];
  if (url === undefined) throw new Error(`Missing photograph: ${name}, ${String(width)} px, ${format}`);
  return url;
}

const srcSet = (name: string, widths: readonly number[], format: 'avif' | 'webp') =>
  widths.map((width) => `${fileUrl(name, width, format)} ${String(width)}w`).join(', ');

/** Every photograph is offered as AVIF first and WebP second. */
function photo(name: string, widths: readonly number[], ratio: number): VehicleImage {
  const largest = Math.max(...widths);
  return {
    src: fileUrl(name, largest, 'webp'),
    srcSet: srcSet(name, widths, 'webp'),
    sources: [{ type: 'image/avif', srcSet: srcSet(name, widths, 'avif') }],
    width: largest,
    height: Math.round(largest / ratio),
    licenceId: name,
  };
}

const cardPhoto = (name: string) => ({ ...photo(name, [400, 800], 4 / 3), isActualVehicle: false });

/** Photographs of the same model as a listing. None of them shows the listed vehicle. */
export const vehiclePhotos = {
  suzukiSwift: cardPhoto('suzuki-swift'),
  toyotaCorollaFielder: cardPhoto('toyota-corolla-fielder'),
  nissanXTrail: cardPhoto('nissan-x-trail'),
  toyotaSienta: cardPhoto('toyota-sienta'),
  mazdaCx60: cardPhoto('mazda-cx-60'),
  hondaFit: cardPhoto('honda-fit'),
  suzukiJimny: cardPhoto('suzuki-jimny'),
} as const;

const generatedPicture = (name: string) => photo(name, [768, 1280, 1956], 1956 / 768);

/**
 * One picture for each hero story. The cars were made with AI for the prototype
 * and are nobody's stock. The car carrier is a photograph; it shows neither
 * Japan nor a CarChief route.
 */
export const heroPhotos = {
  stock: generatedPicture('hero-courtyard'),
  market: generatedPicture('hero-hall'),
  port: photo('car-carrier', [768, 1280, 1920], 2),
} as const;
