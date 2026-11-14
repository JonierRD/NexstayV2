import { AuthProvider } from '@/context/AuthContext';
import { moduleRoutes } from '@/routes/moduleRoutes';
import { Role } from '@/routes/roles';
import { canAccessModule } from '@/security/permissions';
import { usePermissions } from '@/security/usePermissions';
import { renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { makeUser } from '../helpers/fixtures';

// Responsable: Jonier - U8: permisos por módulo y hook usePermissions.

describe('U8 - permisos de módulos', () => {
  it('deniega el acceso cuando no hay rol', () => {
    expect(canAccessModule(null, 'dashboard')).toBe(false);
    expect(canAccessModule(undefined, 'habitaciones')).toBe(false);
  });

  it('deniega módulos que no existen, incluso para ADMIN', () => {
    expect(canAccessModule(Role.ADMIN, 'modulo-inexistente')).toBe(false);
  });

  it('limita CLEANING a habitaciones, lavandería y perfil', () => {
    const allowed = ['habitaciones', 'lavanderia', 'perfil'];
    const protectedRoutes = moduleRoutes.filter((route) => !route.meta.isPublic);

    for (const route of protectedRoutes) {
      expect(canAccessModule(Role.CLEANING, route.key), route.key).toBe(
        allowed.includes(route.key)
      );
    }
  });

  it('permite a RECEPTION los módulos operativos y bloquea los administrativos', () => {
    expect(canAccessModule(Role.RECEPTION, 'dashboard')).toBe(true);
    expect(canAccessModule(Role.RECEPTION, 'habitaciones')).toBe(true);
    for (const key of ['auditoria', 'config', 'usuarios', 'reportes-avanzados']) {
      expect(canAccessModule(Role.RECEPTION, key), key).toBe(false);
    }
  });

  it('permite a ADMIN acceder a todos los módulos de staff', () => {
    const staffRoutes = moduleRoutes.filter((route) => !route.meta.isPublic);

    for (const route of staffRoutes) {
      expect(canAccessModule(Role.ADMIN, route.key), route.key).toBe(true);
    }
  });

  it('expone el rol, sus indicadores y permisos cuando recibe opciones', () => {
    const { result, rerender } = renderHook(
      ({ role }: { role: Role }) => usePermissions({ role }),
      { initialProps: { role: Role.RECEPTION } }
    );

    expect(result.current.role).toBe(Role.RECEPTION);
    expect(result.current.isAdmin).toBe(false);
    expect(result.current.isReception).toBe(true);
    expect(result.current.isCleaning).toBe(false);
    expect(result.current.canAccess('dashboard')).toBe(true);

    rerender({ role: Role.ADMIN });
    expect(result.current.isAdmin).toBe(true);
    expect(result.current.isReception).toBe(false);
    expect(result.current.canAccess('config')).toBe(true);

    rerender({ role: Role.CLEANING });
    expect(result.current.isCleaning).toBe(true);
    expect(result.current.canAccess('habitaciones')).toBe(true);
    expect(result.current.canAccess('dashboard')).toBe(false);

    const userResult = renderHook(() =>
      usePermissions({ user: makeUser({ role: 'RECEPTION' }) })
    );
    expect(userResult.result.current.role).toBe(Role.RECEPTION);
    expect(userResult.result.current.isReception).toBe(true);
    expect(userResult.result.current.canAccess('dashboard')).toBe(true);
  });

  it('obtiene el rol y los permisos del AuthProvider si no recibe opciones', () => {
    const user = makeUser({ role: 'RECEPTION' });
    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <AuthProvider initialUser={user}>{children}</AuthProvider>
    );
    const { result } = renderHook(() => usePermissions(), { wrapper });

    expect(result.current.user).toEqual(user);
    expect(result.current.role).toBe(Role.RECEPTION);
    expect(result.current.isReception).toBe(true);
    expect(result.current.canAccess('dashboard')).toBe(true);
    expect(result.current.canAccess('auditoria')).toBe(false);
  });
});
