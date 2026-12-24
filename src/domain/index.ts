export { COMPARE_LIMIT, compareStatusOf, mergeCompare, toggleCompare } from './compare';
export type { CompareMergeResult, CompareOutcome, CompareStatus, CompareToggleResult } from './compare';
export { restoreStockIds, STORED_SELECTION_VERSION } from './selection';
export type { RestoreOptions, StockIdStore, StoredSelection } from './selection';
export { restoreDestination } from './preferences';
export type { DestinationOptions, ValueStore } from './preferences';
export { convertFromUsd } from './currency';
export type { CurrencyCode, CurrencyDefinition } from './currency';
export { changeDestinationCountry, choosePort, isPortCompatible } from './destinations';
export type { CountryChange, DestinationSelection, Port } from './destinations';
export { comparablePrice, comparePriceAscending, toDisplayPrice, validatePrice } from './price';
export type { DisplayPrice, PriceIssue, PriceState } from './price';
export { countDigits, parseWholeNumber, toWesternDigits } from './digits';
export { validateRange } from './ranges';
export type { NumericRange, RangeBounds, RangeIssue, RangeValidation } from './ranges';
export { isStockId, parseStockId, PRIMARY_DEMO_STOCK_ID, resolveStockId } from './stockId';
export type { StockId } from './stockId';
export {
  deriveVehicleStatus,
  findDuplicateStockIds,
  isRepresentativePhoto,
  latestVehicleYear,
  vehicleTitle,
} from './vehicle';
export type {
  Availability,
  BodyType,
  FuelType,
  Steering,
  Transmission,
  VehicleColour,
  VehicleImage,
  VehicleStatus,
  VehicleSummary,
} from './vehicle';
export { toggleSaved } from './wishlist';
export {
  bodyTypeOrder,
  buildSearchCatalogue,
  completeStockIds,
  findMake,
  findModel,
  findNamedVehicle,
} from './searchCatalogue';
export type {
  CatalogueMake,
  CatalogueModel,
  CatalogueOption,
  PriceBand,
  SearchCatalogue,
} from './searchCatalogue';
export { contactCountries } from './contactCountries';
export type { ContactCountryRecord } from './contactCountries';
export {
  colourOrder,
  discountBands,
  discountPercent,
  fuelOrder,
  matchesDiscount,
  mileageStepsKm,
  steeringOrder,
  transmissionOrder,
} from './filters';
export type { DiscountBand, MileageStepKm } from './filters';
export { budgetBounds, budgetIssue, convertBudget } from './budget';
export type { BudgetIssue } from './budget';
export { cleanText } from './text';
export { cleanContact, contactLimits, messageIssue, replyChannels, validateContact } from './contact';
export type { ContactDetails, ContactField, ContactIssue, ContactIssues, ReplyChannel } from './contact';
