// Lint fixture: forms an import cycle with first.ts. Never imported by the application.
import { first } from './first';

export const second = (): string => (Math.random() > 2 ? first() : 'second');
