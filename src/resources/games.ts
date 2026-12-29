// Games: schedules/results list plus per-game box scores and play-by-play.

import type { Magisterial } from "../client.js";
import { Page, pageFromRaw } from "../pagination.js";
import type { GameFixture, GamePage, GameSummary } from "../types.js";
import type { RecordScopeParams, ScopeParams } from "./players.js";

/** Id filters take one id, or several separated by commas (any of). */
export interface GameListParams extends ScopeParams {
  team_id?: number | string;
  /** With `team_id`: only games against these teams (a head-to-head). */
  opponent_id?: number | string;
  home_team_id?: number | string;
  away_team_id?: number | string;
  /** Only games these teams won. */
  winner_team_id?: number | string;
  season?: string;
  date_from?: string;
  date_to?: string;
  /** ISO date; only games on/after this date. */
  game_date_min?: string;
  /** ISO date; only games on/before this date. */
  game_date_max?: string;
  /** 'scheduled' | 'final' | 'postponed' | 'cancelled' | 'forfeit' */
  status?: string;
  /** Exclude these statuses (comma-separated). */
  status_not?: string;
  /** Only games involving a team from this region, e.g. 'NJCAA Region IV'. */
  region?: string;
  /** Only games involving a team from this conference (that season's membership). */
  conference?: string;
  /** true: both teams share a conference; false: they do not. */
  conference_game?: boolean;
  /** true: neutral-site games only; false: the rest. */
  neutral_site?: boolean;
  /** Case-insensitive venue contains. */
  venue?: string;
  /** Case-insensitive location (city, state) contains. */
  location?: string;
  attendance_min?: number;
  attendance_max?: number;
  home_score_min?: number;
  home_score_max?: number;
  away_score_min?: number;
  away_score_max?: number;
  /** true: only games with a `boxscore_url`; false: only those without. */
  has_boxscore?: boolean;
  sort_by?: "game_date" | "attendance" | "home_score" | "away_score";
  sort_order?: "ascending" | "descending";
  limit?: number;
  cursor?: string;
}

export class Games {
  constructor(private client: Magisterial) {}

  /** Games in a sport/division scope, newest first by default: filter by
   * team, opponent, home/away/winning team, season, dates, status,
   * conference, venue, attendance and scores. `is_exhibition` says whether a
   * game is an exhibition; `home_is_exhibition` and `away_is_exhibition`
   * whether it is one for that side's record. */
  async list(params: GameListParams): Promise<Page<GameFixture>> {
    const fetch = async (query: GameListParams): Promise<Page<GameFixture>> => {
      const raw = await this.client.request<GamePage>("GET", "/v1/games", {
        query: { ...query },
      });
      return pageFromRaw(raw, (cursor) => fetch({ ...query, cursor }));
    };
    return fetch(params);
  }

  /** One game: the fixture, both teams' and every player's box score, play by
   * play, and `shots` (basketball and soccer), where covered. */
  get(gameId: number, params: RecordScopeParams = {}): Promise<GameSummary> {
    return this.client.get(`/v1/games/${gameId}`, { ...params });
  }
}
