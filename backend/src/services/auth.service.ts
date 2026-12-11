import { Role, type User } from '@prisma/client';
import { ConflictError, NotFoundError, UnauthorizedError } from '../errors/AppError';
import { userRepository, type UserRepository } from '../repositories/user.repository';
import { signAuthToken } from '../utils/jwt';
import { hashPassword, verifyPassword } from '../utils/password';
import type { LoginInput, RegisterInput } from '../validators/auth.validator';

export interface PublicUserDto {
  id: string;
  name: string;
  email: string;
  role: Role;
  createdAt: string;
  updatedAt: string;
}

export interface AuthResponseDto {
  user: PublicUserDto;
  token: string;
}

function toPublicUser(user: User): PublicUserDto {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    createdAt: user.createdAt.toISOString(),
    updatedAt: user.updatedAt.toISOString(),
  };
}

export class AuthService {
  constructor(private readonly users: UserRepository = userRepository) {}

  async register(input: RegisterInput): Promise<AuthResponseDto> {
    const normalizedEmail = input.email.trim().toLowerCase();
    const existing = await this.users.findByEmail(normalizedEmail);

    if (existing) {
      throw new ConflictError('An account with this email already exists', 'EMAIL_ALREADY_EXISTS');
    }

    const passwordHash = await hashPassword(input.password);
    const createdUser = await this.users.create({
      name: input.name.trim(),
      email: normalizedEmail,
      passwordHash,
      // Security rule: public registration ALWAYS assigns USER role
      role: Role.USER,
    });

    const token = signAuthToken({
      sub: createdUser.id,
      email: createdUser.email,
      role: createdUser.role,
    });

    return {
      user: toPublicUser(createdUser),
      token,
    };
  }

  async login(input: LoginInput): Promise<AuthResponseDto> {
    const normalizedEmail = input.email.trim().toLowerCase();
    const user = await this.users.findByEmail(normalizedEmail);

    if (!user) {
      throw new UnauthorizedError('Invalid email or password', 'INVALID_CREDENTIALS');
    }

    const passwordMatches = await verifyPassword(input.password, user.passwordHash);
    if (!passwordMatches) {
      throw new UnauthorizedError('Invalid email or password', 'INVALID_CREDENTIALS');
    }

    const token = signAuthToken({
      sub: user.id,
      email: user.email,
      role: user.role,
    });

    return {
      user: toPublicUser(user),
      token,
    };
  }

  async getCurrentUser(userId: string): Promise<PublicUserDto> {
    const user = await this.users.findById(userId);
    if (!user) {
      throw new NotFoundError('User account not found', 'USER_NOT_FOUND');
    }
    return toPublicUser(user);
  }
}

export const authService = new AuthService();
