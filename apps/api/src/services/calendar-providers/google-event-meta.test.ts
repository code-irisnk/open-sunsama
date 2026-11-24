/**
 * Unit tests for the per-event color and event type read from Google events.
 */
import { describe, it, expect } from 'vitest';
import { GOOGLE_EVENT_COLORS, parseGoogleEvent } from './google-helpers.js';

const base = {
  id: 'evt1',
  summary: 'Standup',
  start: { dateTime: '2026-09-28T09:00:00Z' },
  end: { dateTime: '2026-09-28T09:15:00Z' },
};

describe('parseGoogleEvent color', () => {
  it('maps every colorId to the Google UI hex value', () => {
    for (const [colorId, hex] of Object.entries(GOOGLE_EVENT_COLORS)) {
      expect(parseGoogleEvent({ ...base, colorId })?.color).toBe(hex);
    }
    expect(Object.keys(GOOGLE_EVENT_COLORS)).toHaveLength(11);
  });

  it('is null when the event has no colorId (falls back to the calendar color)', () => {
    expect(parseGoogleEvent(base)?.color).toBeNull();
  });

  it('is null for an unknown colorId', () => {
    expect(parseGoogleEvent({ ...base, colorId: '99' })?.color).toBeNull();
  });
});

describe('parseGoogleEvent eventType', () => {
  it('passes the Google event type through', () => {
    for (const eventType of ['focusTime', 'outOfOffice', 'birthday', 'workingLocation']) {
      expect(parseGoogleEvent({ ...base, eventType })?.eventType).toBe(eventType);
    }
  });

  it('defaults to "default" when Google omits it', () => {
    expect(parseGoogleEvent(base)?.eventType).toBe('default');
  });
});
