import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

/** Gộp danh sách class Tailwind an toàn (loại bỏ class xung đột). */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
