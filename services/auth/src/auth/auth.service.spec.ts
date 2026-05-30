/**
 * Unit tests for AuthService.
 * ============================================================================
 * These test the most SECURITY-CRITICAL logic in the app:
 *   - registration hashes the password (never stores plain text)
 *   - login rejects bad credentials with a VAGUE message (anti-enumeration)
 *   - a client cannot register themselves as 'admin'
 *
 * Notice the pattern: we MOCK the dependencies (UsersService, JwtService) so we
 * test AuthService in isolation. That's what "unit test" means - one unit, fake
 * collaborators. NestJS's dependency injection makes this easy.
 *
 * Run:  npm --workspace services/auth run test
 */
import { Test } from '@nestjs/testing';
import { ConflictException, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { AuthService } from './auth.service';
import { UsersService } from '../users/users.service';

describe('AuthService', () => {
  let authService: AuthService;
  // Typed as `any` so jest mock helpers (mockResolvedValue, .mock.calls) are
  // available without fighting the real (strict) method signatures.
  let usersService: any;
  let jwtService: any;

  beforeEach(async () => {
    // Fake collaborators - we control exactly what they return.
    usersService = {
      findByEmail: jest.fn(),
      create: jest.fn(),
    };
    jwtService = {
      signAsync: jest.fn().mockResolvedValue('fake.jwt.token'),
    };

    const moduleRef = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: UsersService, useValue: usersService },
        { provide: JwtService, useValue: jwtService },
      ],
    }).compile();

    authService = moduleRef.get(AuthService);
  });

  describe('register', () => {
    it('hashes the password (never stores plain text)', async () => {
      usersService.findByEmail.mockResolvedValue(null);
      usersService.create.mockImplementation(async (data: any) => ({
        ...data,
        id: 'user-1',
        toJSON: () => ({ id: 'user-1', email: data.email, role: data.role }),
      }));

      await authService.register({
        email: 'new@demo.io',
        password: 'Password123!',
        name: 'New User',
      });

      // The password passed to create() must be a bcrypt hash, not the original.
      const created = usersService.create.mock.calls[0][0];
      expect(created.passwordHash).not.toBe('Password123!');
      expect(created.passwordHash.startsWith('$2')).toBe(true); // bcrypt prefix
      // And the hash must actually verify against the original password.
      expect(await bcrypt.compare('Password123!', created.passwordHash)).toBe(true);
    });

    it('refuses to create an admin via self-registration', async () => {
      usersService.findByEmail.mockResolvedValue(null);
      usersService.create.mockImplementation(async (data: any) => ({
        ...data,
        toJSON: () => data,
      }));

      // Even if someone forces role: 'admin' past the DTO, the service defaults
      // it to 'learner'.
      await authService.register({
        email: 'sneaky@demo.io',
        password: 'Password123!',
        name: 'Sneaky',
        role: 'admin' as any,
      });

      const created = usersService.create.mock.calls[0][0];
      expect(created.role).toBe('learner');
    });

    it('rejects a duplicate email', async () => {
      usersService.findByEmail.mockResolvedValue({ id: 'existing' } as any);

      await expect(
        authService.register({ email: 'taken@demo.io', password: 'Password123!', name: 'X' }),
      ).rejects.toBeInstanceOf(ConflictException);
    });
  });

  describe('login', () => {
    it('accepts correct credentials and returns a token', async () => {
      const passwordHash = await bcrypt.hash('Password123!', 12);
      usersService.findByEmail.mockResolvedValue({
        id: 'user-1',
        email: 'leo@demo.io',
        role: 'learner',
        name: 'Leo',
        passwordHash,
        toJSON: () => ({ id: 'user-1', email: 'leo@demo.io', role: 'learner' }),
      } as any);

      const result = await authService.login({ email: 'leo@demo.io', password: 'Password123!' });

      expect(result.accessToken).toBe('fake.jwt.token');
      expect(result.user.email).toBe('leo@demo.io');
    });

    it('rejects a wrong password with a vague message (anti-enumeration)', async () => {
      const passwordHash = await bcrypt.hash('Password123!', 12);
      usersService.findByEmail.mockResolvedValue({ passwordHash } as any);

      await expect(
        authService.login({ email: 'leo@demo.io', password: 'WRONG' }),
      ).rejects.toBeInstanceOf(UnauthorizedException);
    });

    it('rejects an unknown email with the SAME vague message', async () => {
      usersService.findByEmail.mockResolvedValue(null);

      // The thrown message must not reveal whether the email exists.
      await expect(
        authService.login({ email: 'nobody@demo.io', password: 'whatever' }),
      ).rejects.toThrow('Invalid email or password');
    });
  });
});
