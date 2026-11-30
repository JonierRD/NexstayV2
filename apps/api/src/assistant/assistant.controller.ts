import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { CurrentUser } from '../auth/current-user.decorator';
import type { JwtPayload } from '../auth/auth.types';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { AssistantChatDto } from './dto/assistant-chat.dto';
import { AssistantService } from './assistant.service';

@Controller('assistant')
@UseGuards(JwtAuthGuard)
export class AssistantController {
  constructor(private readonly assistantService: AssistantService) {}

  @Post('chat')
  chat(
    @CurrentUser() user: JwtPayload,
    @Body() dto: AssistantChatDto
  ): Promise<{ reply: string }> {
    return this.assistantService.chat(user, dto);
  }
}
