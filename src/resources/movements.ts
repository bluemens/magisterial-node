// Movements: the published roster/coaching movement feed.

import type { Magisterial } from "../client.js";
import { Page, pageFromRaw } from "../pagination.js";
import type {
  MovementChange,
  MovementChangePage,
  MovementEntry,
  MovementPage,
} from "../types.js";

export interface MovementListParams {
  /** 'player' or 'coach'. */
  kind?: string;
  /** Full sport path, e.g. 'womens-volleyball'. */
  sportPath?: string;
  /** ISO datetime; only movements published on/after. */
  since?: string;
  /** Feed tier: 'published' (curated, every plan), 'resolved' (identity
   * resolution finished; Enterprise), or 'observed' (every non-dismissed
   * event including pending ones; Enterprise). Defaults to 'published'. */
  status?: "published" | "resolved" | "observed";
  /** Region of the team, e.g. 'NJCAA Region IV'. */
  region?: string;
  /** Exclude these regions (comma-separated). */
  regionNot?: string;
  /** ISO 3166-1 alpha-2 country of the school: 'US' (territories included) or 'CA'. Comma-separated for any of. */
  country?: string;
  /** Exclude these countries (comma-separated). */
  countryNot?: string;
  /** The school's US state, DC or territory (USPS) or Canadian province code. */
  state?: string;
  /** Exclude these states or provinces (comma-separated). */
  stateNot?: string;
  /** player_added | player_removed | coach_added | coach_removed |
   * title_changed (the resolved and observed tiers also carry
   * roster_rollover and attrs_changed). Comma-separated for any of. */
  eventType?: string;
  /** Sport, e.g. 'soccer': both genders unless `gender` is given. */
  sport?: string;
  /** 'men' or 'women'. */
  gender?: string;
  /** Division of the team, e.g. 'D3' or 'D1,D2'. */
  division?: string;
  /** Season the movement belongs to, e.g. '2026'. */
  season?: string;
  /** Team ids. Comma-separated for any of. */
  teamId?: number | string;
  /** School ids: every program of the school, across sports. */
  schoolId?: number | string;
  /** Federal IPEDS UNITID of the school. */
  ipedsUnitid?: number;
  /** Conference of the team (full name or abbreviation). */
  conference?: string;
  /** Exclude these conferences (comma-separated). */
  conferenceNot?: string;
  /** Resolver outcome, e.g. 'linked_transfer' or 'new_hire'. */
  resolutionStatus?: string;
  /** ISO datetime; only movements at/before this time (same clock as `since`). */
  until?: string;
  limit?: number;
  cursor?: string;
}

export interface MovementChangesParams {
  /** ISO datetime; only changes recorded at/after it (`changed_at`). Omit to
   * read the whole log. */
  since?: string;
  /** 'player' or 'coach'. */
  kind?: string;
  /** Full sport path, e.g. 'womens-volleyball'. */
  sportPath?: string;
  /** Sport, e.g. 'soccer': both genders unless `gender` is given. */
  sport?: string;
  /** 'men' or 'women'. */
  gender?: string;
  /** Division of the team, e.g. 'D3' or 'D1,D2'. */
  division?: string;
  limit?: number;
  cursor?: string;
}

export class Movements {
  constructor(private client: Magisterial) {}

  /** Published roster and coaching-staff movements, newest first.
   * Cross-division; no scope parameters. */
  async list(params: MovementListParams = {}): Promise<Page<MovementEntry>> {
    const fetch = async (
      query: MovementListParams,
    ): Promise<Page<MovementEntry>> => {
      const raw = await this.client.request<MovementPage>(
        "GET",
        "/v1/movements",
        {
          query: {
            kind: query.kind,
            sport_path: query.sportPath,
            since: query.since,
            status: query.status,
            region: query.region,
            region_not: query.regionNot,
            country: query.country,
            country_not: query.countryNot,
            state: query.state,
            state_not: query.stateNot,
            event_type: query.eventType,
            sport: query.sport,
            gender: query.gender,
            division: query.division,
            season: query.season,
            team_id: query.teamId,
            school_id: query.schoolId,
            ipeds_unitid: query.ipedsUnitid,
            conference: query.conference,
            conference_not: query.conferenceNot,
            resolution_status: query.resolutionStatus,
            until: query.until,
            limit: query.limit,
            cursor: query.cursor,
          },
        },
      );
      return pageFromRaw(raw, (cursor) => fetch({ ...query, cursor }));
    };
    return fetch(params);
  }

  /** The movement change log (a movement appearing, being corrected or
   * withdrawn), for incremental sync: pass the time of your last read as
   * `since`. */
  async changes(
    params: MovementChangesParams = {},
  ): Promise<Page<MovementChange>> {
    const fetch = async (
      query: MovementChangesParams,
    ): Promise<Page<MovementChange>> => {
      const raw = await this.client.request<MovementChangePage>(
        "GET",
        "/v1/movements/changes",
        {
          query: {
            since: query.since,
            kind: query.kind,
            sport_path: query.sportPath,
            sport: query.sport,
            gender: query.gender,
            division: query.division,
            limit: query.limit,
            cursor: query.cursor,
          },
        },
      );
      return pageFromRaw(raw, (cursor) => fetch({ ...query, cursor }));
    };
    return fetch(params);
  }
}
