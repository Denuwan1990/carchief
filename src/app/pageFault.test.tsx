import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { Link, Route, Routes } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { QuoteJourney } from '@/features/enquiries';
import { renderInApp } from '@/test/renderApp';

import { AppLayout } from './AppLayout';

function Broken(): never {
  throw new Error('render failure');
}

function BreaksLater() {
  const [broken, setBroken] = useState(false);
  if (broken) return <Broken />;
  return (
    <button
      type="button"
      onClick={() => {
        setBroken(true);
      }}
    >
      Break this page
    </button>
  );
}

function renderShell(route: string) {
  return renderInApp(
    <Routes>
      <Route element={<AppLayout />}>
        <Route path="start" element={<Link to="/broken">Open the broken page</Link>} />
        <Route path="broken" element={<Broken />} />
        <Route path="later" element={<BreaksLater />} />
        <Route path="find-a-car" element={<h1>A healthy page</h1>} />
      </Route>
    </Routes>,
    { route },
  );
}

function expectContained() {
  const main = screen.getByRole('main');
  const heading = within(main).getByRole('heading', { level: 1, name: 'Something went wrong' });
  expect(screen.getByRole('banner')).toBeInTheDocument();
  expect(screen.getByRole('contentinfo')).toBeInTheDocument();
  expect(document.title).toBe('Something went wrong | CarChief');
  return { main, heading };
}

/** A fault in one page must not take away the header, the footer or the way out. */
describe('a page that fails', () => {
  beforeEach(() => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined);
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('keeps the page frame when it is opened directly, with focus on the error heading', () => {
    renderShell('/broken');
    expect(expectContained().heading).toHaveFocus();
  });

  it('keeps the page frame when a link opens it, with focus on main as for every page', async () => {
    const user = userEvent.setup();
    renderShell('/start');
    await user.click(screen.getByRole('link', { name: 'Open the broken page' }));
    expect(expectContained().main).toHaveFocus();
  });

  it('takes focus to the error heading when it fails while it is in use', async () => {
    const user = userEvent.setup();
    renderShell('/later');
    await user.click(screen.getByRole('button', { name: 'Break this page' }));
    expect(expectContained().heading).toHaveFocus();
  });

  it('recovers through a link, without a reload', async () => {
    const user = userEvent.setup();
    renderShell('/broken');
    await user.click(
      within(screen.getByRole('contentinfo')).getByRole('link', { name: /Find a car for me/i }),
    );
    expect(screen.getByRole('heading', { level: 1, name: 'A healthy page' })).toBeInTheDocument();
    expect(screen.queryByText('Something went wrong')).not.toBeInTheDocument();
    expect(screen.getByRole('main')).toHaveFocus();
  });

  it('does not lose focus when the home page works again after its own link home', async () => {
    const user = userEvent.setup();
    const fault = { active: true };
    const Home = () => {
      if (fault.active) throw new Error('render failure');
      return <h1>Home</h1>;
    };
    renderInApp(
      <Routes>
        <Route element={<AppLayout />}>
          <Route index element={<Home />} />
        </Route>
      </Routes>,
      { route: '/?make=toyota' },
    );
    expectContained();
    fault.active = false;
    await user.click(screen.getByRole('link', { name: 'Go to the home page' }));
    expect(screen.getByRole('heading', { level: 1, name: 'Home' })).toBeInTheDocument();
    expect(screen.getByRole('main')).toHaveFocus();
  });

  it('still has the typed request after the page failed and worked again', async () => {
    const user = userEvent.setup();
    const fault = { active: false };
    const Request = () => {
      const [, render] = useState(0);
      if (fault.active) throw new Error('render failure');
      return (
        <>
          <button
            type="button"
            onClick={() => {
              fault.active = true;
              render(1);
            }}
          >
            Break this page
          </button>
          <QuoteJourney stock={null} />
        </>
      );
    };
    renderInApp(
      <Routes>
        <Route element={<AppLayout />}>
          <Route path="quote" element={<Request />} />
          <Route path="find-a-car" element={<Link to="/quote">Back to the request</Link>} />
        </Route>
      </Routes>,
      { route: '/quote' },
    );
    await user.type(screen.getByRole('textbox', { name: /Full name/ }), 'Amaya');
    await user.click(screen.getByRole('button', { name: 'Break this page' }));
    expectContained();
    fault.active = false;
    await user.click(
      within(screen.getByRole('contentinfo')).getByRole('link', { name: /Find a car for me/i }),
    );
    await user.click(screen.getByRole('link', { name: 'Back to the request' }));
    expect(screen.getByRole('textbox', { name: /Full name/ })).toHaveValue('Amaya');
  });

  it('offers a reload and the home page', () => {
    renderShell('/broken');
    const main = screen.getByRole('main');
    expect(within(main).getByRole('button', { name: 'Reload page' })).toBeInTheDocument();
    expect(within(main).getByRole('link', { name: 'Go to the home page' })).toHaveAttribute('href', '/');
  });
});
