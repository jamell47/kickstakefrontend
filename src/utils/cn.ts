/**
 * Utility — cn (className)
 *
 * Conditionally joins class names / style tokens. A lightweight,
 * zero-dependency replacement for clsx with type support.
 */

type ClassValue = string | number | boolean | null | undefined | ClassDictionary | ClassArray;

interface ClassDictionary {
  [id: string]: unknown;
}

type ClassArray = ClassValue[];

function toClassString(value: ClassValue): string {
  if (typeof value === 'string' || typeof value === 'number') {
    return String(value);
  }
  if (Array.isArray(value)) {
    return value.map(toClassString).filter(Boolean).join(' ');
  }
  if (value && typeof value === 'object') {
    return Object.entries(value as ClassDictionary)
      .filter(([, v]) => Boolean(v))
      .map(([k]) => k)
      .join(' ');
  }
  return '';
}

export function cn(...inputs: ClassValue[]): string {
  return inputs.map(toClassString).filter(Boolean).join(' ');
}

export default cn;
