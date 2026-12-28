import { Body, Controller, Get, HttpCode, Param, Post, Query } from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { ApiTags } from '@nestjs/swagger';
import { z } from 'zod';
import { RolePolicy } from '../../common/policies/role.policy.js';
import type { AuthUser } from '../auth/auth.types.js';
import { ChatService } from './chat.service.js';
import { messageSchema, olderSchema, openChatSchema, type MessageDto, type OlderDto, type OpenChatDto } from './dto/chat.schema.js';

const chatId = { schema: z.uuid() };

/** Chats between customers and vendors; each side sees only their own. */
@ApiTags('chat')
@Can(RolePolicy, 'member')
@Controller('chats')
export class ChatController {
  constructor(private readonly chat: ChatService) {}

  @Get()
  list(@CurrentUser() user: AuthUser) {
    return this.chat.list(user);
  }

  @Post()
  @HttpCode(200)
  open(@CurrentUser() user: AuthUser, @Body({ schema: openChatSchema }) body: OpenChatDto) {
    return this.chat.open(user, body);
  }

  @Get(':id/messages')
  messages(@CurrentUser() user: AuthUser, @Param('id', chatId) id: string, @Query({ schema: olderSchema }) query: OlderDto) {
    return this.chat.messages(user, id, query);
  }

  @Post(':id/messages')
  send(@CurrentUser() user: AuthUser, @Param('id', chatId) id: string, @Body({ schema: messageSchema }) body: MessageDto) {
    return this.chat.send(user, id, body);
  }

  @Post(':id/read')
  @HttpCode(204)
  read(@CurrentUser() user: AuthUser, @Param('id', chatId) id: string) {
    return this.chat.read(user, id);
  }
}
