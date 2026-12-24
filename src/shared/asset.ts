let resolve = (path: string) => path;

export function useAssetsFrom(fn: (path: string) => string) {
  resolve = fn;
}

export const asset = (path: string) => resolve(path);
