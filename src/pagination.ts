import type { SchoolDiscoveryResponse } from "./types.js";

// Cursor pagination. Every list endpoint returns
// {"data": [...], "next_cursor": "...", "has_more": bool}. A Page holds one
// response; `for await (const item of page)` walks EVERY page transparently,
// while `.data` is just the current page's items. `page.pages()` walks every
// page itself, for page-level fields such as a change feed's `checkpoint`.

export class Page<T> implements AsyncIterable<T> {
  data: T[];
  nextCursor: string | null;
  hasMore: boolean;
  season: string | null;
  schoolResolutions: SchoolDiscoveryResponse[];
  /** Set on swim meet results pages: the meet the results belong to. */
  meetId: number | null;
  /** Set on roster pages: 'active', or 'discontinued' when the program
   * stopped competing. */
  programStatus: string | null;
  #fetchNext: (cursor: string) => Promise<Page<T>>;

  constructor(
    data: T[],
    nextCursor: string | null,
    hasMore: boolean,
    fetchNext: (cursor: string) => Promise<Page<T>>,
    season: string | null = null,
    meetId: number | null = null,
    schoolResolutions: SchoolDiscoveryResponse[] = [],
    programStatus: string | null = null,
  ) {
    this.data = data;
    this.nextCursor = nextCursor;
    this.hasMore = hasMore;
    this.season = season;
    this.meetId = meetId;
    this.schoolResolutions = schoolResolutions;
    this.programStatus = programStatus;
    this.#fetchNext = fetchNext;
  }

  async getNextPage(): Promise<Page<T> | null> {
    if (!this.hasMore || !this.nextCursor) return null;
    return this.#fetchNext(this.nextCursor);
  }

  /** Iterate this page and every following page, fetching each as you go. */
  async *pages(): AsyncGenerator<this> {
    let page: this | null = this;
    while (page) {
      yield page;
      page = (await page.getNextPage()) as this | null;
    }
  }

  /** Iterate every item across every page, following cursors automatically. */
  async *[Symbol.asyncIterator](): AsyncIterator<T> {
    for await (const page of this.pages()) {
      yield* page.data;
    }
  }
}

export interface RawPage<T> {
  data: T[];
  next_cursor?: string | null;
  has_more?: boolean;
  season?: string | null;
  meet_id?: number | null;
  school_resolutions?: SchoolDiscoveryResponse[];
  program_status?: string | null;
}

export function pageFromRaw<T>(
  raw: RawPage<T>,
  fetchNext: (cursor: string) => Promise<Page<T>>,
): Page<T> {
  return new Page(
    raw.data ?? [],
    raw.next_cursor ?? null,
    raw.has_more ?? false,
    fetchNext,
    raw.season ?? null,
    raw.meet_id ?? null,
    raw.school_resolutions ?? [],
    raw.program_status ?? null,
  );
}
