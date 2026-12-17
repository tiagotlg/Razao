/** Corpo do POST /api/auth/login (MapIdentityApi). */
export interface LoginRequest {
  email: string;
  password: string;
}

/** Resposta do /api/auth/login e do /api/auth/refresh. */
export interface AccessTokenResponse {
  tokenType: string;
  accessToken: string;
  /** Validade do accessToken, em segundos (padrão do Identity: 3600). */
  expiresIn: number;
  refreshToken: string;
}

/** O que fica salvo no localStorage. */
export interface Session {
  accessToken: string;
  refreshToken: string;
  /** Momento em que o accessToken expira (epoch em ms). */
  expiresAt: number;
}
