import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

/** One AI-proposed feature (not persisted — the client adds accepted ones via POST /features). */
export class FeatureSuggestionDto {
  @ApiProperty({ example: 'Usage analytics dashboard' }) title!: string;
  @ApiPropertyOptional({ example: 'Per-feature adoption metrics for the team.' }) description?: string;
}

/** Response of POST /projects/:id/ai/suggest-features. */
export class SuggestFeaturesResponseDto {
  @ApiProperty({ type: [FeatureSuggestionDto] }) suggestions!: FeatureSuggestionDto[];
}

/** Response of POST /projects/:id/ai/bundle-split. */
export class BundleSplitResponseDto {
  @ApiProperty({ description: 'Markdown bundle/pricing analysis.' }) markdown!: string;
}

/** Response of POST /projects/:id/ai/growth-tips. */
export class GrowthTipsResponseDto {
  @ApiProperty({ description: 'Markdown growth & pricing tactics.' }) markdown!: string;
}

/** Response of POST /projects/:id/ai/feature-chat. */
export class FeatureChatResponseDto {
  @ApiProperty({ description: 'Conversational reply.' }) reply!: string;
  @ApiProperty({ type: [FeatureSuggestionDto], description: 'Concrete feature ideas extracted from the last user message (empty when none).' })
  features!: FeatureSuggestionDto[];
}
