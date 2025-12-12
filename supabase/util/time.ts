interface LocalTimeArgs {
  date?: Date;
  timezone?: string;
  options?: Partial<Intl.DateTimeFormatOptions>;
}

// Copy of `lib/utils.ts#formatLocalTime`, minus the PostHog error capture
// Supabase will automatically log the warning on failure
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
    }

    return "";
  }
}
