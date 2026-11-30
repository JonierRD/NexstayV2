import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ApiError, firstRunRequest, loginRequest } from '@/lib/api';
import { App } from '@/App';
import { jsonResponse, stubFetch } from '../helpers/mocks';
import { makeSettings, makeUser } from '../helpers/fixtures';

// Responsable: Jonier - I1: inicio de sesión, permisos y cierre de sesión.

vi.mock('@/lib/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/api')>();
  return {
    ...actual,
    loginRequest: vi.fn(),
    firstRunRequest: vi.fn(),
    meRequest: vi.fn(),
    registerRequest: vi.fn(),
    forgotPasswordRequest: vi.fn(),
    resetPasswordRequest: vi.fn()
  };
});

function pathnameOf(input: RequestInfo | URL): string {
  const raw = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
  return new URL(raw, 'http://localhost').pathname;
}

async function submitLogin(role: 'ADMIN' | 'RECEPTION' | 'CLEANING') {
  await screen.findByRole('heading', { name: /bienvenido a sapay hotel/i });
  const user = userEvent.setup();
  await user.click(screen.getByRole('button', { name: /iniciar sesión/i }));
  await user.type(screen.getByPlaceholderText('Ingresa tu usuario'), '1000000001');
  await user.type(screen.getByPlaceholderText('Ingresa tu contraseña'), 'secreto');
  await user.selectOptions(screen.getByRole('combobox'), role);
  await user.click(screen.getByRole('button', { name: /iniciar sesión/i }));
  return user;
}

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  vi.mocked(firstRunRequest).mockReset();
  vi.mocked(loginRequest).mockReset();
  vi.mocked(firstRunRequest).mockResolvedValue({ pending: false });

  stubFetch((input) => {
    if (pathnameOf(input) === '/settings') return jsonResponse(makeSettings());
    return jsonResponse([]);
  });

  render(<App />);
});

describe('I1 - autenticación', () => {
  it('permite al ADMIN iniciar sesión y ver sus módulos', async () => {
    vi.mocked(loginRequest).mockResolvedValue({
      token: 'token-admin',
      expiresIn: 3600,
      user: makeUser({ id: 'user-admin', role: 'ADMIN' })
    });

    await submitLogin('ADMIN');
    const sidebar = await screen.findByRole('complementary');

    expect(within(sidebar).getByRole('button', { name: 'Dashboard' })).toBeInTheDocument();
    expect(within(sidebar).getByRole('button', { name: 'Auditoría' })).toBeInTheDocument();
    expect(within(sidebar).getByRole('button', { name: 'Configuración' })).toBeInTheDocument();
    expect(within(sidebar).getByRole('button', { name: 'Cerrar sesión' })).toBeInTheDocument();
    expect(localStorage.getItem('sapay-token')).toBe('token-admin');
  });

  it('limita CLEANING a sus módulos y lo lleva a Habitaciones', async () => {
    vi.mocked(loginRequest).mockResolvedValue({
      token: 'token-cleaning',
      expiresIn: 3600,
      user: makeUser({ id: 'user-cleaning', role: 'CLEANING' })
    });

    await submitLogin('CLEANING');
    const sidebar = await screen.findByRole('complementary');

    expect(within(sidebar).getByRole('button', { name: 'Habitaciones' })).toBeInTheDocument();
    expect(within(sidebar).getByRole('button', { name: 'Lavandería' })).toBeInTheDocument();
    expect(within(sidebar).getByRole('button', { name: 'Perfil' })).toBeInTheDocument();
    for (const name of ['Dashboard', 'Clientes', 'Auditoría', 'Configuración']) {
      expect(within(sidebar).queryByRole('button', { name })).not.toBeInTheDocument();
    }
    expect(await screen.findByText('Habitaciones', { selector: 'header span' })).toBeInTheDocument();
  });

  it('muestra el error si las credenciales son inválidas', async () => {
    vi.mocked(loginRequest).mockRejectedValue(new ApiError(401, 'Credenciales inválidas.'));

    await submitLogin('ADMIN');

    expect(await screen.findByText('Credenciales inválidas.')).toBeInTheDocument();
    expect(localStorage.getItem('sapay-token')).toBeNull();
    expect(screen.queryByRole('complementary')).not.toBeInTheDocument();
  });

  it('cierra la sesión, limpia el token y vuelve a la página de bienvenida', async () => {
    vi.mocked(loginRequest).mockResolvedValue({
      token: 'token-admin',
      expiresIn: 3600,
      user: makeUser({ id: 'user-admin', role: 'ADMIN' })
    });

    const user = await submitLogin('ADMIN');
    const sidebar = await screen.findByRole('complementary');
    await user.click(within(sidebar).getByRole('button', { name: 'Cerrar sesión' }));

    expect(await screen.findByRole('heading', { name: 'Bienvenido a SAPAY' })).toBeInTheDocument();
    expect(localStorage.getItem('sapay-token')).toBeNull();
    expect(screen.queryByRole('complementary')).not.toBeInTheDocument();
  });
});
