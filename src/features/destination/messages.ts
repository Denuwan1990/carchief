import { defineMessages, type NoMessageValues } from 'react-intl';

type None = NoMessageValues;

export const destinationMessages = defineMessages<{
  portName: { port: string };
  shipTo: None;
  trigger: { port: string };
  panelTitle: None;
  country: None;
  anyCountry: None;
  port: None;
  anyPort: None;
  hint: None;
  clear: None;
  done: None;
  current: { place: string };
  place: { port: string; country: string };
  portCleared: { country: string };
  portChosen: { place: string };
  destinationCleared: None;
  estimate: { port: string };
  noEstimate: None;
}>({
  portName: {
    id: 'destination.portName',
    defaultMessage:
      '{port, select, LKCMB {Colombo} LKHBA {Hambantota} KEMBA {Mombasa} ZADUR {Durban} AEJEA {Jebel Ali} BDCGP {Chattogram} other {{port}}}',
  },
  shipTo: { id: 'destination.shipTo', defaultMessage: 'Ship to' },
  trigger: {
    id: 'destination.trigger',
    defaultMessage: '{port, select, none {Choose a port} other {Ship to {port}}}',
  },
  panelTitle: { id: 'destination.panelTitle', defaultMessage: 'Your destination' },
  country: { id: 'destination.country', defaultMessage: 'Destination country' },
  anyCountry: { id: 'destination.anyCountry', defaultMessage: 'Select a country' },
  port: { id: 'destination.port', defaultMessage: 'Port of arrival' },
  anyPort: { id: 'destination.anyPort', defaultMessage: 'Choose a port' },
  hint: {
    id: 'destination.hint',
    defaultMessage: 'These ports are examples. Your shipping estimate and quote use the port you choose.',
  },
  clear: { id: 'destination.clear', defaultMessage: 'Clear destination' },
  done: { id: 'destination.done', defaultMessage: 'Done' },
  current: {
    id: 'destination.current',
    defaultMessage: '{place, select, none {No destination chosen yet.} other {Shipping to {place}.}}',
  },
  place: { id: 'destination.place', defaultMessage: '{port}, {country}' },
  portCleared: {
    id: 'destination.portCleared',
    defaultMessage: 'The port was cleared because it is not in {country}. Choose a port in {country}.',
  },
  portChosen: { id: 'destination.portChosen', defaultMessage: 'Destination set to {place}' },
  destinationCleared: { id: 'destination.cleared', defaultMessage: 'Destination cleared' },
  estimate: {
    id: 'destination.estimate',
    defaultMessage: 'Shipping to {port}: ask in your quote (demonstration)',
  },
  noEstimate: { id: 'destination.noEstimate', defaultMessage: 'Choose a port for shipping details' },
});
