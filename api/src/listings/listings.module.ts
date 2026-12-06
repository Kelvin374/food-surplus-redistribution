import { Module } from '@nestjs/common';
import { OrganizationsModule } from '../organizations/organizations.module.js';
import { ListingsController } from './listings.controller.js';
import { ListingsCron } from './listings.cron.js';
import { ListingsService } from './listings.service.js';

@Module({
  imports: [OrganizationsModule],
  controllers: [ListingsController],
  providers: [ListingsService, ListingsCron],
  exports: [ListingsService],
})
export class ListingsModule {}
