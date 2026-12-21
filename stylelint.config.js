// @ts-check
/**
 * CSS rules: logical properties for right-to-left support, token-only values
 * for colour, radius, shadow, z-index and font family, and CSS Modules
 * conventions. The generated tokens.css is the only file allowed raw values.
 * @type {import('stylelint').Config}
 */
export default {
  extends: ['stylelint-config-standard', 'stylelint-config-css-modules'],
  plugins: ['stylelint-plugin-logical-css', 'stylelint-declaration-strict-value'],
  ignoreFiles: ['src/ui/tokens/tokens.css', 'dist/**', 'storybook-static/**', 'coverage/**'],
  rules: {
    'logical-css/require-logical-properties': true,
    'logical-css/require-logical-keywords': true,
    'logical-css/require-logical-units': true,
    'scale-unlimited/declaration-strict-value': [
      ['/color$/', 'fill', 'stroke', 'z-index', 'border-radius', 'box-shadow', 'font-family'],
      {
        ignoreValues: [
          'transparent',
          'currentcolor',
          'inherit',
          'initial',
          'unset',
          'none',
          '0',
          'Canvas',
          'CanvasText',
          'Highlight',
          'HighlightText',
          'ButtonText',
          'ButtonFace',
          'LinkText',
          'GrayText',
        ],
        disableFix: true,
      },
    ],
    'media-feature-range-notation': 'context',
    'selector-class-pattern': [
      '^(?:[a-z][a-zA-Z0-9]*|cc-[a-z0-9-]+)$',
      { message: 'Use camelCase class names in CSS Modules (global utilities use the cc- prefix).' },
    ],
    'declaration-no-important': null,
    // Vite resolves string imports, including package paths.
    'import-notation': 'string',
  },
  overrides: [
    {
      files: ['src/ui/tokens/fonts.css'],
      rules: { 'scale-unlimited/declaration-strict-value': null },
    },
  ],
};
