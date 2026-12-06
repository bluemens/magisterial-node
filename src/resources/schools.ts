// Schools: institutions behind teams, cross-division and cross-sport.

import type { Magisterial } from "../client.js";
import { Page, pageFromRaw } from "../pagination.js";
import type { SchoolDetail, SchoolPage, SchoolSummary, SchoolDiscoveryRequest, SchoolDiscoveryResponse } from "../types.js";

export interface SchoolListParams {
  /** School ids. Comma-separated for any of. */
  id?: number | string;
  /** School slugs. Comma-separated for any of. */
  slug?: string;
  /** Athletics site domain, e.g. 'athletics.cmu.edu'. Comma-separated for any of. */
  athleticsDomain?: string;
  /** Case-insensitive name contains. */
  q?: string;
  /** US state, DC or territory (USPS) or Canadian province code. Comma-separated for any of. */
  state?: string;
  /** Exclude these states or provinces (comma-separated). */
  stateNot?: string;
  /** ISO 3166-1 alpha-2 country of the school: 'US' (territories included) or 'CA'. Comma-separated for any of. */
  country?: string;
  /** Exclude these countries (comma-separated). */
  countryNot?: string;
  /** City of the school. Comma-separated for any of. */
  city?: string;
  /** Exact federal IPEDS UNITID. */
  ipedsUnitid?: number;
  /** 'Public', 'Private nonprofit' or 'Private for-profit' (the school's `control`). */
  control?: string;
  /** As `profile.religious_affiliation` spells it, e.g. 'Roman Catholic'. */
  religiousAffiliation?: string;
  /** Admission rate at least this, 0-1. Leaves out schools with no rate. */
  admissionRateMin?: number;
  /** Admission rate at most this, 0-1 (0.2 = admits at most 20%). */
  admissionRateMax?: number;
  /** Undergraduate enrollment at least this. */
  undergradEnrollmentMin?: number;
  /** Undergraduate enrollment at most this. */
  undergradEnrollmentMax?: number;
  /** Only schools with a program in this region, e.g. 'NJCAA Region IV'. */
  region?: string;
  /** Only schools that field this sport, e.g. 'soccer'. Comma-separated for any of. */
  sport?: string;
  /** 'men' or 'women': the side of `sport` (or of any sport) the school must field. */
  gender?: string;
  /** Only schools with a program in these divisions, e.g. 'D3' or 'D2,D3'. */
  division?: string;
  /** Only schools with a program in this conference (full name or abbreviation). */
  conference?: string;
  limit?: number;
  cursor?: string;
}

export class Schools {
  constructor(private client: Magisterial) {}

  /** Institutions, alphabetical, with the federal IPEDS UNITID where
   * matched and each school's College Scorecard `profile` (admissions,
   * SAT/ACT ranges, enrollment, tuition, net price, outcomes; null where no
   * federal profile is held). Cross-division and cross-sport; no scope
   * parameters required. Look a school up by `ipedsUnitid`, `id`, `slug` or
   * `athleticsDomain` to map your own records onto ours, then fetch its
   * programs with `schools.get(schoolId)`. `sport`, `gender`, `division` and
   * `conference` keep the schools that field a matching program. */
  async list(params: SchoolListParams = {}): Promise<Page<SchoolSummary>> {
    const fetch = async (query: SchoolListParams): Promise<Page<SchoolSummary>> => {
      const raw = await this.client.request<SchoolPage>("GET", "/v1/schools", {
        query: {
          id: query.id,
          slug: query.slug,
          athletics_domain: query.athleticsDomain,
          q: query.q,
          state: query.state,
          state_not: query.stateNot,
          country: query.country,
          country_not: query.countryNot,
          city: query.city,
          ipeds_unitid: query.ipedsUnitid,
          control: query.control,
          religious_affiliation: query.religiousAffiliation,
          admission_rate_min: query.admissionRateMin,
          admission_rate_max: query.admissionRateMax,
          undergrad_enrollment_min: query.undergradEnrollmentMin,
          undergrad_enrollment_max: query.undergradEnrollmentMax,
          region: query.region,
          sport: query.sport,
          gender: query.gender,
          division: query.division,
          conference: query.conference,
          limit: query.limit,
          cursor: query.cursor,
        },
      });
      return pageFromRaw(raw, (cursor) => fetch({ ...query, cursor }));
    };
    return fetch(params);
  }

  /** Discover school identities; choose candidates from conversation context,
   * then retain school/program or high-school/NCES IDs for factual reads. */
  resolve(lookup: SchoolDiscoveryRequest): Promise<SchoolDiscoveryResponse> {
    return this.client.request("POST", "/v1/schools/resolve", { body: lookup, retryable: true });
  }

  /** One institution, its College Scorecard `profile`, and every program it
   * fields across sports and divisions (team ids for the scoped team
   * endpoints). Athletics stats stay behind the sport/division-scoped
   * endpoints. */
  get(schoolId: number): Promise<SchoolDetail> {
    return this.client.get(`/v1/schools/${schoolId}`);
  }
}
