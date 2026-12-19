export function httpError(statusCode: number, code: string, message: string, details?: unknown): Error {
  return Object.assign(new Error(message), { statusCode, code, details });
}
