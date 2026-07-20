import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { ApiNotFoundResponse, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { CollaboratorStatus } from '@productos/shared';
import { Public } from '../auth/decorators/public.decorator';
import { CollaboratorsService, type PublicInvite } from './collaborators.service';
import { InviteStatusDto, PublicInviteDto, RespondInviteDto } from './dto/respond-invite.dto';

/**
 * Public invite endpoints — no JWT. Scope is resolved entirely from the (unguessable)
 * invite token; the response is a reduced shape that never exposes the invitee's email,
 * row ids or any other tokens.
 */
@ApiTags('public-invites')
@Public()
@Controller('public/invites')
export class PublicInvitesController {
  constructor(private readonly collaborators: CollaboratorsService) {}

  @Get(':token')
  @ApiOperation({ summary: 'Look up an invite by its token (public).' })
  @ApiOkResponse({ type: PublicInviteDto })
  @ApiNotFoundResponse({ description: 'Unknown invite token.' })
  get(@Param('token') token: string): Promise<PublicInvite> {
    return this.collaborators.getInvite(token);
  }

  @Post(':token/respond')
  @ApiOperation({ summary: 'Accept or decline an invite (public, idempotent).' })
  @ApiOkResponse({ type: InviteStatusDto })
  @ApiNotFoundResponse({ description: 'Unknown invite token.' })
  respond(
    @Param('token') token: string,
    @Body() dto: RespondInviteDto,
  ): Promise<{ status: CollaboratorStatus }> {
    return this.collaborators.respondToInvite(token, dto.accept);
  }
}
