import {
  IChannelStrategy,
  ProvisionResult,
  VerificationResult,
  SendMessageInput,
  SendResult,
  InboundPayload,
  InboundResult,
} from "../core/IChannelStrategy";
import { IChannelConfig, Channel } from "@shared/models/Channel";
import { Conversation, Message } from "@shared/models";
import logger from "@shared/core/logger";
import { Types } from "mongoose";
import appConfig from "@shared/infra/config";
import { createHmac, timingSafeEqual } from "crypto";

/**
 * Concrete Strategy for the Instagram DM channel.
 * Uses the Instagram Graph API to send replies and receives messages via webhook.
 */
export class InstagramDmChannelStrategy implements IChannelStrategy {
  readonly type = "instagram_dm" as const;

  async provision(channelId: string, config: IChannelConfig): Promise<ProvisionResult> {
    const cfg = config.instagram_dm;
    if (!cfg?.instagramAccountId || !cfg?.pageAccessToken || !cfg?.pageId) {
      return {
        success: false,
        updatedConfig: config,
        error: "Missing Instagram Account ID, Page ID, or Page Access Token",
      };
    }

    try {
      // Validate the token by fetching the Instagram Business account
      const graphVersion = appConfig.leadSources?.instagram?.graphApiVersion || "v26.0";
      const validateRes = await fetch(
        `https://graph.facebook.com/${graphVersion}/${cfg.instagramAccountId}?fields=id,username&access_token=${cfg.pageAccessToken}`,
      );

      if (!validateRes.ok) {
        throw new Error(`Instagram Graph API returned status ${validateRes.status}`);
      }

      const validateData = await validateRes.json() as any;
      if (validateData.error) {
        throw new Error(validateData.error.message || "Invalid Instagram token");
      }

      const username = validateData.username || cfg.username || "Instagram";

      const webhookUrl = `${appConfig.app.webhookBaseUrl}/api/v1/channels/instagram-dm/inbound/${channelId}`;
      logger.info("[InstagramDmChannelStrategy] Webhook URL", { webhookUrl });

      const updatedConfig: IChannelConfig = {
        ...config,
        instagram_dm: {
          ...cfg,
          username,
          verificationStatus: "verified",
        },
      };

      return { success: true, updatedConfig };
    } catch (err: any) {
      logger.error("[InstagramDmChannelStrategy] Provision failed", {
        channelId,
        error: err?.message,
      });
      return {
        success: false,
        updatedConfig: config,
        error: err?.message || "Failed to verify Instagram account.",
      };
    }
  }

  async checkVerification(
    _channelId: string,
    config: IChannelConfig,
  ): Promise<VerificationResult> {
    const cfg = config.instagram_dm;
    if (!cfg?.pageAccessToken || !cfg?.instagramAccountId) {
      return {
        success: false,
        status: "failed",
        error: "Instagram DM not configured. Page Access Token or Account ID missing.",
      };
    }
    return {
      success: true,
      status: "verified",
      updatedConfig: { instagram_dm: { ...cfg, verificationStatus: "verified" } },
    };
  }

  async send(input: SendMessageInput): Promise<SendResult> {
    const cfg = input.channelConfig.instagram_dm;
    if (!cfg?.pageAccessToken) {
      return { success: false, error: "No Instagram DM configuration found on channel" };
    }

    try {
      const res = await fetch(
        `https://graph.facebook.com/v26.0/me/messages?access_token=${cfg.pageAccessToken}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            recipient: { id: input.to },
            message: { text: input.body },
          }),
        },
      );

      if (!res.ok) {
        throw new Error(`Instagram DM send failed: status ${res.status}`);
      }

      const data = await res.json() as any;
      if (data.error) {
        throw new Error(data.error.message || "Failed to send message via Instagram DM");
      }

      return { success: true, messageId: data.message_id?.toString() };
    } catch (err: any) {
      logger.error("[InstagramDmChannelStrategy] Send failed", { error: err?.message });
      return { success: false, error: err?.message || "Failed to send Instagram DM message" };
    }
  }

  async handleInbound(payload: InboundPayload): Promise<InboundResult> {
    try {
      const data = payload.raw as any;
      if (!data.entry) {
        return { success: false, error: "Missing entry in Instagram webhook payload" };
      }

      for (const entry of data.entry) {
        // Instagram messages arrive under messaging events
        for (const event of entry.messaging || []) {
          const senderId = event.sender?.id;
          const messageText = event.message?.text || event.postback?.payload || "";
          if (!senderId || !messageText) continue;

          const channel = await Channel.findById(payload.channelId).lean();
          if (!channel) {
            logger.warn("[InstagramDmChannelStrategy] Channel not found", { channelId: payload.channelId });
            continue;
          }

          const organizationId = channel.organizationId;

          let conversation = await Conversation.findOne({
            organizationId,
            sessionId: `instagram_dm-${senderId}`,
            status: { $in: ["open", "pending"] },
            $or: [
              { channel: "instagram_dm_channel", channelId: payload.channelId },
              { "metadata.channel": "instagram_dm_channel", "metadata.channelId": payload.channelId },
            ],
          });

          if (!conversation) {
            const systemId = new Types.ObjectId("000000000000000000000000");
            conversation = await Conversation.create({
              organizationId,
              participants: [],
              subject: `Instagram DM with ${channel?.config.instagram_dm?.username || senderId}`,
              status: "open",
              priority: "medium",
              createdBy: systemId,
              tags: ["instagram_dm"],
              channel: "instagram_dm_channel",
              channelId: payload.channelId,
              metadata: { senderId },
              sessionId: `instagram_dm-${senderId}`,
            });
          }

          await Message.create({
            conversationId: conversation._id,
            organizationId,
            senderId,
            type: "text",
            content: messageText,
            metadata: { source: "instagram_dm_channel", channelId: payload.channelId },
          });
        }
      }

      return { success: true };
    } catch (err: any) {
      logger.error("[InstagramDmChannelStrategy] handleInbound failed", {
        channelId: payload.channelId,
        error: err?.message,
      });
      return { success: false, error: err?.message || "Failed to process inbound Instagram message" };
    }
  }

  async deprovision(_channelId: string, _config: IChannelConfig): Promise<void> {
    // Instagram webhooks are managed at the app level; nothing to delete per-channel.
  }
}

// Verifies the X-Hub-Signature for incoming Instagram webhook requests.
export function verifyInstagramDmSignature(
  rawBody: string | Buffer,
  signature: string | undefined,
  appSecret: string,
): boolean {
  if (!signature || !rawBody || !signature.startsWith("sha256=")) return false;
  const expected = `sha256=${createHmac("sha256", appSecret)
    .update(rawBody)
    .digest("hex")}`;
  const received = Buffer.from(signature);
  const expectedBuffer = Buffer.from(expected);
  return (
    received.length === expectedBuffer.length && timingSafeEqual(received, expectedBuffer)
  );
}
