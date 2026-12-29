// Players: search, profile, season history.

import type { Magisterial } from "../client.js";
import { Page, pageFromRaw, type RawPage } from "../pagination.js";
import type {
  NearPoint,
  NumberRange,
  PlayerDetailOf,
  PlayerSearchPage,
  PlayerSeasonsResponseOf,
  PlayerSummaryOf,
  SwimTime,
  SwimTimesPage,
} from "../types.js";

/** One value, an array of values, or a comma-separated string (any of). */
type OneOrMany = string | string[];

/** The POST /v1/players/search body. Every `*_not` field excludes its values
 * (players with no value for the field are left out too). */
export interface PlayerSearchParams<S extends string = string> {
  sport: S;
  division: string;
  gender?: string;
  /** Every word must appear in the name, in any order, ignoring case, accents
   * and punctuation. A name that matches nobody falls back to close spellings. */
  name?: string;
  /** Only these player ids. */
  player_id?: number[];
  /** Whole school name(s), including punctuation commas. Retain resolved IDs. */
  school?: OneOrMany;
  school_id?: number[];
  team_id?: number[];
  team_name?: OneOrMany;
  team_name_not?: OneOrMany;
  conference?: OneOrMany;
  conference_not?: OneOrMany;
  /** The team's region, e.g. 'NJCAA Region IV' (NJCAA and NCCAA teams). */
  region?: OneOrMany;
  region_not?: OneOrMany;
  position?: OneOrMany;
  position_not?: OneOrMany;
  class_year?: OneOrMany;
  class_year_not?: OneOrMany;
  /** The season's class reading: 'FR', 'SO', 'JR', 'SR' or 'GR'. */
  class_level?: OneOrMany;
  class_level_not?: OneOrMany;
  /** true: the class carries a published redshirt marker; false: a readable
   * class without one. */
  class_redshirt?: boolean;
  height_inches_min?: number;
  height_inches_max?: number;
  hometown?: string;
  /** Only players whose hometown is within `miles` of this point. */
  near?: NearPoint;
  /** Home state or province, as a name or a postal code ('Ohio' or 'OH'). */
  home_state?: OneOrMany;
  home_state_not?: OneOrMany;
  home_country?: OneOrMany;
  home_country_not?: OneOrMany;
  /** High school, exact, as the source printed it. */
  high_school?: OneOrMany;
  high_school_nces_id?: OneOrMany;
  /** Our high-school ids (`client.highSchools.list()`). */
  high_school_id?: number[];
  /** 'high_school', 'college', 'club', 'homeschool', 'not_a_school' or 'unresolved'. */
  high_school_kind?: OneOrMany;
  /** One value is a contains match, an array is exact any-of. */
  major?: OneOrMany;
  /** One value is a contains match, an array is exact any-of. */
  minor?: OneOrMany;
  /** Jersey number as published, e.g. '7' or '00'. */
  jersey_number?: OneOrMany;
  /** Baseball and softball: 'L', 'R' or 'S'. */
  bats?: OneOrMany;
  /** Baseball and softball: 'L' or 'R'. */
  throws?: OneOrMany;
  season?: OneOrMany;
  /** Season-stat ranges keyed by the sport's stat field from
   * `reference.filterCatalog()`, e.g. { g: { min: 10 }, gaa: { max: 1.2 } }.
   * Bounds are inclusive. */
  stats?: Record<string, NumberRange>;
  /** Track & field event code(s), e.g. '400m'; results rank by best mark. */
  track_event?: OneOrMany;
  /** Track & field best-mark ranges per event code, in the event's unit. */
  track_marks?: Record<string, NumberRange>;
  /** 'indoor', 'outdoor' or 'xc'. */
  track_discipline?: OneOrMany;
  /** The academic year's end year ('2027' is 2026-27). */
  track_season?: OneOrMany;
  /** 'swimmer' or 'diver'. */
  swim_discipline?: OneOrMany;
  /** sprint_free, mid_free, distance_free, back, breast, fly, im or diving. */
  swim_event_group?: OneOrMany;
  /** Diving board(s): 1m, 3m, platform. */
  swim_board?: OneOrMany;
  /** Event code(s), e.g. 'SCY-100-FR'; results rank by best time or score. */
  swim_event?: OneOrMany;
  /** Best-mark ranges per event code (seconds for a swim, points for a dive);
   * needs the event in `swim_event`. */
  swim_marks?: Record<string, NumberRange>;
  sort_by?: string;
  sort_order?: "ascending" | "descending";
  limit?: number;
  cursor?: string;
}

export interface ScopeParams<S extends string = string> {
  sport: S;
  division: string;
  gender?: string;
}

/** Scope for reading one record by id. Every field is optional: left out, it
 * is the record's own. Given, a record outside it is a 404 that names the
 * scope it is in. */
export interface RecordScopeParams<S extends string = string> {
  sport?: S;
  division?: string;
  gender?: string;
}

export interface SwimTimesParams extends RecordScopeParams {
  /** Event code(s), e.g. 'SCY-100-FR'. Comma-separated for any of. */
  event?: string;
  /** SCY | SCM | LCM. Comma-separated for any of. */
  course?: string;
  /** Season by championship year: '2027' is 2026-27. */
  season?: string;
  /** true: only the athlete's best swim (or highest dive score) per event. */
  best_only?: boolean;
  limit?: number;
  cursor?: string;
}

export class Players {
  constructor(private client: Magisterial) {}

  /** Search players within a sport/division scope. Sortable stat fields come
   * from `client.reference.filterCatalog()`; they are also the keys of each
   * row's `stats`, which is typed when `sport` is a literal ("soccer").
   * `for await` on the returned page iterates every result across pages. */
  async search<S extends string>(
    params: PlayerSearchParams<S>,
  ): Promise<Page<PlayerSummaryOf<S>>> {
    const fetch = async (body: PlayerSearchParams<S>): Promise<Page<PlayerSummaryOf<S>>> => {
      // POST, but a pure read — safe to retry.
      const raw = await this.client.request<PlayerSearchPage>(
        "POST",
        "/v1/players/search",
        { body, retryable: true },
      );
      // The wire type leaves `stats` an open record; the sport searched says
      // which stat schema its rows follow.
      return pageFromRaw(raw as RawPage<PlayerSummaryOf<S>>, (cursor) =>
        fetch({ ...body, cursor }),
      );
    };
    return fetch(params);
  }

  /** Full profile: identity, `stats_by_season` (newest first), `stats_totals`,
   * accolades, career. */
  get<S extends string = string>(
    playerId: number,
    params: RecordScopeParams<S> = {},
  ): Promise<PlayerDetailOf<S>> {
    return this.client.get(`/v1/players/${playerId}`, { ...params });
  }

  /** Season-by-season stats and accolades only. */
  seasons<S extends string = string>(
    playerId: number,
    params: RecordScopeParams<S> = {},
  ): Promise<PlayerSeasonsResponseOf<S>> {
    return this.client.get(`/v1/players/${playerId}/seasons`, { ...params });
  }

  /** A swimmer's or diver's times (`sport: "swimming-and-diving"`). */
  async times(playerId: number, params: SwimTimesParams = {}): Promise<Page<SwimTime>> {
    const fetch = async (query: SwimTimesParams): Promise<Page<SwimTime>> => {
      const raw = await this.client.request<SwimTimesPage>(
        "GET",
        `/v1/players/${playerId}/times`,
        { query: { ...query } },
      );
      return pageFromRaw(raw, (cursor) => fetch({ ...query, cursor }));
    };
    return fetch(params);
  }
}
