/**
 * Google Calendar helper functions and types
 */
import type { ExternalAttendee, ExternalEvent } from './index';

// Google API interfaces
export interface GoogleCalendarListItem {
  id: string;
  summary: string;
  backgroundColor?: string;
  accessRole: string;
}

export interface GoogleEvent {
  id: string;
  summary?: string;
  description?: string;
  location?: string;
  start?: {
    dateTime?: string;
    date?: string;
    timeZone?: string;
  };
  end?: {
    dateTime?: string;
    date?: string;
    timeZone?: string;
  };
  recurrence?: string[];
  recurringEventId?: string;
  status?: string;
  attendees?: GoogleAttendee[];
  hangoutLink?: string;
  conferenceData?: {
    entryPoints?: Array<{ entryPointType?: string; uri?: string }>;
  };
  htmlLink?: string;
  etag?: string;
  /** "default", "focusTime", "outOfOffice", "birthday", "workingLocation", "fromGmail" */
  eventType?: string;
  /** Key into Google's 11-color event palette ("1".."11"). */
  colorId?: string;
}

export interface GoogleAttendee {
  email?: string;
  displayName?: string;
  self?: boolean;
  organizer?: boolean;
  resource?: boolean;
  responseStatus?: string;
}

export interface GoogleEventsResponse {
  items?: GoogleEvent[];
  nextSyncToken?: string;
  nextPageToken?: string;
}

export interface GoogleTokenResponse {
  access_token: string;
  refresh_token?: string;
  expires_in: number;
}

export interface GoogleCalendarListResponse {
  items?: GoogleCalendarListItem[];
}

/**
 * Get Google OAuth client ID from environment
 */
export function getClientId(): string {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  if (!clientId) {
    throw new Error('GOOGLE_CLIENT_ID environment variable is required');
  }
  return clientId;
}

/**
 * Get Google OAuth client secret from environment
 */
export function getClientSecret(): string {
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  if (!clientSecret) {
    throw new Error('GOOGLE_CLIENT_SECRET environment variable is required');
  }
  return clientSecret;
}

/**
 * Event colors as the Google Calendar UI draws them. The `/colors`
 * endpoint still serves the older palette, which looks washed out next
 * to what users see in Google Calendar, so the UI values are pinned here.
 */
export const GOOGLE_EVENT_COLORS: Readonly<Record<string, string>> = {
  '1': '#7986cb', // Lavender
  '2': '#33b679', // Sage
  '3': '#8e24aa', // Grape
  '4': '#e67c73', // Flamingo
  '5': '#f6bf26', // Banana
  '6': '#f4511e', // Tangerine
  '7': '#039be5', // Peacock
  '8': '#616161', // Graphite
  '9': '#3f51b5', // Blueberry
  '10': '#0b8043', // Basil
  '11': '#d50000', // Tomato
};

/**
 * Map Google event status to our status type
 */
export function mapEventStatus(status?: string): 'confirmed' | 'tentative' | 'cancelled' {
  switch (status) {
    case 'tentative':
      return 'tentative';
    case 'cancelled':
      return 'cancelled';
    default:
      return 'confirmed';
  }
}

/**
 * Map Google response status to our response status type
 */
export function mapResponseStatus(
  responseStatus?: string
): 'accepted' | 'declined' | 'tentative' | 'needsAction' | null {
  switch (responseStatus) {
    case 'accepted':
      return 'accepted';
    case 'declined':
      return 'declined';
    case 'tentative':
      return 'tentative';
    case 'needsAction':
      return 'needsAction';
    default:
      return null;
  }
}

/**
 * Parse a Google Calendar event into our ExternalEvent format
 */
export function parseGoogleEvent(event: GoogleEvent): ExternalEvent | null {
  if (!event.id || !event.start) {
    return null;
  }

  const isAllDay = !event.start.dateTime;
  let startTime: Date;
  let endTime: Date;

  if (isAllDay) {
    startTime = new Date(event.start.date + 'T00:00:00Z');
    endTime = event.end?.date
      ? new Date(event.end.date + 'T00:00:00Z')
      : new Date(startTime.getTime() + 24 * 60 * 60 * 1000);
  } else {
    startTime = new Date(event.start.dateTime!);
    endTime = event.end?.dateTime
      ? new Date(event.end.dateTime)
      : new Date(startTime.getTime() + 60 * 60 * 1000);
  }

  const selfAttendee = event.attendees?.find((a) => a.self);
  const responseStatus = selfAttendee
    ? mapResponseStatus(selfAttendee.responseStatus)
    : null;

  const recurrenceRule =
    event.recurrence?.find((r) => r.startsWith('RRULE:'))?.replace('RRULE:', '') ?? null;

  return {
    externalId: event.id,
    title: event.summary || '(No title)',
    description: event.description ?? null,
    location: event.location ?? null,
    startTime,
    endTime,
    isAllDay,
    timezone: event.start.timeZone ?? null,
    recurrenceRule,
    recurringEventId: event.recurringEventId ?? null,
    status: mapEventStatus(event.status),
    responseStatus,
    htmlLink: event.htmlLink ?? null,
    etag: event.etag ?? null,
    attendees: parseGoogleAttendees(event.attendees),
    conferenceUrl:
      event.conferenceData?.entryPoints?.find(
        (e) => e.entryPointType === 'video' && e.uri
      )?.uri ??
      event.hangoutLink ??
      null,
    color: event.colorId ? (GOOGLE_EVENT_COLORS[event.colorId] ?? null) : null,
    eventType: event.eventType ?? 'default',
  };
}

/** Guests other than meeting rooms; null when the event has none. */
function parseGoogleAttendees(
  attendees: GoogleAttendee[] | undefined
): ExternalAttendee[] | null {
  const people = (attendees ?? []).filter((a) => a.email && !a.resource);
  if (people.length === 0) return null;
  return people.map((a) => ({
    email: a.email!,
    name: a.displayName ?? null,
    responseStatus: mapResponseStatus(a.responseStatus),
    organizer: a.organizer ?? false,
    self: a.self ?? false,
  }));
}
