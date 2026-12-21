// Lint fixture: forms an import cycle with second.ts. Never imported by the application.
import { second } from './second';

export const first = (): string => `first then ${second()}`;
