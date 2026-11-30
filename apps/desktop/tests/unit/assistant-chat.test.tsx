import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { askAssistant } from '@/lib/assistant';
import { AssistantChat } from '@/components/assistant/AssistantChat';

vi.mock('@/lib/assistant', () => ({
  askAssistant: vi.fn()
}));

describe('assistant chat', () => {
  beforeEach(() => {
    vi.mocked(askAssistant).mockReset().mockResolvedValue('Guía de prueba para SAPAY.');
  });

  it('sends the active module and conversation to the authenticated API client', async () => {
    const user = userEvent.setup();
    render(<AssistantChat pageKey="reservas" pageTitle="Reservas" />);

    await user.click(screen.getByRole('button', { name: 'Abrir asistente' }));
    await user.type(
      screen.getByRole('textbox', { name: 'Escribe tu pregunta al asistente' }),
      '¿Cómo registro una reserva?'
    );
    await user.click(screen.getByRole('button', { name: 'Enviar pregunta' }));

    expect(await screen.findByText('Guía de prueba para SAPAY.')).toBeInTheDocument();
    expect(askAssistant).toHaveBeenCalledWith(
      expect.arrayContaining([
        { role: 'user', content: '¿Cómo registro una reserva?' }
      ]),
      'reservas',
      expect.stringMatching(
        /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
      )
    );
  });
});
