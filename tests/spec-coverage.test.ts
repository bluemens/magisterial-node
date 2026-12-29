// Every operation in the vendored openapi.json has an SDK method, every query
// parameter and request-body field is a key of that method's params type
// (checked by `npm run typecheck`), and every one reaches the wire under its
// spec name (checked at run time below).
//
// `scripts/sync-types.sh` refreshes openapi.json and src/generated/api.ts, so
// a /v1 change that adds an operation or a parameter fails here until the SDK
// takes it.

import { readFileSync } from "node:fs";

import { describe, expect, it, vi } from "vitest";

import { Magisterial } from "../src/client.js";
import type { operations } from "../src/generated/api.js";

// Most resources pass their params through under the spec's own names;
// `camel` resources take camelCase keys and map them to the wire names.
type Style = "snake" | "camel";

const METHODS = {
  create_alert: ["alerts", "create", "snake"],
  create_export: ["exports", "create", "snake"],
  create_managed_athlete: ["athletes", "create", "snake"],
  create_query: ["query", "create", "snake"],
  create_sandbox_event: ["sandbox", "createEvent", "snake"],
  create_webhook_endpoint: ["webhookEndpoints", "create", "snake"],
  delete_alert: ["alerts", "delete", "snake"],
  delete_webhook_endpoint: ["webhookEndpoints", "delete", "snake"],
  get_coach: ["coaches", "get", "snake"],
  get_commitment: ["commitments", "get", "snake"],
  get_coverage: ["reference", "coverage", "snake"],
  get_eligibility_rules: ["reference", "eligibilityRules", "snake"],
  get_event: ["events", "get", "snake"],
  get_export: ["exports", "get", "snake"],
  get_filter_catalog: ["reference", "filterCatalog", "snake"],
  get_game: ["games", "get", "snake"],
  get_game_completeness: ["reference", "gameCompleteness", "snake"],
  get_golf_tournament: ["golf", "getTournament", "snake"],
  get_high_school: ["highSchools", "get", "snake"],
  get_managed_athlete: ["athletes", "get", "snake"],
  get_person: ["persons", "get", "snake"],
  get_player: ["players", "get", "snake"],
  get_player_seasons: ["players", "seasons", "snake"],
  get_player_times: ["players", "times", "snake"],
  get_query_run: ["query", "get", "snake"],
  get_ranking: ["rankings", "get", "snake"],
  get_school: ["schools", "get", "snake"],
  get_swim_meet: ["swim", "getMeet", "snake"],
  get_team: ["teams", "get", "snake"],
  get_team_coaches: ["teams", "coaches", "snake"],
  get_team_postseason: ["teams", "postseason", "snake"],
  get_team_rankings: ["teams", "rankings", "snake"],
  get_team_roster: ["teams", "roster", "snake"],
  get_webhook_endpoint: ["webhookEndpoints", "get", "snake"],
  list_alert_matches: ["alerts", "matches", "snake"],
  list_alerts: ["alerts", "list", "snake"],
  list_coach_changes: ["coaches", "changes", "snake"],
  list_commitment_changes: ["commitments", "changes", "snake"],
  list_commitment_sources: ["commitments", "sources", "snake"],
  list_commitments: ["commitments", "list", "snake"],
  list_conferences: ["reference", "conferences", "snake"],
  list_divisions: ["reference", "divisions", "snake"],
  list_events: ["events", "list", "snake"],
  list_exports: ["exports", "list", "snake"],
  list_games: ["games", "list", "snake"],
  list_golf_ratings: ["golf", "listRatings", "snake"],
  list_golf_tournaments: ["golf", "listTournaments", "snake"],
  list_high_schools: ["highSchools", "list", "snake"],
  list_ita_ranking_releases: ["tennis", "listItaRankingReleases", "snake"],
  list_ita_rankings: ["tennis", "listItaRankings", "snake"],
  list_managed_athlete_access: ["athletes", "listAccess", "snake"],
  list_managed_athletes: ["athletes", "list", "snake"],
  list_movement_changes: ["movements", "changes", "camel"],
  list_movements: ["movements", "list", "camel"],
  list_person_transfers: ["persons", "transfers", "snake"],
  list_portal_supply: ["portalSupply", "list", "snake"],
  list_portal_supply_changes: ["portalSupply", "changes", "snake"],
  list_ranking_releases: ["rankings", "listReleases", "snake"],
  list_regions: ["reference", "regions", "snake"],
  list_schools: ["schools", "list", "camel"],
  list_sports: ["reference", "sports", "snake"],
  list_swim_meet_results: ["swim", "listMeetResults", "snake"],
  list_swim_meets: ["swim", "listMeets", "snake"],
  list_teams: ["teams", "list", "snake"],
  list_tennis_matches: ["tennis", "listMatches", "snake"],
  list_transfers: ["transfers", "list", "snake"],
  list_webhook_deliveries: ["webhookEndpoints", "listDeliveries", "snake"],
  list_webhook_endpoints: ["webhookEndpoints", "list", "snake"],
  replay_webhook_endpoint: ["webhookEndpoints", "replay", "snake"],
  resend_managed_athlete_invite: ["athletes", "resendInvite", "snake"],
  resolve_school: ["schools", "resolve", "snake"],
  revoke_managed_athlete: ["athletes", "revoke", "snake"],
  rotate_webhook_endpoint_secret: ["webhookEndpoints", "rotateSecret", "snake"],
  score_recruit_fit: ["recruitFit", "score", "snake"],
  search_players: ["players", "search", "snake"],
  test_webhook_endpoint: ["webhookEndpoints", "test", "snake"],
  update_webhook_endpoint: ["webhookEndpoints", "update", "snake"],
} as const satisfies Record<keyof operations, readonly [keyof Magisterial, string, Style]>;

// ---- compile time: every spec key is a key of the method's params type ----

type Camel<S extends string> = S extends `${infer H}_${infer T}`
  ? `${H}${Capitalize<Camel<T>>}`
  : S;
type KeysOfUnion<T> = T extends unknown ? keyof T : never;
type QueryKeys<K extends keyof operations> =
  NonNullable<operations[K]["parameters"]["query"]> extends infer Q
    ? [Q] extends [never]
      ? never
      : keyof Q
    : never;
type BodyKeys<K extends keyof operations> =
  NonNullable<operations[K]["requestBody"]> extends {
    content: { "application/json": infer B };
  }
    ? keyof B
    : never;
type MethodOf<K extends keyof typeof METHODS> = Magisterial[(typeof METHODS)[K][0]][(typeof METHODS)[K][1] &
  keyof Magisterial[(typeof METHODS)[K][0]]];
type ArgKeys<F> = F extends (...args: infer A) => unknown
  ? KeysOfUnion<Extract<NonNullable<A[number]>, object>>
  : never;
type Untyped<K extends keyof typeof METHODS> = {
  [P in (QueryKeys<K> | BodyKeys<K>) & string]: (typeof METHODS)[K][2] extends "camel"
    ? Camel<P> extends ArgKeys<MethodOf<K>>
      ? never
      : `${K}: ${P}`
    : P extends ArgKeys<MethodOf<K>>
      ? never
      : `${K}: ${P}`;
}[(QueryKeys<K> | BodyKeys<K>) & string];
type AllUntyped = { [K in keyof typeof METHODS]: Untyped<K> }[keyof typeof METHODS];

// A type error here names each operation parameter the SDK types lack:
// Type '{}' is missing the following properties ...: "list_games: opponent_id".
const untypedParameters: Record<AllUntyped, never> = {};

// ---- compile time: a method requires only what the spec requires ----

type RequiredKeys<T> = T extends unknown
  ? { [P in keyof T]-?: object extends Pick<T, P> ? never : P }[keyof T]
  : never;
type SpecRequired<K extends keyof operations> =
  | (NonNullable<operations[K]["parameters"]["query"]> extends infer Q
      ? [Q] extends [never]
        ? never
        : RequiredKeys<Q>
      : never)
  | (NonNullable<operations[K]["requestBody"]> extends {
      content: { "application/json": infer B };
    }
      ? RequiredKeys<B>
      : never);
type ArgRequired<F> = F extends (...args: infer A) => unknown
  ? RequiredKeys<Extract<NonNullable<A[number]>, object>>
  : never;
type OverRequired<K extends keyof typeof METHODS> =
  Exclude<ArgRequired<MethodOf<K>>, (typeof METHODS)[K][2] extends "camel" ? Camel<SpecRequired<K> & string> : SpecRequired<K>> extends infer X
    ? X extends string
      ? `${K}: ${X}`
      : never
    : never;
type AllOverRequired = { [K in keyof typeof METHODS]: OverRequired<K> }[keyof typeof METHODS];

// A type error here names each parameter the SDK demands and the API does not.
const overRequired: Record<AllOverRequired, never> = {};

// ---- run time: every spec key reaches the request ----

type Schema = { [key: string]: unknown };
type Operation = { parameters?: Array<{ name: string; in: string; schema?: Schema }>; requestBody?: { content: { "application/json": { schema: Schema } } } };

const SPEC = JSON.parse(readFileSync(new URL("../openapi.json", import.meta.url), "utf8")) as {
  paths: Record<string, Record<string, Operation & { operationId?: string }>>;
  components: { schemas: Record<string, Schema> };
};

const OPERATIONS: Record<string, { method: string; path: string; op: Operation }> = {};
for (const [path, item] of Object.entries(SPEC.paths)) {
  for (const [method, op] of Object.entries(item)) {
    if (op && typeof op === "object" && op.operationId) {
      OPERATIONS[op.operationId] = { method: method.toUpperCase(), path, op };
    }
  }
}

function resolve(schema: Schema): Schema {
  let s = schema;
  while (typeof s.$ref === "string") s = SPEC.components.schemas[s.$ref.split("/").pop()!];
  return s;
}

function sample(schema: Schema): unknown {
  const s = resolve(schema);
  if (Array.isArray(s.anyOf)) {
    return sample((s.anyOf as Schema[]).find((b) => b.type !== "null")!);
  }
  if (Array.isArray(s.enum)) return s.enum[0];
  switch (s.type) {
    case "array":
      return [sample((s.items as Schema) ?? {})];
    case "object": {
      const props = (s.properties ?? {}) as Record<string, Schema>;
      return Object.fromEntries(((s.required ?? []) as string[]).map((k) => [k, sample(props[k])]));
    }
    case "integer":
      return 7;
    case "number":
      return 0.5;
    case "boolean":
      return true;
    default:
      return "x";
  }
}

const toCamel = (key: string) => key.replace(/_([a-z])/g, (_, c: string) => c.toUpperCase());

class Sent extends Error {}

describe("spec coverage", () => {
  it("types every operation parameter", () => {
    expect(Object.keys(untypedParameters)).toEqual([]);
  });

  it("requires only what the spec requires", () => {
    expect(Object.keys(overRequired)).toEqual([]);
  });

  it("maps every operation in the spec to a method", () => {
    expect(Object.keys(METHODS).sort()).toEqual(Object.keys(OPERATIONS).sort());
  });

  for (const [operationId, [resource, name, style]] of Object.entries(METHODS)) {
    it(`${operationId} sends every parameter`, async () => {
      const { method, path: template, op } = OPERATIONS[operationId];
      const pathArgs: number[] = [];
      const params: Record<string, unknown> = {};
      const query = new Set<string>();
      const body = new Set<string>();
      let path = template;
      (op.parameters ?? []).forEach((p, i) => {
        if (p.in === "path") {
          pathArgs.push(1000 + i);
          path = path.replace(`{${p.name}}`, String(1000 + i));
        } else if (p.in === "query") {
          params[style === "camel" ? toCamel(p.name) : p.name] = sample(p.schema ?? {});
          query.add(p.name);
        }
      });
      if (op.requestBody) {
        const schema = resolve(op.requestBody.content["application/json"].schema);
        for (const [key, prop] of Object.entries((schema.properties ?? {}) as Record<string, Schema>)) {
          params[style === "camel" ? toCamel(key) : key] = sample(prop);
          body.add(key);
        }
      }

      const seen: Array<{ url: URL; init: RequestInit }> = [];
      const client = new Magisterial({
        apiKey: "mag_test_x",
        maxRetries: 0,
        fetch: (async (url: RequestInfo | URL, init?: RequestInit) => {
          seen.push({ url: new URL(String(url)), init: init ?? {} });
          throw new Sent();
        }) as typeof fetch,
      });
      vi.spyOn(client, "_sleep").mockResolvedValue(undefined);

      const fn = (client[resource] as unknown as Record<string, (...args: unknown[]) => Promise<unknown>>)[name];
      await expect(fn.call(client[resource], ...pathArgs, params)).rejects.toThrow();

      expect(seen).toHaveLength(1);
      const { url, init } = seen[0];
      expect(init.method).toBe(method);
      expect(url.pathname).toBe(path);
      expect([...url.searchParams.keys()].sort()).toEqual([...query].sort());
      const sentBody = init.body ? Object.keys(JSON.parse(String(init.body))) : [];
      expect(sentBody.sort()).toEqual([...body].sort());
    });
  }
});
