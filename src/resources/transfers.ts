// Transfers: every recorded school change, the bulk form of
// persons.transfers(personId).

import type { Magisterial } from "../client.js";
import { Page, pageFromRaw } from "../pagination.js";
import type { TransferFeedRecord, TransferPage } from "../types.js";

export interface TransferListParams {
  /** Full sport path, e.g. 'womens-volleyball'. Comma-separated for any of. */
  sport_path?: string;
  /** Sport, e.g. 'soccer': both genders unless `gender` is given.
   * Comma-separated for any of. */
  sport?: string;
  /** 'men' or 'women': that side of `sport`, or of every sport. */
  gender?: string;
  /** Division of either school, e.g. 'D3' or 'D1,D2'. 'D1' includes
   * football's FBS and FCS. */
  division?: string;
  /** First season at the destination school, e.g. '2026'. Comma-separated for any of. */
  season?: string;
  /** Only transfers recorded at/after this time (`created_at`; Date or ISO
   * 8601 string). Inclusive. */
  since?: string | Date;
  limit?: number;
  cursor?: string;
}

export class Transfers {
  constructor(private client: Magisterial) {}

  /** Every recorded school change across the platform, newest recorded
   * first: one edge per move with both schools' team, school, division and
   * conference, and the `person_id` behind `persons.get`. No scope required.
   * A transfer is not edited once recorded, so poll with `since` (the newest
   * `created_at` you hold) and drop ids you already have. */
  async list(params: TransferListParams = {}): Promise<Page<TransferFeedRecord>> {
    const { since, ...rest } = params;
    const fetch = async (
      query: Omit<TransferListParams, "since"> & { since?: string },
    ): Promise<Page<TransferFeedRecord>> => {
      const raw = await this.client.request<TransferPage>("GET", "/v1/transfers", {
        query: { ...query },
      });
      return pageFromRaw(raw, (cursor) => fetch({ ...query, cursor }));
    };
    return fetch({ ...rest, since: since instanceof Date ? since.toISOString() : since });
  }
}
