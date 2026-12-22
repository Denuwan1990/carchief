/** What was changed in a photograph. The credits page describes each one in the visitor's language. */
export type ImageChange =
  | 'cropped'
  | 'extendedBackground'
  | 'softenedPrices'
  | 'softenedSigns'
  | 'softenedPlate'
  | 'softenedStickers'
  | 'softenedShipName'
  | 'resized';

/** Credit and licence record of one photograph. Checked on Wikimedia Commons on 22 December 2026. */
export interface ImageCredit {
  /** The `licenceId` of the image and the name of its files in ./photos. */
  readonly id: string;
  /** What the photograph shows. */
  readonly subject: string;
  readonly originalTitle: string;
  readonly author: string;
  readonly sourceUrl: string;
  readonly licence: string;
  readonly licenceUrl: string;
  readonly changes: readonly ImageChange[];
}

const licences = {
  bySa: {
    licence: 'CC BY-SA 4.0',
    licenceUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
  },
  by: { licence: 'CC BY 4.0', licenceUrl: 'https://creativecommons.org/licenses/by/4.0/' },
  zero: { licence: 'CC0 1.0', licenceUrl: 'https://creativecommons.org/publicdomain/zero/1.0/' },
} as const;

const commons = (file: string) => `https://commons.wikimedia.org/wiki/File:${file}`;

export const imageCredits: readonly ImageCredit[] = [
  {
    id: 'suzuki-swift',
    subject: 'Suzuki Swift',
    originalTitle: 'Suzuki SWIFT HYBRID MZ (5AA-ZCEDS) front',
    author: 'Tokumeigakarinoaoshima',
    sourceUrl: commons('Suzuki_SWIFT_HYBRID_MZ_(5AA-ZCEDS)_front.jpg'),
    ...licences.bySa,
    changes: ['cropped', 'softenedPrices', 'softenedSigns', 'resized'],
  },
  {
    id: 'toyota-corolla-fielder',
    subject: 'Toyota Corolla Fielder',
    originalTitle: '2021 Toyota Corolla Fielder Hybrid EX in Super White II, front right',
    author: 'Mr.choppers',
    sourceUrl: commons('2021_Toyota_Corolla_Fielder_Hybrid_EX_in_Super_White_II,_front_right.jpg'),
    ...licences.bySa,
    changes: ['extendedBackground', 'softenedPlate', 'softenedSigns', 'resized'],
  },
  {
    id: 'nissan-x-trail',
    subject: 'Nissan X-Trail',
    originalTitle: '2017-2020 Nissan X-Trail 20X',
    author: 'TTTNIS',
    sourceUrl: commons('2017-2020_Nissan_X-Trail_20X.jpg'),
    ...licences.zero,
    changes: ['cropped', 'extendedBackground', 'softenedPlate', 'resized'],
  },
  {
    id: 'toyota-sienta',
    subject: 'Toyota Sienta',
    originalTitle: '2018 Toyota Sienta 2.4V front',
    author: 'LuvsMG481',
    sourceUrl: commons('2018_Toyota_Sienta_2.4V_front.jpg'),
    ...licences.bySa,
    changes: ['cropped', 'extendedBackground', 'softenedPlate', 'softenedStickers', 'resized'],
  },
  {
    id: 'mazda-cx-60',
    subject: 'Mazda CX-60',
    originalTitle: 'Mazda CX-60 e-SKYACTIV D AWD (front three-quarter view) at Mazda Museum(1)',
    author: 'Aos.1905',
    sourceUrl: commons('Mazda_CX-60_e-SKYACTIV_D_AWD_(front_three-quarter_view)_at_Mazda_Museum(1).jpg'),
    ...licences.by,
    changes: ['cropped', 'extendedBackground', 'resized'],
  },
  {
    id: 'honda-fit',
    subject: 'Honda Fit',
    originalTitle: 'Honda FIT e：HEV HOME (6AA-GR3) front',
    author: 'Tokumeigakarinoaoshima',
    sourceUrl: commons('Honda_FIT_e%EF%BC%9AHEV_HOME_(6AA-GR3)_front.jpg'),
    ...licences.bySa,
    changes: ['cropped', 'softenedPrices', 'softenedSigns', 'resized'],
  },
  {
    id: 'suzuki-jimny',
    subject: 'Suzuki Jimny',
    originalTitle: 'Suzuki Jimny XG (3BA-JB64W) front',
    author: 'Tokumeigakarinoaoshima',
    sourceUrl: commons('Suzuki_Jimny_XG_(3BA-JB64W)_front.jpg'),
    ...licences.bySa,
    changes: ['cropped', 'softenedStickers', 'resized'],
  },
  {
    id: 'car-carrier',
    subject: 'Car carrier ship, Puget Sound, United States',
    originalTitle: 'Car carrier vessel LIBERTY PEACE, sailing in the Puget Sound (20240219)',
    author: 'FPTI',
    sourceUrl: commons('Car_carrier_vessel_LIBERTY_PEACE,_sailing_in_the_Puget_Sound_(20240219).jpg'),
    ...licences.zero,
    changes: ['cropped', 'softenedShipName', 'resized'],
  },
];

/** A vehicle image whose licence ID is not credited above fails the fixture validation test. */
export const licensedImageIds: ReadonlySet<string> = new Set(imageCredits.map((credit) => credit.id));
