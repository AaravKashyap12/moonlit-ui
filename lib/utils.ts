import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/** The cn that shadcn gives every project. */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
