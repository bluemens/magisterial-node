// Transfer portal feed (usage-billed per request).

import type { Magisterial } from "../client.js";
import { Page, pageFromRaw } from "../pagination.js";
import type { PortalEntry, PortalPage } from "../types.js";

export interface PortalListParams {
  sport: string;
  division: string;
  gender?: string;
  /** NCAA record status filter, e.g. "INC" (active). */
  status?: string;
  /** Exclude these statuses (comma-separated). */
  status_not?: string;
  /** Only entries first seen at/after this time (Date or ISO 8601 string). */
  since?: string | Date;
  /** Only entries first seen at/before this time (Date or ISO 8601 string). */
  until?: string | Date;
  /** Portal cycle, e.g. '2025-26'. Comma-separated for any of. */
  year?: string;
  /** Case-insensitive athlete name contains. */
  q?: string;
  /** School the athlete is leaving, exactly as the entry's `team`. */
  team?: string;
  team_not?: string;
  /** Conference of the school left: the NCAA's name or our abbreviation ('ACC'). */
  conference?: string;
  conference_not?: string;
  is_grad_transfer?: boolean;
  designated_student_athlete?: boolean;
  /** Only entries matched to these player ids (comma-separated). */
  player_id?: number | string;
  /** true: only entries matched to a roster player; false: only unmatched. */
  has_player?: boolean;
  /** ISO date; entered the portal on/after this date. */
  initiated_date_min?: string;
  /** ISO date; entered the portal on/before this date. */
  initiated_date_max?: string;
  sort_by?: "first_seen_at" | "initiated_date" | "last_seen_at";
  sort_order?: "ascending" | "descending";
  limit?: number;
  cursor?: string;
}

const isoTime = (value: string | Date | undefined): string | undefined =>
  value instanceof Date ? value.toISOString() : value;

export class Portal {
  constructor(private client: Magisterial) {}

  /** Live portal entries, newest first. Usage-billed per request — prefer
   * `since` for incremental polling over re-reading full pages. `contacts`
   * is populated only on PRO/MAX plans for the sport. */
  async list(params: PortalListParams): Promise<Page<PortalEntry>> {
    const { since, until, ...rest } = params;

    const fetch = async (
      query: Omit<PortalListParams, "since" | "until"> & { since?: string; until?: string },
    ): Promise<Page<PortalEntry>> => {
      const raw = await this.client.request<PortalPage>("GET", "/v1/portal", {
        query: { ...query },
      });
      return pageFromRaw(raw, (cursor) => fetch({ ...query, cursor }));
    };
    return fetch({ ...rest, since: isoTime(since), until: isoTime(until) });
  }
}
