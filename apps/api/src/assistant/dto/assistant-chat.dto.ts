import { Type } from 'class-transformer';
import { ArrayMaxSize, ArrayMinSize, IsArray, IsIn, IsUUID, ValidateNested } from 'class-validator';
import { AssistantMessageDto } from './assistant-message.dto';
import type { AssistantPageKey } from '../assistant-policy';

const assistantPageKeys = [
  'dashboard',
  'recepcion',
  'reservas',
  'huespedes',
  'habitaciones',
  'clientes',
  'ventas',
  'lavanderia',
  'inventario',
  'semanario',
  'lavado',
  'ingresos-gastos',
  'auditoria',
  'perfil',
  'config',
  'usuarios',
  'reportes-avanzados'
] as const;

export class AssistantChatDto {
  @IsUUID()
  conversationId!: string;

  @IsIn(assistantPageKeys)
  pageKey!: AssistantPageKey;

  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(20)
  @ValidateNested({ each: true })
  @Type(() => AssistantMessageDto)
  messages!: AssistantMessageDto[];
}
