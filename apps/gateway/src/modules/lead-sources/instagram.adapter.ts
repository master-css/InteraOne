import config from "@shared/infra/config";
import type {
  InstagramBusinessAccount,
  InstagramComment,
} from "./lead-sources.types";

type GraphErrorPayload = {
  error?: { message?: string; type?: string; code?: number };
};

// Wraps Instagram Graph API operations used by the Instagram Business integration.
export class InstagramAdapter {
  private readonly baseUrl: string;

  // Initializes the adapter with the configured Meta Graph API base URL.
  constructor() {
    this.baseUrl = `https://graph.facebook.com/${config.leadSources.instagram.graphApiVersion}`;
  }

  // Builds the Meta OAuth authorization URL with Instagram permissions.
  getAuthorizationUrl(state: string): string {
    const appId = this.requireConfig("appId");
    const params = new URLSearchParams({
      client_id: appId,
      redirect_uri: this.callbackUrl,
      state,
      response_type: "code",
      auth_type: "rerequest",
      scope: config.leadSources.instagram.oauthScopes.join(","),
    });
    return `https://www.facebook.com/${config.leadSources.instagram.graphApiVersion}/dialog/oauth?${params}`;
  }

  // Exchanges an OAuth code for a long-lived Meta user access token.
  async exchangeCodeForLongLivedToken(code: string): Promise<{
    accessToken: string;
    expiresIn?: number;
  }> {
    const appId = this.requireConfig("appId");
    const appSecret = this.requireConfig("appSecret");
    const shortToken = await this.graphGet<{
      access_token: string;
      expires_in?: number;
    }>("/oauth/access_token", {
      client_id: appId,
      client_secret: appSecret,
      redirect_uri: this.callbackUrl,
      code,
    });

    const longToken = await this.graphGet<{
      access_token: string;
      expires_in?: number;
    }>("/oauth/access_token", {
      grant_type: "fb_exchange_token",
      client_id: appId,
      client_secret: appSecret,
      fb_exchange_token: shortToken.access_token,
    });

    return {
      accessToken: longToken.access_token,
      expiresIn: longToken.expires_in,
    };
  }

  // Lists Facebook Pages that have a linked Instagram Business account.
  async listInstagramBusinessAccounts(
    userAccessToken: string,
  ): Promise<InstagramBusinessAccount[]> {
    type AccountsResponse = {
      data?: Array<{
        id: string;
        name: string;
        access_token: string;
        instagram_business_account?: {
          id: string;
        };
      }>;
      paging?: { cursors?: { after?: string }; next?: string };
    };

    const pages: NonNullable<AccountsResponse["data"]> = [];
    let after: string | undefined;
    do {
      const result: AccountsResponse = await this.graphGet<AccountsResponse>(
        "/me/accounts",
        {
          fields: "id,name,access_token,instagram_business_account",
          limit: "100",
          access_token: userAccessToken,
          ...(after ? { after } : {}),
        },
      );
      pages.push(...(result.data || []));
      after = result.paging?.next ? result.paging.cursors?.after : undefined;
    } while (after);

    const accounts: InstagramBusinessAccount[] = [];
    for (const page of pages) {
      const igAccount = page.instagram_business_account;
      if (!igAccount?.id) continue;

      try {
        const accountInfo = await this.graphGet<{
          id: string;
          username: string;
          name?: string;
          profile_picture_url?: string;
        }>(`/${igAccount.id}`, {
          fields: "id,username,name,profile_picture_url",
          access_token: page.access_token,
        });
        accounts.push({
          id: accountInfo.id,
          username: accountInfo.username,
          name: accountInfo.name,
          profilePictureUrl: accountInfo.profile_picture_url,
          accessToken: page.access_token,
          pageId: page.id,
        });
      } catch {
        // Skip accounts we cannot read
      }
    }

    return accounts;
  }

  // Lists recent Instagram media for a connected Business account.
  async listMedia(
    instagramAccountId: string,
    pageAccessToken: string,
  ): Promise<{ id: string }[]> {
    const result = await this.graphGet<{ data?: Array<{ id: string }> }>(
      `/${instagramAccountId}/media`,
      {
        fields: "id",
        limit: "25",
        access_token: pageAccessToken,
      },
    );
    return result.data || [];
  }

  // Subscribes an Instagram Business account to webhook events via its Page.
  async subscribePage(
    pageId: string,
    pageAccessToken: string,
  ): Promise<void> {
    await this.graphPost(`/${pageId}/subscribed_apps`, pageAccessToken, {
      subscribed_fields: "instagram_messages,instagram_comments",
    });
  }

  // Removes the webhook subscription from a linked Facebook Page.
  async unsubscribePage(
    pageId: string,
    pageAccessToken: string,
  ): Promise<void> {
    await this.graphDelete(`/${pageId}/subscribed_apps`, pageAccessToken);
  }

  // Replies to an Instagram comment on behalf of the connected account.
  async replyToComment(
    commentId: string,
    message: string,
    pageAccessToken: string,
  ): Promise<void> {
    await this.graphPost(`/${commentId}/replies`, pageAccessToken, {
      message,
    });
  }

  // Lists recent comments on an Instagram media object.
  async listComments(
    mediaId: string,
    pageAccessToken: string,
  ): Promise<InstagramComment[]> {
    const result = await this.graphGet<{ data?: InstagramComment[] }>(
      `/${mediaId}/comments`,
      {
        fields: "id,text,created_time,from",
        limit: "100",
        access_token: pageAccessToken,
      },
    );
    return result.data || [];
  }

  // Resolves the configured Instagram OAuth callback URL with a safe API fallback.
  private get callbackUrl(): string {
    return (
      config.leadSources.instagram.redirectUri ||
      `${config.app.apiUrl}/api/v1/lead-sources/instagram/callback`
    );
  }

  // Returns a required Meta configuration value or throws a setup error.
  private requireConfig(key: "appId" | "appSecret"): string {
    const value = config.leadSources.instagram[key];
    if (!value)
      throw new Error(
        `META_${key === "appId" ? "APP_ID" : "APP_SECRET"} is required`,
      );
    return value;
  }

  private async graphGet<T>(
    path: string,
    query: Record<string, string>,
  ): Promise<T> {
    const response = await fetch(
      `${this.baseUrl}${path}?${new URLSearchParams(query)}`,
    );
    return this.parseResponse<T>(response);
  }

  private async graphPost(
    path: string,
    accessToken: string,
    body: Record<string, string>,
  ): Promise<void> {
    const response = await fetch(`${this.baseUrl}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ ...body, access_token: accessToken }),
    });
    await this.parseResponse(response);
  }

  private async graphDelete(path: string, accessToken: string): Promise<void> {
    const response = await fetch(
      `${this.baseUrl}${path}?${new URLSearchParams({ access_token: accessToken })}`,
      { method: "DELETE" },
    );
    await this.parseResponse(response);
  }

  private async parseResponse<T = unknown>(response: Response): Promise<T> {
    const payload = (await response.json().catch(() => ({}))) as T &
      GraphErrorPayload;
    if (!response.ok || payload.error) {
      throw new Error(
        payload.error?.message ||
          `Instagram Graph API request failed with status ${response.status}`,
      );
    }
    return payload;
  }
}

// Encapsulates all direct communication with Instagram's Graph APIs.
