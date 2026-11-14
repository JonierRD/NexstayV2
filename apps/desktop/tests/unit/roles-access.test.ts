import { describe, expect, it } from 'vitest';
import { moduleRoutes } from '@/routes/moduleRoutes';
import { findRoute, getAllowedRoutes, isRouteAllowed } from '@/routes/routeAccess';
import { hasRole, Role } from '@/routes/roles';
import type { AppRoute } from '@/routes/types';

// Responsable: Jonier - U7: jerarquía de roles y acceso a rutas.

const makeRoute = (overrides: Partial<AppRoute> = {}): AppRoute => ({
  key: 'dashboard',
  path: '/dashboard',
  meta: { title: 'Dashboard' },
  component: () => null,
  ...overrides
});

describe('U7 - acceso a rutas por rol', () => {
  it('respeta la jerarquía ADMIN > RECEPTION > CLEANING', () => {
    const roles = [Role.ADMIN, Role.RECEPTION, Role.CLEANING];
    const expected = [
      [true, true, true],
      [false, true, true],
      [false, false, true]
    ];

    roles.forEach((userRole, row) => {
      roles.forEach((requiredRole, column) => {
        expect(hasRole(userRole, requiredRole)).toBe(expected[row][column]);
      });
    });
  });

  it('permite las rutas públicas para cualquier rol', () => {
    const publicRoute = makeRoute({ meta: { title: 'Login', isPublic: true } });

    expect(isRouteAllowed(Role.ADMIN, publicRoute)).toBe(true);
    expect(isRouteAllowed(Role.RECEPTION, publicRoute)).toBe(true);
    expect(isRouteAllowed(Role.CLEANING, publicRoute)).toBe(true);
  });

  it('permite rutas autenticadas que no declaran roles', () => {
    const routeWithoutRoles = makeRoute();

    expect(isRouteAllowed(Role.ADMIN, routeWithoutRoles)).toBe(true);
    expect(isRouteAllowed(Role.RECEPTION, routeWithoutRoles)).toBe(true);
    expect(isRouteAllowed(Role.CLEANING, routeWithoutRoles)).toBe(true);
  });

  it('aplica los roles permitidos y la herencia de recepción', () => {
    const adminRoute = makeRoute({ meta: { title: 'Auditoría', roles: [Role.ADMIN] } });
    const receptionRoute = makeRoute({ meta: { title: 'Recepción', roles: [Role.RECEPTION] } });

    expect(isRouteAllowed(Role.ADMIN, adminRoute)).toBe(true);
    expect(isRouteAllowed(Role.RECEPTION, adminRoute)).toBe(false);
    expect(isRouteAllowed(Role.CLEANING, adminRoute)).toBe(false);
    expect(isRouteAllowed(Role.ADMIN, receptionRoute)).toBe(true);
    expect(isRouteAllowed(Role.RECEPTION, receptionRoute)).toBe(true);
    expect(isRouteAllowed(Role.CLEANING, receptionRoute)).toBe(false);
  });

  it('busca una ruta por su clave y devuelve undefined si no existe', () => {
    expect(findRoute('dashboard')?.path).toBe('/dashboard');
    expect(findRoute('no-existe')).toBeUndefined();
  });

  it('filtra el catálogo según los permisos de cada rol', () => {
    const keysFor = (role: Role) => getAllowedRoutes(role).map((route) => route.key);
    const cleaning = keysFor(Role.CLEANING);
    const reception = keysFor(Role.RECEPTION);
    const admin = keysFor(Role.ADMIN);

    expect(cleaning).toContain('habitaciones');
    expect(cleaning).toContain('lavanderia');
    expect(cleaning).toContain('perfil');
    expect(cleaning).not.toContain('dashboard');
    expect(cleaning).not.toContain('auditoria');
    expect(cleaning).not.toContain('config');
    expect(reception).toContain('dashboard');
    expect(reception).not.toContain('auditoria');
    expect(reception).not.toContain('config');
    expect(admin).toHaveLength(moduleRoutes.length);
    expect(admin).toContain('auditoria');
    expect(admin).toContain('config');
  });

  it('mantiene claves únicas en el catálogo de rutas', () => {
    const keys = getAllowedRoutes(Role.ADMIN).map((route) => route.key);

    expect(new Set(keys).size).toBe(keys.length);
  });
});
