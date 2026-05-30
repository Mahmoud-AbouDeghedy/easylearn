/**
 * AuthController - the public-facing auth endpoints.
 *
 *   POST /api/auth/register  -> create an account
 *   POST /api/auth/login     -> get a JWT
 *   GET  /api/auth/me        -> who am I? (requires a valid token)
 *
 * (The gateway forwards /api/auth/* to /auth/* here.)
 */
import { Body, Controller, Get, HttpCode, NotFoundException, Post, UseGuards } from '@nestjs/common';
import { AuthService } from './auth.service';
import { UsersService } from '../users/users.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { GatewayAuthGuard } from '../common/guards/gateway-auth.guard';
import { CurrentUser, CurrentUserData } from '../common/decorators/current-user.decorator';

@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly usersService: UsersService,
  ) {}

  @Post('register')
  register(@Body() dto: RegisterDto) {
    return this.authService.register(dto);
  }

  // HttpCode(200): a successful login is not "201 Created", it is "200 OK".
  @Post('login')
  @HttpCode(200)
  login(@Body() dto: LoginDto) {
    return this.authService.login(dto);
  }

  // Protected: the gateway must have validated a JWT for x-user-id to exist.
  @Get('me')
  @UseGuards(GatewayAuthGuard)
  async me(@CurrentUser() current: CurrentUserData) {
    const user = await this.usersService.findById(current.userId);
    if (!user) {
      throw new NotFoundException('User not found');
    }
    return user.toJSON();
  }
}
