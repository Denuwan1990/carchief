import type { StorybookConfig } from '@storybook/react-vite';

const config: StorybookConfig = {
  framework: '@storybook/react-vite',
  stories: ['../src/**/*.stories.@(ts|tsx)'],
  addons: ['@storybook/addon-docs', '@storybook/addon-a11y', '@storybook/addon-vitest'],
  core: {
    // Local-only tooling: no usage data or update checks leave the machine.
    disableTelemetry: true,
    disableWhatsNewNotifications: true,
  },
};

export default config;
