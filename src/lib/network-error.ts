export function isNetworkError(error: unknown): boolean {
  if (!error) return false;
  const message = error instanceof Error ? error.message.toLowerCase() : String(error).toLowerCase();
  return message.includes('failed to fetch') 
    || message.includes('networkerror')
    || message.includes('network error')
    || message.includes('fetch failed');
}

export function getErrorMessage(error: unknown): string {
  if (isNetworkError(error)) {
    return 'Você está sem conexão. Verifique sua internet e tente novamente.';
  }
  return error instanceof Error ? error.message : 'Ocorreu um erro inesperado.';
}
