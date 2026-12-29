// Teams: list, profile, roster.

import type { Magisterial } from "../client.js";
import { Page, pageFromRaw } from "../pagination.js";
import type {
  FreshnessInfo,
  RosterEntry,
  RosterPage,
  TeamCoachesResponse,
  TeamDetail,
  TeamPage,
  TeamPostseasonResponse,
  TeamRankingsResponse,
  TeamSummary,
} from "../types.js";
import type { RecordScopeParams, ScopeParams } from "./players.js";

export interface TeamListParams extends ScopeParams {
  /** Whole name/alias identity discovery; candidates appear on page.schoolResolutions. */
  school?: string;
  school_id?: string;
  id?: string;
  /** Literal exact name; q is a literal contains filter. */
  name?: string;
  q?: string;
  conference?: string;
  /** Exclude these conferences (comma-separated). */
  conference_not?: string;
  /** 'Public', 'Private nonprofit' or 'Private for-profit'. Comma-separated for any of. */
  control?: string;
  /** Filter to the school with this federal IPEDS UNITID. */
  ipeds_unitid?: number;
  /** An association's region, e.g. 'NJCAA Region IV'. */
  region?: string;
  /** Exclude these regions (comma-separated). */
  region_not?: string;
  /** ISO 3166-1 alpha-2 country of the school: 'US' (territories included) or 'CA'. Comma-separated for any of. */
  country?: string;
  /** Exclude these countries (comma-separated). */
  country_not?: string;
  /** The school's US state, DC or territory (USPS) or Canadian province code. Comma-separated for any of. */
  state?: string;
  /** Exclude these states or provinces (comma-separated). */
  state_not?: string;
  /** City of the school. Comma-separated for any of. */
  city?: string;
  /** 'active' (programs that currently compete), 'discontinued' or 'all' (the default). */
  status?: "active" | "discontinued" | "all";
  /** ISO 8601 timestamp; only teams whose roster `freshness.changed_at` is
   * at/after it. Pass the time of your last sync. */
  roster_changed_since?: string;
  /** ISO 8601 timestamp; only teams whose coaching staff
   * `freshness.changed_at` is at/after it. */
  coaches_changed_since?: string;
  limit?: number;
  cursor?: string;
}

export interface RosterParams extends RecordScopeParams {
  season?: string;
  /** The season's class reading: 'FR', 'SO', 'JR', 'SR' or 'GR'
   * (`class_standing.level`). Comma-separated for any of. */
  class_level?: string;
  /** Exclude these class levels (comma-separated). */
  class_level_not?: string;
  /** true: the class carries a published redshirt marker; false: a readable
   * class without one. */
  class_redshirt?: boolean;
  /** At least this many seasons of eligibility left after the reading's
   * season (`eligibility.seasons_remaining`). */
  seasons_remaining_min?: number;
  /** 'high', 'medium' or 'low' (`eligibility.confidence`). */
  eligibility_confidence?: string;
  /** Case-insensitive player name contains. */
  q?: string;
  /** Position as the filter catalog lists it; matches every roster spelling.
   * Comma-separated for any of. */
  position?: string;
  position_not?: string;
  /** 'Freshman', 'Sophomore', 'Junior' or 'Senior / Graduate'. Comma-separated for any of. */
  class_year?: string;
  class_year_not?: string;
  /** Jersey number as published, e.g. '7' or '00'. */
  jersey_number?: string;
  /** Home state or province, as a name or a postal code ('Ohio' or 'OH'). */
  home_state?: string;
  home_country?: string;
  /** true: only athletes who claimed their profile; false: only unclaimed. */
  is_verified?: boolean;
  /** 'roster' or 'box_score'. Comma-separated for any of. */
  membership_source?: string;
  /** true: everyone who was on the team at any point of the season. Without
   * it, the current roster holds only the athletes its source lists now. */
  include_departed?: boolean;
  limit?: number;
  cursor?: string;
}

export interface TeamCoachesParams extends RecordScopeParams {
  /** Defaults to the most recent season on record. */
  season?: string;
  /** Case-insensitive coach name contains. */
  q?: string;
  /** Case-insensitive title contains, e.g. 'assistant' or 'goalkeeper'. */
  role?: string;
  /** true: head coaches only; false: the rest of the staff. */
  is_head_coach?: boolean;
  /** Comma-separated staff kinds: coach, program_staff, support_staff,
   * not_staff, unclassified, unknown. 'coach' returns coaches only; without
   * it the whole staff page comes back. */
  staff_category?: string;
  /** Enterprise: the player id of a managed athlete who has authorized your
   * account (see `coaches()`). */
  on_behalf_of?: number;
  /** Coaches per page. Omit it to read the whole staff in one response. */
  limit?: number;
  /** `next_cursor` of the previous response, with `limit`. */
  cursor?: string;
}

/** Scope for the team-season endpoints. */
export interface TeamSeasonScopeParams extends RecordScopeParams {
  /** Team season, e.g. '2025'. Comma-separated for any of. */
  season?: string;
}

export interface TeamPostseasonParams extends TeamSeasonScopeParams {
  /** 'national_tournament', 'bowl_game', 'conference_regular_season' or
   * 'conference_tournament'. Comma-separated for any of. */
  kind?: string;
}

export interface TeamRankingsParams extends TeamSeasonScopeParams {
  /** Ranking system, e.g. 'RPI', 'Coaches Poll', 'ITA', 'Clippd' or
   * 'USCHO Poll'. Comma-separated for any of. */
  ranking_system?: string;
}

/** One page of `teams.roster()`. Besides the entries it says what the listing
 * is. */
export class TeamRosterPage extends Page<RosterEntry> {
  /** `season` as the sport reads it, e.g. '2026-27' for basketball. */
  seasonLabel: string | null;
  /** Why the page is populated or empty, e.g. 'held' or 'not_collected'. */
  coverage: string | null;
  freshness: FreshnessInfo | null;
  /** 'listed': the athletes the roster source lists now. 'season': everyone on
   * the team at any point of the season. */
  basis: string | null;
  /** The season of the team's current roster. */
  latestSeason: string | null;
  latestSeasonCount: number | null;
  /** Athletes the source lists whose identity is not settled yet. */
  unidentifiedCount: number | null;
  /** When the listing behind the current roster was read in full. */
  listedAt: string | null;

  constructor(raw: RosterPage, fetchNext: (cursor: string) => Promise<TeamRosterPage>) {
    super(
      raw.data ?? [],
      raw.next_cursor ?? null,
      raw.has_more ?? false,
      fetchNext,
      raw.season ?? null,
      null,
      [],
      raw.program_status ?? null,
    );
    this.seasonLabel = raw.season_label ?? null;
    this.coverage = raw.coverage ?? null;
    this.freshness = raw.freshness ?? null;
    this.basis = raw.basis ?? null;
    this.latestSeason = raw.latest_season ?? null;
    this.latestSeasonCount = raw.latest_season_count ?? null;
    this.unidentifiedCount = raw.unidentified_count ?? null;
    this.listedAt = raw.listed_at ?? null;
  }
}

export class Teams {
  constructor(private client: Magisterial) {}

  /** Teams in a sport/division scope, alphabetical. */
  async list(params: TeamListParams): Promise<Page<TeamSummary>> {
    const fetch = async (query: TeamListParams): Promise<Page<TeamSummary>> => {
      const raw = await this.client.request<TeamPage>("GET", "/v1/teams", {
        query: { ...query },
      });
      return pageFromRaw(raw, (cursor) => fetch({ ...query, cursor }));
    };
    return fetch(params);
  }

  /** One team plus its per-season records. */
  get(teamId: number, params: RecordScopeParams = {}): Promise<TeamDetail> {
    return this.client.get(`/v1/teams/${teamId}`, { ...params });
  }

  /** A team's roster for a season (identity fields only). The current roster
   * holds only the athletes its source lists now; pass `include_departed` for
   * everyone who was on the team at any point of the season. */
  async roster(teamId: number, params: RosterParams = {}): Promise<TeamRosterPage> {
    const fetch = async (query: RosterParams): Promise<TeamRosterPage> => {
      const raw = await this.client.request<RosterPage>(
        "GET",
        `/v1/teams/${teamId}/roster`,
        { query: { ...query } },
      );
      return new TeamRosterPage(raw, (cursor) => fetch({ ...query, cursor }));
    };
    return fetch(params);
  }

  /** A team's coaching staff for a season (defaults to the most recent
   * season on record). `on_behalf_of` (Enterprise): the player id of a
   * managed athlete who has authorized your account — contact fields are
   * then evaluated against that athlete's verified claim, audited, and
   * billed at the delegated coach-contact rate. */
  coaches(teamId: number, params: TeamCoachesParams = {}): Promise<TeamCoachesResponse> {
    return this.client.get(`/v1/teams/${teamId}/coaches`, { ...params });
  }

  /** A team's postseason history: tournaments, bowls, conference finishes. */
  postseason(
    teamId: number,
    params: TeamPostseasonParams = {},
  ): Promise<TeamPostseasonResponse> {
    return this.client.get(`/v1/teams/${teamId}/postseason`, { ...params });
  }

  /** A team's rankings and polls by season. */
  rankings(
    teamId: number,
    params: TeamRankingsParams = {},
  ): Promise<TeamRankingsResponse> {
    return this.client.get(`/v1/teams/${teamId}/rankings`, { ...params });
  }
}
