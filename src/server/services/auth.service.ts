import "server-only";
import { hashPassword, verifyPassword } from "@/server/auth/password";
import { AppError, ConflictError, ValidationError } from "@/server/domain/shared/errors";
import {
  toPublicUserDTO,
  userRepository,
  type PublicUserDTO,
} from "@/server/repositories/user.repository";
import { signInSchema, signUpSchema } from "@/server/validation/auth.schemas";

export const authService = {
  async signUp(rawInput: unknown): Promise<PublicUserDTO> {
    const parsed = signUpSchema.safeParse(rawInput);
    if (!parsed.success) {
      const details = parsed.error.flatten().fieldErrors;
      throw new ValidationError("Please check your registration details.", details);
    }

    const existing = await userRepository.findByEmail(parsed.data.email);
    if (existing) {
      throw new ConflictError("An account with this email already exists.");
    }

    const passwordHash = hashPassword(parsed.data.password);
    const created = await userRepository.create({
      name: parsed.data.name,
      email: parsed.data.email,
      passwordHash,
    });

    return toPublicUserDTO(created);
  },

  async signIn(rawInput: unknown): Promise<PublicUserDTO> {
    const parsed = signInSchema.safeParse(rawInput);
    if (!parsed.success) {
      const details = parsed.error.flatten().fieldErrors;
      throw new ValidationError("Please enter a valid email and password.", details);
    }

    const user = await userRepository.findByEmail(parsed.data.email);
    if (!user || !verifyPassword(parsed.data.password, user.passwordHash)) {
      throw new AppError("UNAUTHENTICATED", "Invalid email or password.", 401);
    }

    return toPublicUserDTO(user);
  },
};
