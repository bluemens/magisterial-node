// Webhook endpoints: register, change, test and replay the URLs events are
// delivered to. Creates, tests, replays and secret rotations are never retried
// automatically.

import type { Magisterial } from "../client.js";
import { Page, pageFromRaw } from "../pagination.js";
import type {
  WebhookDeliveryEntry,
  WebhookDeliveryPage,
  WebhookEndpointCreated,
  WebhookEndpointDeleted,
  WebhookEndpointEntry,
  WebhookEndpointList,
  WebhookFilters,
  WebhookReplayResult,
  WebhookSecretRotated,
} from "../types.js";

export interface WebhookEndpointCreateParams {
  /** Must be https and resolve to a public address. */
  url: string;
  event_types: string[];
  description?: string;
  /** Scope events by `sport_paths` and `divisions`. */
  filters?: WebhookFilters;
}

export interface WebhookEndpointUpdateParams {
  url?: string;
  event_types?: string[];
  description?: string;
  /** null clears the scope; left out, it stays. */
  filters?: WebhookFilters | null;
  /** false pauses deliveries; true resumes them. */
  enabled?: boolean;
}

export interface WebhookDeliveryListParams {
  status?: string;
  limit?: number;
  cursor?: string;
}

export interface WebhookReplayParams {
  /** An event's `seq` or a cursor. Omit to start at the oldest event kept. */
  after?: number | string;
  /** Exact types or families. Defaults to every type the endpoint takes. */
  types?: string[];
  /** 1-500, default 100. */
  limit?: number;
}

export class WebhookEndpoints {
  constructor(private client: Magisterial) {}

  /** Your endpoints, newest first. `project_id`: 'all' (default), 'default' for
   * endpoints in no project, or a project's id. */
  list(params: { project_id?: string } = {}): Promise<WebhookEndpointList> {
    return this.client.get("/v1/webhook-endpoints", { ...params });
  }

  /** Register a URL and the event types it receives. The signing secret is
   * returned once, here: store it to verify the `Magisterial-Signature` header
   * of each delivery. */
  create(params: WebhookEndpointCreateParams): Promise<WebhookEndpointCreated> {
    return this.client.request("POST", "/v1/webhook-endpoints", { body: params });
  }

  /** One of your endpoints. */
  get(endpointId: string): Promise<WebhookEndpointEntry> {
    return this.client.get(`/v1/webhook-endpoints/${endpointId}`);
  }

  /** Change an endpoint: only what you pass changes. */
  update(
    endpointId: string,
    params: WebhookEndpointUpdateParams,
  ): Promise<WebhookEndpointEntry> {
    return this.client.request("PATCH", `/v1/webhook-endpoints/${endpointId}`, {
      body: params,
    });
  }

  /** Delete an endpoint, its delivery history and its queued deliveries. */
  delete(endpointId: string): Promise<WebhookEndpointDeleted> {
    return this.client.request("DELETE", `/v1/webhook-endpoints/${endpointId}`);
  }

  /** An endpoint's deliveries, newest first, with their status, attempts and
   * the receiver's response status. */
  async listDeliveries(
    endpointId: string,
    params: WebhookDeliveryListParams = {},
  ): Promise<Page<WebhookDeliveryEntry>> {
    const fetch = async (
      query: WebhookDeliveryListParams,
    ): Promise<Page<WebhookDeliveryEntry>> => {
      const raw = await this.client.request<WebhookDeliveryPage>(
        "GET",
        `/v1/webhook-endpoints/${endpointId}/deliveries`,
        { query: { ...query } },
      );
      return pageFromRaw(raw, (cursor) => fetch({ ...query, cursor }));
    };
    return fetch(params);
  }

  /** Deliver again the logged events after `after` that the endpoint subscribes
   * to, under their original ids. Continue with `next_cursor` while `has_more`
   * is true. Replaying a range twice delivers it twice. */
  replay(endpointId: string, params: WebhookReplayParams = {}): Promise<WebhookReplayResult> {
    return this.client.request("POST", `/v1/webhook-endpoints/${endpointId}/replay`, {
      body: params,
    });
  }

  /** Mint a new signing secret, returned once. The old one stops at once unless
   * `overlap_seconds` keeps it signing beside the new one. */
  rotateSecret(
    endpointId: string,
    params: { overlap_seconds?: 0 | 3600 | 86400 | 604800 } = {},
  ): Promise<WebhookSecretRotated> {
    return this.client.request("POST", `/v1/webhook-endpoints/${endpointId}/rotate-secret`, {
      body: params,
    });
  }

  /** Send a sample event now: 'ping' (the default) or a type the endpoint
   * subscribes to. Returns the queued delivery; read its outcome from
   * `listDeliveries`. */
  test(
    endpointId: string,
    params: { event_type?: string } = {},
  ): Promise<WebhookDeliveryEntry> {
    return this.client.request("POST", `/v1/webhook-endpoints/${endpointId}/test`, {
      body: params,
    });
  }
}
