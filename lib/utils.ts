import { clsx, type ClassValue } from 'clsx';
import posthog from "posthog-js";
import { twMerge } from 'tailwind-merge';

interface LocalTimeArgs {
  date?: Date;
  timezone?: string;
  options?: Partial<Intl.DateTimeFormatOptions>;
}

export const formatLocalTime = (args: LocalTimeArgs): string => {
  const {
    date = new Date(),
    timezone = 'America/New_York',
    options = {}
  } = args;

  try {
    return date.toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
      ...options,
      timeZone: timezone,
    });
  } catch (error) {
    if (error instanceof RangeError) {
      console.warn(`Formatting failed: ${error.message}`);
      posthog.captureException(error, {
        args
      });
    }

    return "";
  }
}

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

