import { ApiError, textField } from '@/lib/api';

export function authEmail(value: unknown): string {
  const email = textField(value, 'email', 254);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new ApiError(400, 'Email non valida.');
  return email;
}

export function authPassword(value: unknown, creating: boolean): string {
  // Passwords are never trimmed or normalized. bcrypt has a 72-byte input limit.
  if (typeof value !== 'string' || value.length === 0 || value.length > 1024) throw new ApiError(400, 'Password non valida.');
  if (creating && value.length < 8) throw new ApiError(400, 'Usa almeno 8 caratteri.');
  if (creating && new TextEncoder().encode(value).length > 72) throw new ApiError(400, 'La password è troppo lunga.');
  return value;
}

export function passwordAuthError(error: { status?: number; code?: string }, changing = false): never {
  if (error.status === 429 || error.code === 'over_request_rate_limit') throw new ApiError(429, 'Troppi tentativi. Attendi prima di riprovare.');
  if (error.code === 'reauthentication_needed' || error.code === 'reauthentication_not_valid') throw new ApiError(401, 'Accedi di nuovo oppure usa «Password dimenticata?».');
  if (changing && error.code === 'same_password') throw new ApiError(400, 'Scegli una password diversa da quella attuale.');
  if (changing && error.code === 'weak_password') throw new ApiError(400, 'Scegli una password più sicura.');
  if (!changing && ((error.status !== undefined && error.status >= 400 && error.status < 500) || ['invalid_credentials', 'email_not_confirmed', 'user_not_found'].includes(error.code ?? ''))) throw new ApiError(401, 'Email o password non valide.');
  throw new ApiError(503, changing ? 'Salvataggio non disponibile. Riprova.' : 'Accesso non disponibile. Riprova.');
}
