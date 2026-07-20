import { Controller, Get } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { DashboardService, type DashboardData } from './dashboard.service';
import { DashboardResponseDto } from './dto/dashboard.dto';

/**
 * Dashboard aggregation API. Guarded globally by JwtAuthGuard; everything is scoped to
 * the caller's workspace via `@CurrentUser('workspaceId')` — the tenant is taken from
 * the JWT, never from the client.
 */
@ApiTags('dashboard')
@ApiBearerAuth()
@Controller('dashboard')
export class DashboardController {
  constructor(private readonly dashboard: DashboardService) {}

  @Get()
  @ApiOperation({ summary: 'Everything the dashboard renders (KPIs, chart series, widget lists).' })
  @ApiOkResponse({ type: DashboardResponseDto })
  get(@CurrentUser('workspaceId') workspaceId: string): Promise<DashboardData> {
    return this.dashboard.getDashboard(workspaceId);
  }
}
