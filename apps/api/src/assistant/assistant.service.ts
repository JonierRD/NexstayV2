import {
  BadGatewayException,
  BadRequestException,
  ForbiddenException,
  GatewayTimeoutException,
  HttpException,
  HttpStatus,
  Injectable,
  Logger,
  ServiceUnavailableException,
  UnauthorizedException
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Prisma } from '@prisma/client';
import type { JwtPayload } from '../auth/auth.types';
import { PrismaService } from '../prisma/prisma.service';
import { SettingsService } from '../settings/settings.service';
import {
  ASSISTANT_RATE_WINDOW_MS,
  buildAssistantSystemPrompt,
  assertPageAccess,
  containsSensitiveInformation,
  getAssistantQuotaError,
  isWithinAssistantScope,
  MAX_ASSISTANT_HISTORY_LENGTH,
  MAX_ASSISTANT_HISTORY_MESSAGES,
  MAX_ASSISTANT_INPUT_LENGTH,
  MAX_ASSISTANT_OUTPUT_TOKENS,
  requestsLiveHotelData
} from './assistant-policy';
import type { AssistantChatDto } from './dto/assistant-chat.dto';

const OPENROUTER_ENDPOINT = 'https://openrouter.ai/api/v1/chat/completions';
const DEFAULT_MODEL = 'openai/gpt-4o-mini';
const REQUEST_TIMEOUT_MS = 30_000;
const USAGE_RETENTION_DAYS = 31;
const OUT_OF_SCOPE_REPLY =
  'Solo puedo ayudarte con el uso de SAPAY y la operación del hotel dentro del sistema.';
const NO_LIVE_DATA_REPLY =
  'No consulto registros ni datos en tiempo real. Abre el módulo correspondiente de SAPAY para ver la información actual.';

type OpenRouterResponse = {
  choices?: Array<{ message?: { content?: unknown } }>;
};

@Injectable()
export class AssistantService {
  private readonly logger = new Logger(AssistantService.name);
  private lastUsageCleanupDay = '';
  private usageCleanup: Promise<void> | null = null;

  constructor(
    private readonly prisma: PrismaService,
    private readonly settingsService: SettingsService,
    private readonly config: ConfigService
  ) {}

  async chat(identity: JwtPayload, dto: AssistantChatDto): Promise<{ reply: string }> {
    const user = await this.prisma.user.findUnique({
      where: { id: identity.sub },
      select: { id: true, role: true, isActive: true }
    });
    if (!user?.isActive) {
      throw new UnauthorizedException('La sesión no está activa.');
    }

    const page = assertPageAccess(dto.pageKey, user.role);
    const settings = await this.settingsService.get();
    if (!settings.aiEnabled) {
      throw new ForbiddenException('El asistente está desactivado por la administración.');
    }

    const apiKey = this.config.get<string>('OPENROUTER_API_KEY')?.trim();
    if (!apiKey) {
      throw new ServiceUnavailableException('El asistente aún no está configurado en el servidor.');
    }

    const messages = this.validateHistory(dto);
    if (containsSensitiveInformation(messages)) {
      throw new BadRequestException(
        'No envíes datos personales ni credenciales. Reinicia el chat si ya escribiste alguno.'
      );
    }
    await this.reserveUsage(user.id, dto.conversationId);

    const latestQuestion = messages[messages.length - 1].content;
    if (!isWithinAssistantScope(latestQuestion)) {
      return { reply: OUT_OF_SCOPE_REPLY };
    }
    if (requestsLiveHotelData(latestQuestion)) {
      return { reply: NO_LIVE_DATA_REPLY };
    }

    const systemPrompt = buildAssistantSystemPrompt(user.role, page);
    const model = this.config.get<string>('OPENROUTER_MODEL')?.trim() || DEFAULT_MODEL;
    const answer = await this.requestCompletion(apiKey, model, systemPrompt, messages);
    return { reply: answer };
  }

  private validateHistory(dto: AssistantChatDto): AssistantChatDto['messages'] {
    const messages = dto.messages.slice(-MAX_ASSISTANT_HISTORY_MESSAGES);
    if (messages[messages.length - 1]?.role !== 'user') {
      throw new BadRequestException('Envía una pregunta nueva para continuar.');
    }

    const userMessages = messages.filter((message) => message.role === 'user');
    if (userMessages.some((message) => message.content.length > MAX_ASSISTANT_INPUT_LENGTH)) {
      throw new BadRequestException(
        `Cada pregunta debe tener máximo ${MAX_ASSISTANT_INPUT_LENGTH} caracteres.`
      );
    }

    let remainingLength = MAX_ASSISTANT_HISTORY_LENGTH;
    const boundedHistory = [...messages].reverse().filter((message) => {
      if (remainingLength <= 0) {
        return false;
      }
      if (message.content.length > remainingLength) {
        message.content = message.content.slice(-remainingLength);
      }
      remainingLength -= message.content.length;
      return true;
    });
    return boundedHistory.reverse();
  }

  private async reserveUsage(userId: string, conversationId: string): Promise<void> {
    const now = new Date();
    const windowStart = new Date(now.getTime() - ASSISTANT_RATE_WINDOW_MS);
    const dayStart = new Date(now);
    dayStart.setUTCHours(0, 0, 0, 0);
    const retentionDate = new Date(now);
    retentionDate.setUTCDate(retentionDate.getUTCDate() - USAGE_RETENTION_DAYS);

    await this.cleanupExpiredUsage(now, retentionDate);

    await this.prisma.$transaction(async (transaction) => {
      await transaction.$queryRaw`
        WITH advisory_lock AS MATERIALIZED (
          SELECT pg_advisory_xact_lock(hashtext(${userId}))
        )
        SELECT 1 FROM advisory_lock
      `;

      const [conversationCount, windowCount, dailyCount] = await Promise.all([
        transaction.assistantUsage.count({ where: { userId, conversationId } }),
        transaction.assistantUsage.count({ where: { userId, createdAt: { gte: windowStart } } }),
        transaction.assistantUsage.count({ where: { userId, createdAt: { gte: dayStart } } })
      ]);

      const quotaError = getAssistantQuotaError(conversationCount, windowCount, dailyCount);
      if (quotaError) {
        throw new HttpException(quotaError, HttpStatus.TOO_MANY_REQUESTS);
      }

      await transaction.assistantUsage.create({
        data: { userId, conversationId }
      });
    }, {
      maxWait: 5_000,
      timeout: 10_000,
      isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted
    });
  }

  private async cleanupExpiredUsage(now: Date, retentionDate: Date): Promise<void> {
    const utcDay = now.toISOString().slice(0, 10);
    if (this.lastUsageCleanupDay === utcDay) {
      return;
    }

    if (!this.usageCleanup) {
      this.usageCleanup = this.prisma.assistantUsage
        .deleteMany({ where: { createdAt: { lt: retentionDate } } })
        .then(() => {
          this.lastUsageCleanupDay = utcDay;
        })
        .finally(() => {
          this.usageCleanup = null;
        });
    }

    await this.usageCleanup;
  }

  private async requestCompletion(
    apiKey: string,
    model: string,
    systemPrompt: string,
    messages: AssistantChatDto['messages']
  ): Promise<string> {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
    let response: Response;

    try {
      response = await fetch(OPENROUTER_ENDPOINT, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
          'X-Title': 'Nexstay Hotel Assistant'
        },
        body: JSON.stringify({
          model,
          temperature: 0.2,
          max_tokens: MAX_ASSISTANT_OUTPUT_TOKENS,
          messages: [
            { role: 'system', content: systemPrompt },
            ...messages.map(({ role, content }) => ({ role, content }))
          ]
        }),
        signal: controller.signal
      });
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') {
        throw new GatewayTimeoutException('El asistente tardó demasiado en responder. Intenta de nuevo.');
      }
      this.logger.warn('No se pudo conectar con el proveedor del asistente.');
      throw new BadGatewayException('No se pudo conectar con el asistente. Intenta de nuevo.');
    } finally {
      clearTimeout(timeout);
    }

    if (!response.ok) {
      this.logger.warn(`El proveedor del asistente respondió con estado ${response.status}.`);
      throw new BadGatewayException('El asistente no pudo responder en este momento.');
    }

    let payload: OpenRouterResponse;
    try {
      payload = (await response.json()) as OpenRouterResponse;
    } catch {
      throw new BadGatewayException('El asistente devolvió una respuesta inválida.');
    }

    const answer = payload.choices?.[0]?.message?.content;
    if (typeof answer !== 'string' || !answer.trim()) {
      throw new BadGatewayException('El asistente devolvió una respuesta vacía.');
    }
    return answer.trim().slice(0, 4000);
  }
}
