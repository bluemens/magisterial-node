// v0.13.0 surface: game shots and exhibition marks, one coach, rankings, the
// event log, webhook endpoints, and record reads without a scope.

import { describe, expect, it, vi } from "vitest";

import { Magisterial, RankingTeamsPage, TeamRosterPage } from "../src/index.js";

interface Seen {
  url: URL;
  init: RequestInit;
}

function make(payloads: unknown[], status = 200) {
  const seen: Seen[] = [];
  const queue = [...payloads];
  const client = new Magisterial({
    apiKey: "mag_test_x",
    fetch: (async (url: RequestInfo | URL, init?: RequestInit) => {
      seen.push({ url: new URL(String(url)), init: init ?? {} });
      const body = queue.length > 1 ? queue.shift() : queue[0];
      return new Response(JSON.stringify(body), { status });
    }) as typeof fetch,
  });
  vi.spyOn(client, "_sleep").mockResolvedValue(undefined);
  return { client, seen };
}

const RELEASE = {
  ranking_system: "NET",
  division: "D1",
  season: "2027",
  ranking_season: "2026-27",
  release_date: "2026-12-28",
  is_final: false,
  team_count: 2,
};

describe("v0.13.0", () => {
  it("reads a basketball game's shots and exhibition marks by id alone", async () => {
    const { client, seen } = make([
      {
        id: 7,
        detail: {
          game: { id: 7, is_exhibition: true, home_is_exhibition: true, away_is_exhibition: false },
          shots: [{ seq: 1, side: "home", made: true, is_three: true, points: 3, distance_ft: 23.5 }],
        },
      },
    ]);
    const game = await client.games.get(7);
    expect(seen[0].url.pathname + seen[0].url.search).toBe("/v1/games/7");
    expect(game.detail?.shots?.[0].is_three).toBe(true);
    expect(game.detail?.game?.home_is_exhibition).toBe(true);
    expect(game.detail?.game?.away_is_exhibition).toBe(false);
  });

  it("reads one coach", async () => {
    const { client, seen } = make([{ coach: { id: 12, name: "Pat Doe" }, career: [] }]);
    const coach = await client.coaches.get(12);
    expect(seen[0].url.pathname).toBe("/v1/coaches/12");
    expect(coach.coach?.name).toBe("Pat Doe");
  });

  it("carries the releases on every ranking page", async () => {
    const { client, seen } = make([
      { data: [], releases: [RELEASE], next_cursor: "c2", has_more: true },
      { data: [], releases: [RELEASE], next_cursor: null, has_more: false },
    ]);
    const first = await client.rankings.get({ sport: "basketball", gender: "men", division: "D1", ranking_system: "NET" });
    expect(first).toBeInstanceOf(RankingTeamsPage);
    const counts: number[] = [];
    for await (const page of first.pages()) counts.push(page.releases[0].team_count);
    expect(counts).toEqual([2, 2]);
    expect(seen[1].url.searchParams.get("cursor")).toBe("c2");
  });

  it("says what a roster page lists", async () => {
    const { client } = make([
      { data: [], season: "2027", season_label: "2026-27", basis: "listed", coverage: "held", latest_season_count: 15, program_status: "active" },
    ]);
    const page = await client.teams.roster(5);
    expect(page).toBeInstanceOf(TeamRosterPage);
    expect([page.basis, page.seasonLabel, page.latestSeasonCount]).toEqual(["listed", "2026-27", 15]);
    expect([page.season, page.programStatus]).toEqual(["2027", "active"]);
  });

  it("lets an event long poll outlast the client timeout and keeps the tail cursor", async () => {
    const event = { seq: 4, id: "evt_4", type: "game.final", created_at: "2026-12-28T00:00:00Z", data: {} };
    const { client, seen } = make([{ data: [event], next_cursor: "tail", has_more: false }]);
    const timeout = vi.spyOn(AbortSignal, "timeout");
    const page = await client.events.list({ after: "abc", types: "game.*", wait: 20 });
    expect(timeout).toHaveBeenLastCalledWith(50_000);
    expect(seen[0].url.searchParams.get("after")).toBe("abc");
    expect(page.nextCursor).toBe("tail");
    const ids: string[] = [];
    for await (const e of page) ids.push(e.id);
    expect(ids).toEqual(["evt_4"]);
    expect(seen).toHaveLength(1);
    timeout.mockRestore();
  });

  it("carries game completeness page fields", async () => {
    const { client } = make([{ data: [], total_rows: 0, pending: ["mens-golf"], not_applicable: [] }]);
    const page = await client.reference.gameCompleteness({ sport: "basketball" });
    expect([page.totalRows, page.pending, page.notApplicable]).toEqual([0, ["mens-golf"], []]);
  });

  it("sends only what a webhook update changes, and null to clear its filters", async () => {
    const { client, seen } = make([{}]);
    await client.webhookEndpoints.update("we_1", { enabled: false });
    await client.webhookEndpoints.update("we_1", { filters: null });
    expect(seen.map((s) => [s.init.method, JSON.parse(String(s.init.body))])).toEqual([
      ["PATCH", { enabled: false }],
      ["PATCH", { filters: null }],
    ]);
  });

  it("does not retry webhook writes", async () => {
    const { client, seen } = make([{}], 503);
    const hooks = client.webhookEndpoints;
    await expect(hooks.create({ url: "https://x.test/h", event_types: ["ping"] })).rejects.toThrow();
    await expect(hooks.update("we_1", { enabled: true })).rejects.toThrow();
    await expect(hooks.replay("we_1", { after: 4 })).rejects.toThrow();
    await expect(hooks.rotateSecret("we_1")).rejects.toThrow();
    await expect(hooks.test("we_1")).rejects.toThrow();
    expect(seen).toHaveLength(5);
  });

  it("no longer has the retired portal feed", () => {
    expect("portal" in make([{}]).client).toBe(false);
  });
});
