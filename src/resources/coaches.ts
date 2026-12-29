// Coaches: one coach's career, and the coaching-staff change feed, for keeping
// a coach directory in sync without a request per team.

import type { Magisterial } from "../client.js";
import { Page } from "../pagination.js";
import type { CoachChangePage, CoachDetail, CoachStaffChange } from "../types.js";
import type { RecordScopeParams, ScopeParams } from "./players.js";

export interface CoachGetParams extends RecordScopeParams {
  /** Enterprise: the player id of a managed athlete who has authorized your
   * account; contact fields are then evaluated against that athlete's claim. */
  on_behalf_of?: number;
}

export interface CoachChangesParams extends ScopeParams {
  /** ISO 8601 timestamp: only programs whose `changed_at` is at/after it.
   * Pass the last page's `checkpoint` from your previous poll (or an
   * export job's `changes_checkpoint`), never your own clock. Omit it for
   * the initial load: every program in scope. */
  since?: string;
  /** School ids (`school.id` on teams.list). Comma-separated for any of. */
  school_id?: string;
  /** ISO 3166-1 alpha-2 country of the school: 'US' (territories included)
   * or 'CA'. Comma-separated for any of. */
  country?: string;
  /** The school's US state, DC or territory (USPS) or Canadian province
   * code. Comma-separated for any of. */
  state?: string;
  /** Comma-separated staff kinds each entry's `staff` holds: coach,
   * program_staff, support_staff, not_staff, unclassified, unknown. Narrows
   * `staff`, never which programs are listed. */
  staff_category?: string;
  /** 1-100, default 50. */
  limit?: number;
  cursor?: string;
}

/** One page of `coaches.changes()`. Besides the entries it carries
 * `checkpoint` (pass the last page's as `since` on your next poll) and
 * whether contact fields were included. */
export class CoachChangesPage extends Page<CoachStaffChange> {
  /** The newest change recorded when this page was read. Once every page is
   * read, pass the last page's as `since` on your next poll. Null before any
   * change is recorded. */
  checkpoint: string | null;
  /** True when `email` and `phone` were populated for this request. */
  contactsIncluded: boolean;
  /** Why contacts were withheld: 'plan_required' or 'key_scope_required'. */
  contactsUnavailableReason: string | null;

  constructor(
    raw: CoachChangePage,
    fetchNext: (cursor: string) => Promise<CoachChangesPage>,
  ) {
    super(raw.data ?? [], raw.next_cursor ?? null, raw.has_more ?? false, fetchNext);
    this.checkpoint = raw.checkpoint ?? null;
    this.contactsIncluded = raw.contacts_included ?? false;
    this.contactsUnavailableReason = raw.contacts_unavailable_reason ?? null;
  }
}

export class Coaches {
  constructor(private client: Magisterial) {}

  /** One coach: identity, current job and whole career, across every sport and
   * division, with `playing_career` when they also played. `coach.email` and
   * `coach.phone` follow the same access as teams.coaches. */
  get(coachId: number, params: CoachGetParams = {}): Promise<CoachDetail> {
    return this.client.get(`/v1/coaches/${coachId}`, { ...params });
  }

  /** The coaching staffs of a sport and division scope as a change log.
   *
   * Each entry is one program: `team` as teams.list returns it (with
   * `school` and `status`) and its `staff` for the latest season held, with
   * `season`, `coverage` and `freshness`.
   *
   * Initial load: omit `since` and read every page. Then poll with `since`
   * set to the last page's `checkpoint` (inclusive, so the entry carrying it
   * can come back once more). Apply each entry by `team.id`: replace the
   * staff you hold, and remove them from an active directory when
   * `team.status` is 'discontinued'. `email` and `phone` follow the same
   * access as teams.coaches; `contactsUnavailableReason` says why they were
   * withheld. */
  async changes(params: CoachChangesParams): Promise<CoachChangesPage> {
    const fetch = async (query: CoachChangesParams): Promise<CoachChangesPage> => {
      const raw = await this.client.request<CoachChangePage>(
        "GET",
        "/v1/coaches/changes",
        { query: { ...query } },
      );
      return new CoachChangesPage(raw, (cursor) => fetch({ ...query, cursor }));
    };
    return fetch(params);
  }
}
