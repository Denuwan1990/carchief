import { defineMessages, type NoMessageValues } from 'react-intl';

type None = NoMessageValues;

/** Messages for the compare tray and the comparison dialog. */
export const compareTrayMessages = defineMessages<{
  label: None;
  title: None;
  count: { count: number; limit: number };
  limit: { limit: number };
  remove: { title: string; stockId: string };
  clear: None;
  cleared: None;
  undo: None;
  undoName: None;
  restored: { count: number };
  compareNow: None;
  showList: None;
  dialogTitle: None;
  dialogDescription: None;
  close: None;
  tableRegion: None;
  caption: { count: number };
  removeShort: None;
  rowStockId: None;
  rowPrice: None;
  rowEstimate: None;
  rowYear: None;
  rowBody: None;
  rowStatus: None;
  rowNextStep: None;
  emptyTitle: None;
  emptyDescription: None;
}>({
  label: { id: 'compareTray.label', defaultMessage: 'Vehicle comparison' },
  title: { id: 'compareTray.title', defaultMessage: 'Compare' },
  count: { id: 'compareTray.count', defaultMessage: '{count, number} of {limit, number} selected' },
  limit: {
    id: 'compareTray.limit',
    defaultMessage: '{limit, number} of {limit, number} selected. Remove a vehicle to add another.',
  },
  remove: { id: 'compareTray.remove', defaultMessage: 'Remove {title}, {stockId}, from the comparison' },
  clear: { id: 'compareTray.clear', defaultMessage: 'Clear all' },
  cleared: { id: 'compareTray.cleared', defaultMessage: 'Comparison cleared' },
  undo: { id: 'compareTray.undo', defaultMessage: 'Undo' },
  undoName: { id: 'compareTray.undoName', defaultMessage: 'Undo, restore the comparison' },
  restored: {
    id: 'compareTray.restored',
    defaultMessage:
      '{count, plural, one {# vehicle is back in the comparison} other {# vehicles are back in the comparison}}',
  },
  compareNow: { id: 'compareTray.compareNow', defaultMessage: 'Compare now' },
  showList: { id: 'compareTray.showList', defaultMessage: 'Show compared vehicles' },
  dialogTitle: { id: 'compareTray.dialogTitle', defaultMessage: 'Compare vehicles' },
  dialogDescription: {
    id: 'compareTray.dialogDescription',
    defaultMessage: 'Up to three vehicles side by side. Demonstration stock.',
  },
  close: { id: 'compareTray.close', defaultMessage: 'Close' },
  tableRegion: { id: 'compareTray.tableRegion', defaultMessage: 'Comparison table' },
  caption: {
    id: 'compareTray.caption',
    defaultMessage: '{count, plural, one {Comparison of # vehicle} other {Comparison of # vehicles}}',
  },
  removeShort: { id: 'compareTray.removeShort', defaultMessage: 'Remove' },
  rowStockId: { id: 'compareTray.rowStockId', defaultMessage: 'Stock ID' },
  rowPrice: { id: 'compareTray.rowPrice', defaultMessage: 'Price' },
  rowEstimate: { id: 'compareTray.rowEstimate', defaultMessage: 'Shipping estimate' },
  rowYear: { id: 'compareTray.rowYear', defaultMessage: 'Year' },
  rowBody: { id: 'compareTray.rowBody', defaultMessage: 'Body type' },
  rowStatus: { id: 'compareTray.rowStatus', defaultMessage: 'Availability' },
  rowNextStep: { id: 'compareTray.rowNextStep', defaultMessage: 'Next step' },
  emptyTitle: { id: 'compareTray.emptyTitle', defaultMessage: 'Nothing to compare yet' },
  emptyDescription: {
    id: 'compareTray.emptyDescription',
    defaultMessage: 'Use Compare on any vehicle card to add up to three vehicles.',
  },
});
