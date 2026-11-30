import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { firstRunRequest, type FirstRunInfo } from '@/lib/api';
import { App } from '@/App';

vi.mock('@/lib/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/api')>();
  return {
    ...actual,
    firstRunRequest: vi.fn()
  };
});

function createDeferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((resolvePromise) => {
    resolve = resolvePromise;
  });
  return { promise, resolve };
}

describe('session restore screen', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.mocked(firstRunRequest).mockReset();
  });

  it('keeps the landing page hidden until session restoration finishes', async () => {
    const firstRun = createDeferred<FirstRunInfo>();
    vi.mocked(firstRunRequest).mockReturnValue(firstRun.promise);

    render(<App />);

    expect(screen.getByRole('status')).toHaveTextContent('Verificando tu sesión...');
    expect(screen.queryByRole('heading', { name: /bienvenido a sapay/i })).not.toBeInTheDocument();

    firstRun.resolve({ pending: false });

    expect(
      await screen.findByRole('heading', { name: /bienvenido a sapay hotel/i })
    ).toBeInTheDocument();
  });
});
