// Reference data: sports, divisions, conferences, filter catalog, coverage.

import type { Magisterial } from "../client.js";
import type {
  EligibilityRulesResponse,
  FilterCatalogResponse,
  SportListResponse,
  StringListResponse,
} from "../types.js";

export class Reference {
  constructor(private client: Magisterial) {}

  /** Supported sports and the genders each carries. */
  sports(): Promise<SportListResponse> {
    return this.client.get("/v1/sports");
  }

  /** Every public division value, e.g. D1, D1-FBS, NAIA, NJCAA-D1. With
   * `sport` (and optionally `gender`), only the divisions valid for it. */
  divisions(params: { sport?: string; gender?: string } = {}): Promise<StringListResponse> {
    return this.client.get("/v1/divisions", params);
  }

  /** Conferences present in one sport/division scope; `q` is a
   * case-insensitive name contains. */
  conferences(params: {
    sport: string;
    division: string;
    gender?: string;
    q?: string;
  }): Promise<StringListResponse> {
    return this.client.get("/v1/conferences", params);
  }

  /** Regions present in one sport/division scope (e.g. NJCAA regions). */
  regions(params: {
    sport: string;
    division: string;
    gender?: string;
  }): Promise<StringListResponse> {
    return this.client.get("/v1/regions", params);
  }

  /** The eligibility rules behind roster `eligibility` readings, by
   * association. */
  eligibilityRules(): Promise<EligibilityRulesResponse> {
    return this.client.get("/v1/eligibility/rules");
  }

  /** Data-coverage matrix: per sport/division/season counts. `sport` and
   * `division` (comma-separated for any of) and `gender` narrow it. */
  coverage(
    params: { sport?: string; gender?: string; division?: string } = {},
  ): Promise<Record<string, unknown>> {
    return this.client.get("/v1/coverage", params);
  }

  /** Queryable/sortable fields per sport (feeds players.search sortBy and
   * alert filter DSLs). Each field lists the operators `search_ops` and
   * `alert_ops` accept. `gender` defaults to 'men' for a sport with both, so
   * pass 'women' for the women's side. */
  filterCatalog(
    params: { sport?: string; gender?: string } = {},
  ): Promise<FilterCatalogResponse> {
    return this.client.get("/v1/filters/catalog", params);
  }
}
