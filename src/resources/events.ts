// Events: the change log of everything the API publishes, the same events a
// webhook delivers.

import type { Magisterial } from "../client.js";
import { Page, pageFromRaw } from "../pagination.js";
import type { EventEntry, EventPage } from "../types.js";

export interface EventListParams {
  /** The previous read's `nextCursor`. Omit to start at the oldest event kept. */
  after?: string;
  /** Exact types ('commitment.updated') or a family ('player_movement.*'),
   * comma-separated. */
  types?: string;
  sport?: string;
  gender?: string;
  division?: string;
  /** Comma-separated for any of. */
  team_id?: number | string;
  person_id?: number;
  limit?: number;
  /** Seconds (0 to 30) to hold the request open until an event matches. The
   * client's timeout is extended by it. */
  wait?: number;
}

export class Events {
  constructor(private client: Magisterial) {}

  /** The change log, oldest event first. An entry's `id` and `data` are what
   * the webhook for it delivers.
   *
   * To follow the log, read every page, keep the last page's `nextCursor` (it
   * is set even when `hasMore` is false) and send it as `after` on the next
   * poll. Events are kept 180 days; an older cursor is a 410
   * `cursor_expired`. */
  async list(params: EventListParams = {}): Promise<Page<EventEntry>> {
    const fetch = async (query: EventListParams): Promise<Page<EventEntry>> => {
      const raw = await this.client.request<EventPage>("GET", "/v1/events", {
        query: { ...query },
        timeout: query.wait ? this.client.timeout + query.wait * 1000 : undefined,
      });
      return pageFromRaw(raw, (after) => fetch({ ...query, after }));
    };
    return fetch(params);
  }

  /** One event by its id (the webhook's event id). */
  get(eventId: string): Promise<EventEntry> {
    return this.client.get(`/v1/events/${eventId}`);
  }
}
