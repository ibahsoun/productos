import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { Public } from '../auth/decorators/public.decorator';
import { BetaService, type PublicFeedbackWave } from './beta.service';
import { SubmitFeedbackDto } from './dto/submit-feedback.dto';
import { FeedbackSubmittedDto, PublicFeedbackWaveDto } from './dto/public-feedback.dto';

/**
 * Public tester-facing feedback endpoints — no JWT. Scope is resolved entirely from the
 * (unguessable) wave feedback token; the GET returns a reduced shape that never exposes
 * workspace ids or other tokens.
 */
@ApiTags('public-feedback')
@Public()
@Controller('public/feedback')
export class PublicFeedbackController {
  constructor(private readonly beta: BetaService) {}

  @Get(':token')
  @ApiOperation({ summary: 'Look up a feedback wave by its token (public).' })
  @ApiOkResponse({ type: PublicFeedbackWaveDto })
  @ApiNotFoundResponse({ description: 'Unknown feedback token.' })
  get(@Param('token') token: string): Promise<PublicFeedbackWave> {
    return this.beta.getPublicWave(token);
  }

  @Post(':token')
  @ApiOperation({ summary: 'Submit tester feedback for the wave (public).' })
  @ApiOkResponse({ type: FeedbackSubmittedDto })
  @ApiBadRequestResponse({ description: 'An entry references a feature outside the wave.' })
  @ApiNotFoundResponse({ description: 'Unknown feedback token.' })
  submit(
    @Param('token') token: string,
    @Body() dto: SubmitFeedbackDto,
  ): Promise<{ submitted: number }> {
    return this.beta.submitFeedback(token, dto);
  }
}
