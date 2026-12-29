// Rankings: national team ranking releases (RPI, NET, NPI, coaches polls, ITA,
// Clippd, USCHO). One team's ranks over time are teams.rankings().

import type { Magisterial } from "../client.js";
import { Page, pageFromRaw } from "../pagination.js";
import type {
  RankedTeam,
  RankingPage,
  RankingRelease,
  RankingReleasePage,
  RankingReleaseRead,
} from "../types.js";
import type { ScopeParams } from "./players.js";

export interface RankingGetParams extends ScopeParams {
  /** e.g. 'RPI', 'NET', 'NPI', 'Coaches Poll', 'ITA', 'Clippd' or 'USCHO Poll'. */
  ranking_system: string;
  /** Championship year: '2027' is 2026-27 for basketball. Omit for the latest. */
  season?: string;
  /** ISO date of a release. Omit for the latest. */
  release_date?: string;
  limit?: number;
  cursor?: string;
}

export interface RankingReleaseListParams extends ScopeParams {
  /** Comma-separated for any of. Omit for every system. */
  ranking_system?: string;
  /** Comma-separated for any of. */
  season?: string;
  /** true: only each season's final release; false: only those before it. */
  is_final?: boolean;
  limit?: number;
  cursor?: string;
}

/** One page of `rankings.get()`: the ranked teams, and in `releases` the
 * release read in each division. */
export class RankingTeamsPage extends Page<RankedTeam> {
  releases: RankingReleaseRead[];

  constructor(raw: RankingPage, fetchNext: (cursor: string) => Promise<RankingTeamsPage>) {
    super(raw.data ?? [], raw.next_cursor ?? null, raw.has_more ?? false, fetchNext);
    this.releases = raw.releases ?? [];
  }
}

export class Rankings {
  constructor(private client: Magisterial) {}

  /** One release of a national team ranking, in rank order: the latest in each
   * division, a `season`'s latest, or the one of `release_date`.
   * `listReleases` says which systems a sport has. */
  async get(params: RankingGetParams): Promise<RankingTeamsPage> {
    const fetch = async (query: RankingGetParams): Promise<RankingTeamsPage> => {
      const raw = await this.client.request<RankingPage>("GET", "/v1/rankings", {
        query: { ...query },
      });
      return new RankingTeamsPage(raw, (cursor) => fetch({ ...query, cursor }));
    };
    return fetch(params);
  }

  /** The team ranking releases held in scope, newest first. */
  async listReleases(params: RankingReleaseListParams): Promise<Page<RankingRelease>> {
    const fetch = async (query: RankingReleaseListParams): Promise<Page<RankingRelease>> => {
      const raw = await this.client.request<RankingReleasePage>("GET", "/v1/rankings/releases", {
        query: { ...query },
      });
      return pageFromRaw(raw, (cursor) => fetch({ ...query, cursor }));
    };
    return fetch(params);
  }
}
