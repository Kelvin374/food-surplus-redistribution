import { Module } from '@nestjs/common';
import { ClaimsController } from './claims.controller.js';
import { ClaimsCron } from './claims.cron.js';
import { ClaimsService } from './claims.service.js';

@Module({
  controllers: [ClaimsController],
  providers: [ClaimsService, ClaimsCron],
  exports: [ClaimsService],
})
export class ClaimsModule {}
