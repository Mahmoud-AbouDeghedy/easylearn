/**
 * AuthService - the brains of registration and login.
 *
 * This is where the most important security details live:
 *   1. Passwords are HASHED with bcrypt (never stored in plain text).
 *   2. Login errors are deliberately VAGUE ("Invalid email or password") so an
 *      attacker cannot tell which emails are registered (user enumeration).
 *   3. We always run a bcrypt comparison even when the email is unknown, so the
 *      response takes a similar amount of time either way (timing attacks).
 *   4. We issue a short-lived JWT that the gateway later verifies.
 */
import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { UsersService } from '../users/users.service';
import { UserDocument } from '../users/schemas/user.schema';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';

// The "cost factor" for bcrypt. Higher = slower = harder to brute-force.
// 12 is a sensible modern default (each hash takes ~250ms).
const BCRYPT_ROUNDS = 12;

// A valid-format hash we compare against when the email does not exist, so the
// timing of a failed login looks the same whether or not the user is real.
const DUMMY_HASH = bcrypt.hashSync('this-is-never-a-real-password', BCRYPT_ROUNDS);

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
  ) {}

  /** Create a new account, returning a JWT so the user is logged in immediately. */
  async register(dto: RegisterDto) {
    const existing = await this.usersService.findByEmail(dto.email);
    if (existing) {
      // It is OK to reveal this on REGISTER (the user is choosing the email),
      // but note we never reveal it on LOGIN.
      throw new ConflictException('An account with this email already exists');
    }

    const passwordHash = await bcrypt.hash(dto.password, BCRYPT_ROUNDS);

    const user = await this.usersService.create({
      email: dto.email,
      name: dto.name,
      passwordHash,
      // Never trust a client-supplied admin role. Default to learner.
      role: dto.role === 'author' ? 'author' : 'learner',
    });

    return this.buildAuthResponse(user);
  }

  /** Verify credentials and return a JWT. */
  async login(dto: LoginDto) {
    const user = await this.usersService.findByEmail(dto.email);

    // Compare against the real hash if the user exists, otherwise the dummy.
    // This keeps the timing roughly constant (anti enumeration).
    const hashToCompare = user?.passwordHash ?? DUMMY_HASH;
    const passwordMatches = await bcrypt.compare(dto.password, hashToCompare);

    if (!user || !passwordMatches) {
      // Same message for "no such user" and "wrong password" on purpose.
      throw new UnauthorizedException('Invalid email or password');
    }

    return this.buildAuthResponse(user);
  }

  /** Build the standard { accessToken, user } response. */
  private async buildAuthResponse(user: UserDocument) {
    // The JWT "claims" - the data baked into the signed token. The gateway will
    // read these to know who is calling. Keep it small and non-sensitive.
    const payload = {
      sub: user.id, // "subject" = the user id, by JWT convention
      email: user.email,
      role: user.role,
      name: user.name,
    };

    const accessToken = await this.jwtService.signAsync(payload);
    return { accessToken, user: user.toJSON() };
  }
}
