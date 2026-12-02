import tsParser from '@typescript-eslint/parser';

export default [
  {
    files: ['src/**/*.{ts,tsx}'],
    languageOptions: {
      parser: tsParser,
      parserOptions: {
        ecmaVersion: 2022,
        sourceType: 'module',
        ecmaFeatures: { jsx: true },
      },
    },
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector: "Literal[value=/#[0-9a-fA-F]{3,8}\\b/]",
          message: "Raw hex color — use a design-system color token via var().",
        },
        {
          selector: "Literal[value=/\\b\\d+px\\b/]",
          message: "Raw px value — use a design-system spacing token via var().",
        },
        {
          selector: "Literal[value=/font-family\\s*:\\s*(?!['\\\"]?(?:Archivo|Baloo 2))/i]",
          message: "Font not provided by the design system. Available: Archivo, Baloo 2.",
        },
      ],
    },
  },
];
