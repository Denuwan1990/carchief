import type { FuelType, PriceState, StockId, Transmission, VehicleStatus, VehicleSummary } from '@/domain';

import type { VehicleCardText } from './VehicleCard';
import type { VehiclePriceDisplay } from './VehiclePrice';

/*
 * Self-contained sample data for automotive tests and stories (English and
 * Arabic text objects, a documentation illustration). The
 * automotive layer cannot import the application's fixtures or catalogues,
 * which keeps these components documentable and extractable on their own.
 */

export const sampleVehicle: VehicleSummary = {
  stockId: 'STK165047' as StockId,
  make: 'Suzuki',
  model: 'Swift',
  variant: 'Hybrid MZ',
  year: 2024,
  bodyType: 'hatchback',
  fuel: 'hybrid',
  transmission: 'cvt',
  mileageKm: 12400,
  engineCc: 1197,
  price: { kind: 'known', amountUsd: 14900 },
  availability: 'inStock',
  isNewArrival: true,
  stockLocationCountryCode: 'JP',
};

export const withOverrides = (overrides: Partial<VehicleSummary>): VehicleSummary => ({
  ...sampleVehicle,
  ...overrides,
});

const usd = (amount: number) => `USD ${amount.toLocaleString('en-US')}`;
const title = (v: VehicleSummary) => [v.year, v.make, v.model, v.variant].filter(Boolean).join(' ');

const statusLabels: Record<VehicleStatus, string> = {
  inStock: 'In stock',
  newArrival: 'New arrival',
  priceReduced: 'Price reduced',
  reserved: 'Reserved',
  unavailable: 'Sold',
};

function priceText(price: PriceState): VehiclePriceDisplay {
  switch (price.kind) {
    case 'known':
      return { kind: 'amount', amount: usd(price.amountUsd) };
    case 'discounted':
      return {
        kind: 'discounted',
        amount: usd(price.amountUsd),
        previous: usd(price.previousUsd),
        previousLabel: 'Previous price',
        saving: `Save ${usd(price.previousUsd - price.amountUsd)}`,
      };
    case 'onRequest':
      return { kind: 'message', text: 'Price on request' };
    case 'unknown':
      return { kind: 'message', text: 'Price not available' };
  }
}

const englishFuel: Record<FuelType, string> = {
  petrol: 'Petrol',
  diesel: 'Diesel',
  hybrid: 'Hybrid',
  pluginHybrid: 'Plug-in hybrid',
  electric: 'Electric',
};

const englishTransmission: Record<Transmission, string> = {
  automatic: 'Automatic',
  manual: 'Manual',
  cvt: 'CVT',
};

export const englishCardText: VehicleCardText = {
  stockIdLabel: 'Stock ID',
  photoUnavailable: 'Photo not available',
  representativePhoto: 'Representative photo',
  photoAlt: (v) =>
    v.image?.isActualVehicle
      ? `${v.make} ${v.model}, photo of this vehicle`
      : `${v.make} ${v.model}, front three-quarter view. Representative photo.`,
  compare: 'Compare',
  notify: 'Notify me',
  priceNote: 'Demonstration price',
  specificationsLabel: 'Key specifications',
  statusLabel: (status) => statusLabels[status],
  price: priceText,
  specifications: (v) => [
    { id: 'mileage', label: 'Mileage', value: `${v.mileageKm.toLocaleString('en-US')} km` },
    { id: 'fuel', label: 'Fuel', value: englishFuel[v.fuel] },
    { id: 'transmission', label: 'Transmission', value: englishTransmission[v.transmission] },
    ...(v.engineCc
      ? [{ id: 'engine', label: 'Engine', value: `${v.engineCc.toLocaleString('en-US')} cc` }]
      : []),
  ],
  saveName: (v) => `Save ${title(v)}, ${v.stockId}`,
  compareName: (v) => `Compare ${title(v)}, ${v.stockId}`,
  notifyName: (v) => `Notify me about ${title(v)}, ${v.stockId}`,
  detailsName: (v) => `${title(v)}, ${v.stockId}, view details`,
};

const arabicStatus: Record<VehicleStatus, string> = {
  inStock: 'متوفرة',
  newArrival: 'وصلت حديثًا',
  priceReduced: 'سعر مخفّض',
  reserved: 'محجوزة',
  unavailable: 'لم تعد متوفرة',
};

/** Arabic sample text: shows that the card takes direction and wording from its caller. */
export const arabicCardText: VehicleCardText = {
  ...englishCardText,
  stockIdLabel: 'رقم المخزون',
  photoUnavailable: 'الصورة غير متوفرة',
  representativePhoto: 'صورة تمثيلية',
  photoAlt: (v) => `${v.make} ${v.model}، منظر أمامي جانبي. صورة تمثيلية.`,
  compare: 'مقارنة',
  notify: 'أبلغني',
  priceNote: 'سعر توضيحي',
  specificationsLabel: 'المواصفات الرئيسية',
  statusLabel: (status) => arabicStatus[status],
  price: (price) => {
    const display = priceText(price);
    if (display.kind === 'message') return { kind: 'message', text: 'السعر عند الطلب' };
    if (display.kind === 'discounted')
      return { ...display, previousLabel: 'السعر السابق', saving: 'وفّر USD 2,700' };
    return display;
  },
  specifications: (v) => [
    { id: 'mileage', label: 'المسافة المقطوعة', value: `${v.mileageKm.toLocaleString('en-US')} كم` },
    { id: 'fuel', label: 'الوقود', value: 'هجين' },
    { id: 'transmission', label: 'ناقل الحركة', value: 'CVT' },
  ],
  saveName: (v) => `حفظ ${title(v)}، ${v.stockId}`,
  compareName: (v) => `مقارنة ${title(v)}، ${v.stockId}`,
  notifyName: (v) => `أبلغني بشأن ${title(v)}، ${v.stockId}`,
  detailsName: (v) => `${title(v)}، ${v.stockId}، عرض التفاصيل`,
};

/**
 * Documentation illustration (original vector shapes drawn for this library,
 * not a vehicle photograph), used only to show the card with an image.
 */
export const documentationImage = {
  src:
    'data:image/svg+xml;utf8,' +
    encodeURIComponent(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E4E7EC"/><stop offset="1" stop-color="#98A2B3"/></linearGradient></defs><rect width="800" height="600" fill="url(#g)"/><rect y="430" width="800" height="170" fill="#667085"/><path d="M170 400 L230 300 Q250 270 300 265 L520 265 Q560 268 590 300 L650 360 L690 372 Q720 380 720 410 L720 440 L130 440 L130 420 Q130 405 170 400 Z" fill="#101828"/><path d="M265 300 L305 285 L410 285 L410 345 L245 345 Z M430 285 L520 285 Q545 290 565 315 L590 345 L430 345 Z" fill="#D0D5DD"/><circle cx="260" cy="440" r="52" fill="#0C111D"/><circle cx="260" cy="440" r="24" fill="#98A2B3"/><circle cx="590" cy="440" r="52" fill="#0C111D"/><circle cx="590" cy="440" r="24" fill="#98A2B3"/></svg>',
    ),
  width: 800,
  height: 600,
  licenceId: 'documentation-illustration',
} as const;
