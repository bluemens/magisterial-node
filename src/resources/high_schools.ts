// High schools: the secondary-school registry behind `secondary_school` on
// players and commitments.

import type { Magisterial } from "../client.js";
import { Page, pageFromRaw } from "../pagination.js";
import type { HighSchool, HighSchoolPage } from "../types.js";

export interface HighSchoolListParams {
  /** Case-insensitive name contains. */
  q?: string;
  /** Two-letter US state or Canadian province code. Comma-separated for any of. */
  state?: string;
  /** ISO 3166-1 alpha-2 country code, e.g. 'US' or 'CA'. Comma-separated for any of. */
  country?: string;
  /** NCES ids: the 12-digit NCESSCH of a public school or the PPIN of a
   * private one. Comma-separated for any of. */
  nces_id?: string;
  limit?: number;
  cursor?: string;
}

export class HighSchools {
  constructor(private client: Magisterial) {}

  /** Secondary schools from NCES (public and private US schools) and
   * Statistics Canada, alphabetical; closed schools stay. Map your records
   * onto ours with `nces_id`, or type-ahead with `q` (narrow it with
   * `state`). Pass a school's `id` to `players.search({ high_school_id })` or
   * its `nces_id` to `commitments.list({ high_school_nces_id })`. */
  async list(params: HighSchoolListParams = {}): Promise<Page<HighSchool>> {
    const fetch = async (query: HighSchoolListParams): Promise<Page<HighSchool>> => {
      const raw = await this.client.request<HighSchoolPage>("GET", "/v1/high-schools", {
        query: { ...query },
      });
      return pageFromRaw(raw, (cursor) => fetch({ ...query, cursor }));
    };
    return fetch(params);
  }

  /** One secondary school, open or closed, by our id (`secondary_school.id`). */
  get(highSchoolId: number): Promise<HighSchool> {
    return this.client.get(`/v1/high-schools/${highSchoolId}`);
  }
}
