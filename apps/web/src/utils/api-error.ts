import { isAxiosError } from 'axios';
import { isApiError, type ErrorCode, type FieldError } from '@repo/shared';

export interface NormalizedError {
  message: string;
  status?: number | undefined;
  code?: ErrorCode | undefined;
  details?: FieldError[] | undefined;
  requestId?: string | undefined;
}

/** Turns any thrown value (Axios error, API error envelope, Error) into a friendly message. */
export function normalizeError(error: unknown): NormalizedError {
  if (isAxiosError(error)) {
    const body: unknown = error.response?.data;
    if (isApiError(body)) {
      return {
        message: body.error.message,
        status: error.response?.status,
        code: body.error.code,
        details: body.error.details,
        requestId: body.error.requestId,
      };
    }
    if (!error.response) {
      return {
        message: 'Cannot reach the server. Check your connection and that the API is running.',
      };
    }
    return { message: `Request failed (${error.response.status})`, status: error.response.status };
  }
  if (error instanceof Error) return { message: error.message };
  return { message: 'Something went wrong' };
}

export function getErrorMessage(error: unknown): string {
  return normalizeError(error).message;
}
