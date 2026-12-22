import { render, screen } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router';
import { describe, expect, it } from 'vitest';
import { AppRoutes } from './AppRoutes';

function CurrentPath() {
  return <div data-testid="path">{useLocation().pathname}</div>;
}

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <AppRoutes />
      <CurrentPath />
    </MemoryRouter>,
  );
}

describe('AppRoutes', () => {
  it('shows the English home page at /en-au', () => {
    renderAt('/en-au');
    expect(
      screen.getByRole('heading', {
        level: 1,
        name: "Jewellery from Guangdong's finest workshops",
      }),
    ).toBeTruthy();
    expect(document.documentElement.lang).toBe('en-AU');
  });

  it('shows the Chinese home page at /zh-cn', () => {
    renderAt('/zh-cn');
    expect(screen.getByRole('heading', { level: 1, name: '源自广东顶尖工坊的珠宝' })).toBeTruthy();
    expect(document.documentElement.lang).toBe('zh-CN');
  });

  it('redirects / to a language', () => {
    renderAt('/');
    expect(screen.getByTestId('path').textContent).toMatch(/^\/(en-au|zh-cn)$/);
  });

  it('keeps the page path when the language is missing', () => {
    renderAt('/rings');
    expect(screen.getByTestId('path').textContent).toMatch(/^\/(en-au|zh-cn)\/rings$/);
  });

  it('shows a not-found page for unknown paths', () => {
    renderAt('/en-au/no-such-page');
    expect(screen.getByRole('heading', { name: 'Page not found' })).toBeTruthy();
  });
});
