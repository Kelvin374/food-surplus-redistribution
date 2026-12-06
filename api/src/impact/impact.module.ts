import { Module } from '@nestjs/common';
import { ImpactController } from './impact.controller.js';
import { ImpactListener } from './impact.listener.js';
import { ImpactService } from './impact.service.js';

@Module({
  controllers: [ImpactController],
  providers: [ImpactListener, ImpactService],
})
export class ImpactModule {}
