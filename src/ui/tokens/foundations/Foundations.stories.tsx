import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, within } from 'storybook/test';

import { breakpoints, mediaQueries } from '../tokens';
import {
  ColourSwatch,
  docStyles,
  RadiusBox,
  ShadowBox,
  SpaceBar,
  TokenTable,
  tokensWhere,
  TypeSample,
  typographyRoles,
} from './TokenDocs';

const meta = {
  title: 'Foundations/Design tokens',
  parameters: { layout: 'padded' },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

const semanticColours = tokensWhere('--cc-color-');

export const Colour: Story = {
  render: () => (
    <div className={docStyles.stack}>
      <TokenTable
        caption="Semantic colour roles"
        items={semanticColours}
        preview={(token) => <ColourSwatch token={token} />}
      />
      <TokenTable
        caption="Primitive palette (reference only; components use semantic roles)"
        items={tokensWhere('--cc-ref-color-')}
        preview={(token) => <ColourSwatch token={token} />}
      />
    </div>
  ),
};

export const Typography: Story = {
  render: () => (
    <div className={docStyles.stack}>
      {typographyRoles.map((role) => (
        <TypeSample key={role} variant={role}>
          {`${role}: Toyota Land Cruiser 2019, stock STK165047`}
        </TypeSample>
      ))}
      <TokenTable caption="Typography custom properties" items={tokensWhere('--cc-type-')} />
      <TokenTable caption="Font families" items={tokensWhere('--cc-font-family-')} />
    </div>
  ),
};

export const RightToLeftTypography: Story = {
  name: 'Right-to-left typography',
  render: () => (
    <div className={docStyles.stack} lang="ar" dir="rtl">
      <TypeSample variant="hero">سيارات مختارة بعناية من اليابان</TypeSample>
      <TypeSample variant="section">أحدث الوصولات</TypeSample>
      <TypeSample variant="body">
        السعر يشمل الشحن إلى الميناء المختار. رقم المخزون <bdi dir="ltr">STK165047</bdi>.
      </TypeSample>
    </div>
  ),
  play: async ({ canvasElement }) => {
    // Arabic letters join; letter spacing would break them, so every role resets tracking to zero.
    const hero = canvasElement.querySelector('[data-variant="hero"]');
    await expect(hero).not.toBeNull();
    if (hero) await expect(getComputedStyle(hero).letterSpacing).toMatch(/^(normal|0px)$/);
  },
};

export const Spacing: Story = {
  render: () => (
    <TokenTable
      caption="Spacing scale"
      items={tokensWhere('--cc-ref-space-')}
      preview={(token) => <SpaceBar token={token} />}
    />
  ),
};

export const Radii: Story = {
  render: () => (
    <TokenTable
      caption="Corner radius roles"
      items={tokensWhere('--cc-radius-')}
      preview={(token) => <RadiusBox token={token} />}
    />
  ),
};

export const Elevation: Story = {
  render: () => (
    <TokenTable
      caption="Elevation"
      items={tokensWhere('--cc-elevation-')}
      preview={(token) => <ShadowBox token={token} />}
    />
  ),
};

export const Focus: Story = {
  render: () => (
    <div className={docStyles.stack}>
      <div className={docStyles.focusDemo}>
        <button type="button">Focus on light surface</button>
      </div>
      <div className={`${docStyles.focusDemo} ${docStyles.inverse}`}>
        <button type="button">Focus on dark surface</button>
      </div>
      <TokenTable
        caption="Focus tokens"
        items={[...tokensWhere('--cc-focus-'), ...tokensWhere('--cc-color-focus-')]}
      />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.tab();
    const button = canvas.getByRole('button', { name: 'Focus on light surface' });
    await expect(button).toHaveFocus();
    const style = getComputedStyle(button);
    await expect(style.outlineStyle).toBe('solid');
    await expect(style.outlineWidth).toBe('3px');
    await expect(style.outlineOffset).toBe('2px');
  },
};

export const Motion: Story = {
  render: () => (
    <div className={docStyles.stack}>
      <p>
        The dot uses the drawer duration and the standard easing. With the Motion toolbar set to Reduced
        motion, or with the system setting, it does not move.
      </p>
      <div className={docStyles.motionTrack}>
        <span className={docStyles.motionDot} />
      </div>
      <TokenTable caption="Durations by purpose" items={tokensWhere('--cc-duration-')} />
      <TokenTable caption="Easing" items={tokensWhere('--cc-easing-')} />
    </div>
  ),
};

export const LayoutAndBreakpoints: Story = {
  name: 'Layout and breakpoints',
  render: () => (
    <div className={docStyles.stack}>
      <table className={docStyles.table}>
        <caption className={docStyles.caption}>
          Breakpoints (build time; use in media queries as written)
        </caption>
        <thead>
          <tr>
            <th scope="col">Name</th>
            <th scope="col">Value</th>
            <th scope="col">Media query</th>
          </tr>
        </thead>
        <tbody>
          {Object.entries(breakpoints).map(([name, value]) => (
            <tr key={name}>
              <td>{name}</td>
              <td>
                <code>{value}</code>
              </td>
              <td>
                <code>{mediaQueries[name as keyof typeof mediaQueries]}</code>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <TokenTable caption="Layout" items={tokensWhere('--cc-layout-')} />
      <TokenTable caption="Layers (z-index)" items={tokensWhere('--cc-z-index-')} />
    </div>
  ),
};

export const ComponentTokens: Story = {
  name: 'Component tokens',
  render: () => (
    <TokenTable
      caption="Component sizes"
      items={[
        ...tokensWhere('--cc-button-'),
        ...tokensWhere('--cc-input-'),
        ...tokensWhere('--cc-icon-'),
        ...tokensWhere('--cc-target-'),
        ...tokensWhere('--cc-header-'),
        ...tokensWhere('--cc-hero-'),
        ...tokensWhere('--cc-search-panel-'),
        ...tokensWhere('--cc-vehicle-card-'),
      ]}
    />
  ),
};
