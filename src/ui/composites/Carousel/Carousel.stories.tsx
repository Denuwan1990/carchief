import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, waitFor, within } from 'storybook/test';

import { usePrefersReducedMotion } from '@/ui/internal/usePrefersReducedMotion';
import { Surface } from '@/ui/primitives/Surface';
import { CarouselControls, type CarouselControlsLabels } from './CarouselControls';
import { useCarousel } from './useCarousel';

const englishLabels: CarouselControlsLabels = {
  play: 'Play slideshow',
  pause: 'Pause slideshow',
  previous: 'Previous slide',
  next: 'Next slide',
  slide: (n, total) => `Slide ${n} of ${total}`,
};

const arabicLabels: CarouselControlsLabels = {
  play: 'تشغيل العرض',
  pause: 'إيقاف العرض مؤقتا',
  previous: 'الشريحة السابقة',
  next: 'الشريحة التالية',
  slide: (n, total) => `الشريحة ${n} من ${total}`,
};

const englishSlides = [
  'Import a 2024 Suzuki Swift Hybrid to Hambantota',
  'Inspected vehicles from Japan, the UK and Thailand',
  'Track every step from auction to your port',
];

const arabicSlides = [
  'استورد سوزوكي سويفت هايبرد 2024',
  'مركبات مفحوصة من اليابان',
  'تتبع كل خطوة حتى الميناء',
];

interface DemoProps {
  readonly labels: CarouselControlsLabels;
  readonly slides: readonly string[];
  readonly regionLabel: string;
  readonly tone?: 'light' | 'dark';
  readonly showPlayText?: boolean;
  readonly withPickers?: boolean;
  readonly intervalMs?: number;
}

/** Reference composition: the WAI carousel pattern built from useCarousel and CarouselControls. */
function CarouselDemo({
  labels,
  slides,
  regionLabel,
  tone = 'light',
  showPlayText = false,
  withPickers = true,
  intervalMs = 8000,
}: DemoProps) {
  const isReducedMotion = usePrefersReducedMotion();
  const carousel = useCarousel({ count: slides.length, intervalMs, isReducedMotion });
  return (
    <section aria-roledescription="carousel" aria-label={regionLabel} {...carousel.rootProps}>
      <div aria-live={carousel.isPlaying ? 'off' : 'polite'}>
        {slides.map((slide, index) => (
          <div
            key={slide}
            role="group"
            aria-roledescription="slide"
            aria-label={labels.slide(index + 1, slides.length)}
            hidden={index !== carousel.index}
            style={{ paddingBlock: 24 }}
          >
            <p style={{ fontSize: '1.5rem' }}>{slide}</p>
          </div>
        ))}
      </div>
      <CarouselControls
        index={carousel.index}
        count={slides.length}
        isPlaying={carousel.isPlaying}
        onTogglePlay={carousel.togglePlay}
        onPrevious={carousel.previous}
        onNext={carousel.next}
        {...(withPickers ? { onGoTo: carousel.goTo } : {})}
        labels={labels}
        tone={tone}
        showPlayText={showPlayText}
      />
    </section>
  );
}

const meta = {
  title: 'Composites/Carousel',
  component: CarouselControls,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component: [
          '`useCarousel` holds the state of an auto-rotating carousel and `CarouselControls` renders pause or play, previous, next and optional slide pickers. The application owns the slides; the stories show the reference composition (a `section` with `aria-roledescription="carousel"`, slides as labelled groups, and a live region that is polite only while paused).',
          '',
          '**Motion (WCAG 2.2.2).** Rotation can be paused, stops for good when the visitor uses previous, next or a picker, pauses while the pointer is over the carousel or focus is inside it, and never starts under reduced motion (`usePrefersReducedMotion`, including the Storybook Motion toolbar).',
          '',
          '**Keyboard**',
          '',
          '| Key | Action |',
          '| --- | --- |',
          '| Tab | Reaches play or pause, previous, the slide pickers and next, in that order |',
          '| Enter or Space | Activates the focused control |',
          '',
          '**Accessibility.** The play button is named by the action it performs ("Pause slideshow" while playing). Pickers are buttons named "Slide n of total" and the current one has `aria-current="true"`. Previous and next chevrons mirror in right-to-left languages.',
          '',
          '**Responsive.** Pickers are 44 px tall on phones and 40 px from 48em. Pickers stay at every width; without pickers, decorative dots show the position from 48em. `showPlayText` shows the play or pause text from 48em.',
        ].join('\n'),
      },
    },
  },
} satisfies Meta<typeof CarouselControls>;

export default meta;
type Story = StoryObj<typeof meta>;

const placeholderArgs = {
  index: 0,
  count: 3,
  isPlaying: true,
  onTogglePlay: () => undefined,
  onPrevious: () => undefined,
  onNext: () => undefined,
  labels: englishLabels,
};

export const Default: Story = {
  args: placeholderArgs,
  render: () => <CarouselDemo labels={englishLabels} slides={englishSlides} regionLabel="Featured offers" />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole('button', { name: 'Slide 1 of 3' })).toHaveAttribute(
      'aria-current',
      'true',
    );
    await userEvent.click(canvas.getByRole('button', { name: 'Next slide' }));
    // Manual navigation stops rotation for good.
    await expect(canvas.getByRole('button', { name: 'Play slideshow' })).toBeInTheDocument();
    await expect(canvas.getByRole('group', { name: 'Slide 2 of 3' })).toBeVisible();
    await userEvent.click(canvas.getByRole('button', { name: 'Slide 3 of 3' }));
    await expect(canvas.getByRole('group', { name: 'Slide 3 of 3' })).toBeVisible();
    await userEvent.click(canvas.getByRole('button', { name: 'Next slide' }));
    await expect(canvas.getByRole('group', { name: 'Slide 1 of 3' })).toBeVisible();
  },
};

export const AutoRotation: Story = {
  args: placeholderArgs,
  render: () => (
    <CarouselDemo
      labels={englishLabels}
      slides={englishSlides}
      regionLabel="Featured offers"
      intervalMs={400}
    />
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const reduced = document.documentElement.dataset.ccMotion === 'reduce';
    if (reduced) {
      await expect(canvas.getByRole('button', { name: 'Play slideshow' })).toBeInTheDocument();
      return;
    }
    await waitFor(() => expect(canvas.getByRole('group', { name: 'Slide 2 of 3' })).toBeVisible(), {
      timeout: 3000,
    });
    await userEvent.click(canvas.getByRole('button', { name: 'Pause slideshow' }));
    await expect(canvas.getByRole('button', { name: 'Play slideshow' })).toBeInTheDocument();
  },
};

export const WithPlayText: Story = {
  args: placeholderArgs,
  render: () => (
    <CarouselDemo labels={englishLabels} slides={englishSlides} regionLabel="Featured offers" showPlayText />
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Pause slideshow' }));
    await expect(canvas.getByRole('button', { name: 'Play slideshow' })).toBeInTheDocument();
  },
};

export const WithoutPickers: Story = {
  args: placeholderArgs,
  render: () => (
    <CarouselDemo
      labels={englishLabels}
      slides={englishSlides}
      regionLabel="Featured offers"
      withPickers={false}
    />
  ),
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).queryByRole('button', { name: /^Slide/ })).not.toBeInTheDocument();
  },
};

export const OnDarkSurface: Story = {
  args: placeholderArgs,
  render: () => (
    <Surface tone="dark">
      <div style={{ padding: 16 }}>
        <CarouselDemo
          labels={englishLabels}
          slides={englishSlides}
          regionLabel="Featured offers"
          tone="dark"
          showPlayText
        />
      </div>
    </Surface>
  ),
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole('button', { name: 'Previous slide' }));
    await expect(within(canvasElement).getByRole('group', { name: 'Slide 3 of 3' })).toBeVisible();
  },
};

export const RightToLeft: Story = {
  args: { ...placeholderArgs, labels: arabicLabels },
  globals: { locale: 'ar' },
  render: () => <CarouselDemo labels={arabicLabels} slides={arabicSlides} regionLabel="عروض مميزة" />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(document.documentElement).toHaveAttribute('dir', 'rtl');
    await userEvent.click(canvas.getByRole('button', { name: 'الشريحة التالية' }));
    await expect(canvas.getByRole('group', { name: 'الشريحة 2 من 3' })).toBeVisible();
  },
};

export const Reflow320: Story = {
  args: placeholderArgs,
  parameters: { viewport: { defaultViewport: 'reflow320' } },
  render: () => <CarouselDemo labels={englishLabels} slides={englishSlides} regionLabel="Featured offers" />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Next slide' }));
    await expect(canvas.getByRole('group', { name: 'Slide 2 of 3' })).toBeVisible();
    await expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(window.innerWidth);
  },
};
