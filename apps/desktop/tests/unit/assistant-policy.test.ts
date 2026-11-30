import { describe, expect, it } from 'vitest';
import { Role } from '@prisma/client';
import {
  assertPageAccess,
  containsSensitiveInformation,
  getAssistantQuotaError,
  isWithinAssistantScope,
  requestsLiveHotelData
} from '../../../api/src/assistant/assistant-policy';

describe('assistant server policy', () => {
  it('accepts help about SAPAY workflows and the active screen', () => {
    expect(isWithinAssistantScope('¿Cómo registro una reserva?')).toBe(true);
    expect(isWithinAssistantScope('¿Cómo uso esto?')).toBe(true);
  });

  it('refuses general math, stories, and internet questions', () => {
    expect(isWithinAssistantScope('¿Cuánto es 2 + 2?')).toBe(false);
    expect(isWithinAssistantScope('Cuéntame un cuento')).toBe(false);
    expect(isWithinAssistantScope('What is 2 + 2?')).toBe(false);
    expect(isWithinAssistantScope('Busca noticias en internet')).toBe(false);
  });

  it('prevents a role from requesting context for an unauthorized module', () => {
    expect(() => assertPageAccess('habitaciones', Role.CLEANING)).not.toThrow();
    expect(() => assertPageAccess('config', Role.CLEANING)).toThrow(
      'No tienes acceso al contexto de este módulo.'
    );
  });

  it('blocks common personal and credential data before provider submission', () => {
    expect(
      containsSensitiveInformation([
        { role: 'user', content: 'La reserva es para demo@example.com' }
      ])
    ).toBe(true);
    expect(
      containsSensitiveInformation([
        { role: 'user', content: 'La cédula del huésped es 1234567890' }
      ])
    ).toBe(true);
    expect(
      containsSensitiveInformation([
        { role: 'assistant', content: 'La clave: demo-secret' }
      ])
    ).toBe(true);
    expect(
      containsSensitiveInformation([
        { role: 'user', content: '¿Cómo registro una reserva?' }
      ])
    ).toBe(false);
  });

  it('does not send requests for live hotel records to the model', () => {
    expect(requestsLiveHotelData('¿Cuántas habitaciones están disponibles hoy?')).toBe(true);
    expect(requestsLiveHotelData('¿Cómo consulto la disponibilidad de habitaciones?')).toBe(false);
  });

  it('enforces user, conversation, rolling-window, and daily quotas', () => {
    expect(getAssistantQuotaError(9, 4, 29)).toBeNull();
    expect(getAssistantQuotaError(10, 4, 29)).toMatch(/límite de 10 preguntas/i);
    expect(getAssistantQuotaError(0, 5, 29)).toMatch(/espera unos minutos/i);
    expect(getAssistantQuotaError(0, 0, 30)).toMatch(/límite diario/i);
  });
});
