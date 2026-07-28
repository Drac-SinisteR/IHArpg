import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export const fmtN = (n: number) => Math.round(n).toLocaleString('en-US');

/** Format a number to at most 3 decimal places, stripping trailing zeros. */
export const trim3 = (n: number): string => n.toFixed(3).replace(/\.?0+$/, '');
