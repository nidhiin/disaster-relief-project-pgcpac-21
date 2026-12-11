import type { Role } from '../constants/roles';

/**
 * Public representation of a user. This is the ONLY user shape that leaves
 * the API. Never add secrets (password hashes, tokens) here.
 */
export interface UserDto {
  id: string;
  name: string;
  email: string;
  role: Role;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

/** Returned by login, register and refresh. The refresh token travels in an HttpOnly cookie. */
export interface AuthResponseDto {
  user: UserDto;
  accessToken: string;
  /** Access token lifetime in seconds. */
  expiresIn: number;
}

/** Claims carried by access tokens. */
export interface AccessTokenClaims {
  sub: string;
  role: Role;
}
