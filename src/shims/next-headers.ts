export async function cookies() {
  return {
    getAll: () => [] as { name: string; value: string }[],
    get: (_name: string) => undefined as { value: string } | undefined,
    set: (..._args: unknown[]) => {},
    delete: (..._args: unknown[]) => {},
  };
}

export async function headers() {
  return new Headers();
}
