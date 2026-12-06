import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { UsersService } from './users.service.js';
import { UpdateProfileDto } from './dto/update-profile.dto.js';
import { ChangePasswordDto } from './dto/change-password.dto.js';
import {
  PublicUserProfileDto,
  UserResponseDto,
} from './dto/user-response.dto.js';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { Public } from '../common/decorators/public.decorator.js';
import { MessageResponseDto } from '../common/dto/message-response.dto.js';

@ApiTags('Users')
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @ApiBearerAuth('bearer')
  @Get('me')
  @ApiOperation({ summary: 'Get the authenticated user profile' })
  @ApiOkResponse({ type: UserResponseDto })
  @ApiUnauthorizedResponse()
  getMe(@CurrentUser('id') userId: string): Promise<UserResponseDto> {
    return this.usersService.getMe(userId);
  }

  @ApiBearerAuth('bearer')
  @Patch('me')
  @ApiOperation({
    summary: 'Update profile, location, radius, dietary and notification preferences',
  })
  @ApiOkResponse({ type: UserResponseDto })
  updateMe(
    @CurrentUser('id') userId: string,
    @Body() dto: UpdateProfileDto,
  ): Promise<UserResponseDto> {
    return this.usersService.updateMe(userId, dto);
  }

  @ApiBearerAuth('bearer')
  @Patch('me/password')
  @ApiOperation({
    summary: 'Change password and revoke all refresh tokens',
  })
  @ApiOkResponse({ type: MessageResponseDto })
  changePassword(
    @CurrentUser('id') userId: string,
    @Body() dto: ChangePasswordDto,
  ): Promise<MessageResponseDto> {
    return this.usersService.changePassword(userId, dto);
  }

  @Public()
  @Get(':id')
  @ApiOperation({ summary: 'Public profile with average rating' })
  @ApiOkResponse({ type: PublicUserProfileDto })
  getPublicProfile(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<PublicUserProfileDto> {
    return this.usersService.getPublicProfile(id);
  }
}
