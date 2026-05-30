/**
 * RegisterDto - the EXACT shape we accept when someone signs up.
 *
 * A "DTO" (Data Transfer Object) is the contract for incoming data. The
 * class-validator decorators below are checked automatically by the global
 * ValidationPipe BEFORE the controller runs. If anything is invalid, the user
 * gets a 400 with a clear message and our code never sees bad data.
 *
 * Security angle: because the gateway/service uses { whitelist: true }, any
 * field NOT listed here is silently dropped. So even though a User has a "role"
 * we only accept 'learner' or 'author' here - nobody can register as 'admin'.
 */
import { IsEmail, IsIn, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

export class RegisterDto {
  @IsEmail({}, { message: 'Please provide a valid email address' })
  email: string;

  // Min 8 chars is a basic password policy. Max 72 because bcrypt only uses the
  // first 72 bytes of input - longer is silently truncated, so we reject it
  // explicitly to avoid confusing behaviour.
  @IsString()
  @MinLength(8, { message: 'Password must be at least 8 characters' })
  @MaxLength(72)
  password: string;

  @IsString()
  @MinLength(2)
  @MaxLength(80)
  name: string;

  // Optional: choose to sign up as a course author or a learner.
  // 'admin' is intentionally NOT allowed here.
  @IsOptional()
  @IsIn(['learner', 'author'])
  role?: 'learner' | 'author';
}
