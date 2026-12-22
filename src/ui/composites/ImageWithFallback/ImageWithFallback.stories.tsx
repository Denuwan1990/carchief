import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, waitFor, within } from 'storybook/test';

import { Surface } from '@/ui/primitives/Surface';
import { ImageWithFallback } from './ImageWithFallback';

/** Documentation illustration drawn for these stories (not a photograph, no licence needed). */
const documentationIllustration =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600"><rect width="800" height="600" fill="#E4E7EC"/><rect y="440" width="800" height="160" fill="#98A2B3"/><path d="M150 410 L220 300 Q240 270 290 265 L530 265 Q570 268 600 300 L660 360 L700 372 Q730 382 730 412 L730 445 L120 445 L120 425 Q120 410 150 410 Z" fill="#101828"/><path d="M255 300 L300 285 L405 285 L405 345 L235 345 Z M425 285 L525 285 Q550 290 570 315 L595 345 L425 345 Z" fill="#D0D5DD"/><circle cx="255" cy="445" r="52" fill="#0C111D"/><circle cx="255" cy="445" r="22" fill="#98A2B3"/><circle cx="595" cy="445" r="52" fill="#0C111D"/><circle cx="595" cy="445" r="22" fill="#98A2B3"/></svg>',
  );

const meta = {
  title: 'Composites/ImageWithFallback',
  component: ImageWithFallback,
  tags: ['autodocs'],
  args: {
    src: documentationIllustration,
    alt: '2024 Suzuki Swift Hybrid, side view (documentation illustration)',
    width: 800,
    height: 600,
    fallbackLabel: 'Photo not available',
  },
  argTypes: {
    fit: { control: 'inline-radio', options: ['cover', 'contain'] },
    loading: { control: 'inline-radio', options: ['lazy', 'eager'] },
    fetchPriority: { control: 'inline-radio', options: ['high', 'low', 'auto'] },
  },
  decorators: [
    (Story) => (
      <div style={{ maxInlineSize: 360 }}>
        <Story />
      </div>
    ),
  ],
  parameters: {
    docs: {
      description: {
        component: [
          'A responsive image in a frame that reserves its aspect ratio before the image loads, with a neutral, labelled fallback when the photo is missing or fails.',
          '',
          '**Use** for vehicle photos in cards, galleries and the vehicle page. Pass `srcSet` and `sizes` for responsive sources, and `sources` to offer a smaller format such as AVIF before `src`. Use `loading="eager"` and `fetchPriority="high"` only for the largest image above the fold. **Do not** use it for icons or decorative backgrounds.',
          '',
          '**Keyboard.** Not interactive.',
          '',
          '**Accessibility.** `alt` is required: describe the vehicle and view, or pass an empty string when the image is decorative (for example when the card title already names the vehicle and the image adds nothing). The fallback shows a decorative icon with visible `fallbackLabel` text; for decorative images it is hidden from assistive technology as well.',
          '',
          '**Responsive.** The frame fills its container width and keeps `ratio` (default 4 / 3), so there is no layout shift. `fit` chooses between cropping (`cover`) and letterboxing (`contain`).',
        ].join('\n'),
      },
    },
  },
} satisfies Meta<typeof ImageWithFallback>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Loaded: Story = {
  play: async ({ canvasElement }) => {
    const image = within(canvasElement).getByRole('img', { name: /Suzuki Swift Hybrid/ });
    await expect(image).toHaveAttribute('loading', 'lazy');
  },
};

export const ModernFormatFirst: Story = {
  args: { sources: [{ type: 'image/svg+xml', srcSet: `${documentationIllustration} 800w` }], sizes: '360px' },
  play: async ({ canvasElement }) => {
    const image = within(canvasElement).getByRole('img');
    await expect(image.closest('picture')?.querySelector('source')).toHaveAttribute('type', 'image/svg+xml');
  },
};

export const MissingSource: Story = {
  args: { src: undefined },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByText('Photo not available')).toBeVisible();
  },
};

export const BrokenImage: Story = {
  args: { src: '/stock-photos/STK165047-missing.jpg' },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await waitFor(() => expect(canvas.getByText('Photo not available')).toBeVisible(), { timeout: 5000 });
    await expect(canvas.queryByRole('img')).not.toBeInTheDocument();
  },
};

export const ContainWide: Story = {
  args: { fit: 'contain', ratio: '16 / 9', loading: 'eager', fetchPriority: 'high' },
  play: async ({ canvasElement }) => {
    const image = within(canvasElement).getByRole('img');
    await expect(image).toHaveAttribute('fetchpriority', 'high');
    await expect(image.parentElement).toHaveAttribute('data-fit', 'contain');
  },
};

export const OnDarkSurface: Story = {
  args: { src: undefined },
  render: (args) => (
    <Surface tone="dark">
      <div style={{ padding: 16 }}>
        <ImageWithFallback {...args} />
      </div>
    </Surface>
  ),
};

export const RightToLeft: Story = {
  globals: { locale: 'ar' },
  args: { src: undefined, alt: 'سوزوكي سويفت هايبرد 2024', fallbackLabel: 'الصورة غير متوفرة' },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByText('الصورة غير متوفرة')).toBeVisible();
  },
};

export const Reflow320: Story = {
  parameters: { viewport: { defaultViewport: 'reflow320' } },
};
