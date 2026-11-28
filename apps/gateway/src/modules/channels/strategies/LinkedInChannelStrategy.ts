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
 * Concrete Strategy for the LinkedIn channel.
 * Uses LinkedIn Marketing/Conversations API to send replies and receives
 * messages via webhook.
 */
export class LinkedInChannelStrategy implements IChannelStrategy {
  readonly type = "linkedin" as const;

  async provision(channelId: string, config: IChannelConfig): Promise<ProvisionResult> {
    const cfg = config.linkedin;
    if (!cfg?.memberUrn || !cfg?.accessToken || !cfg?.appSecret) {
      return {
        success: false,
        updatedConfig: config,
        error: "Missing LinkedIn Member URN, Access Token, or App Secret",
      };
    }

    try {
      // Validate the access token by fetching the member profile
      const validateRes = await fetch(
        `https://api.linkedin.com/v2/me?projection=(id,localizedFirstName,localizedLastName,profilePicture(displayImage~:playableStreams))`,
        {
          headers: {
            Authorization: `Bearer ${cfg.accessToken}`,
            "X-Restli-Protocol-Version": "2.0.0",
          },
        },
      );

      if (!validateRes.ok) {
        throw new Error(`LinkedIn API returned status ${validateRes.status}`);
      }

      const validateData = await validateRes.json() as any;
      if (validateData.error) {
        throw new Error(validateData.error.message || "Invalid LinkedIn token");
      }

      const memberName = [
        validateData.localizedFirstName,
        validateData.localizedLastName,
      ]
        .filter(Boolean)
        .join(" ") || cfg.memberName || "LinkedIn Member";

      const webhookUrl = `${appConfig.app.webhookBaseUrl}/api/v1/channels/linkedin/inbound/${channelId}`;
      logger.info("[LinkedInChannelStrategy] Webhook URL", { webhookUrl });

      const updatedConfig: IChannelConfig = {
        ...config,
        linkedin: {
          ...cfg,
          memberName,
          verificationStatus: "verified",
        },
      };

      return { success: true, updatedConfig };
    } catch (err: any) {
      logger.error("[LinkedInChannelStrategy] Provision failed", {
        channelId,
        error: err?.message,
      });
      return {
        success: false,
        updatedConfig: config,
        error: err?.message || "Failed to verify LinkedIn account.",
      };
    }
  }

  async checkVerification(
    _channelId: string,
    config: IChannelConfig,
  ): Promise<VerificationResult> {
    const cfg = config.linkedin;
    if (!cfg?.accessToken || !cfg?.memberUrn) {
      return {
        success: false,
        status: "failed",
        error: "LinkedIn not configured. Access Token or Member URN missing.",
      };
    }
    return {
      success: true,
      status: "verified",
      updatedConfig: { linkedin: { ...cfg, verificationStatus: "verified" } },
    };
  }

  async send(input: SendMessageInput): Promise<SendResult> {
    const cfg = input.channelConfig.linkedin;
    if (!cfg?.accessToken) {
      return { success: false, error: "No LinkedIn configuration found on channel" };
    }

    try {
      // LinkedIn Conversations API: send a message to a member
      const res = await fetch(
        `https://api.linkedin.com/v2/messageConversations`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${cfg.accessToken}`,
            "X-Restli-Protocol-Version": "2.0.0",
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            members: [`urn:li:person:${input.to}`],
            subject: "InteraOne Support",
            content: {
              contentEntities: [],
              attachment: {},
              attributes: [],
              text: input.body,
            },
          }),
        },
      );

      if (!res.ok) {
        throw new Error(`LinkedIn send failed: status ${res.status}`);
      }

      const data = await res.json() as any;
      if (data.error) {
        throw new Error(data.error.message || "Failed to send message via LinkedIn");
      }

      return { success: true, messageId: data.id?.toString() };
    } catch (err: any) {
      logger.error("[LinkedInChannelStrategy] Send failed", { error: err?.message });
      return { success: false, error: err?.message || "Failed to send LinkedIn message" };
    }
  }

  async handleInbound(payload: InboundPayload): Promise<InboundResult> {
    try {
      const data = payload.raw as any;
      if (!data.entry) {
        return { success: false, error: "Missing entry in LinkedIn webhook payload" };
      }

      for (const entry of data.entry) {
        // LinkedIn messaging events arrive under messaging or conversation updates
        const events = entry.messaging || entry.conversationUpdates || [];
        for (const event of events) {
          const senderUrn = event.sender?.id || event.senderUrn;
          const messageText = event.message?.text || event.text || event.postback?.payload || "";
          if (!senderUrn || !messageText) continue;

          const channel = await Channel.findById(payload.channelId).lean();
          if (!channel) {
            logger.warn("[LinkedInChannelStrategy] Channel not found", { channelId: payload.channelId });
            continue;
          }

          const organizationId = channel.organizationId;

          let conversation = await Conversation.findOne({
            organizationId,
            sessionId: `linkedin-${senderUrn}`,
            status: { $in: ["open", "pending"] },
            $or: [
              { channel: "linkedin_channel", channelId: payload.channelId },
              { "metadata.channel": "linkedin_channel", "metadata.channelId": payload.channelId },
            ],
          });

          if (!conversation) {
            const systemId = new Types.ObjectId("000000000000000000000000");
            conversation = await Conversation.create({
              organizationId,
              participants: [],
              subject: `LinkedIn Message with ${channel?.config.linkedin?.memberName || senderUrn}`,
              status: "open",
              priority: "medium",
              createdBy: systemId,
              tags: ["linkedin"],
              channel: "linkedin_channel",
              channelId: payload.channelId,
              metadata: { senderUrn },
              sessionId: `linkedin-${senderUrn}`,
            });
          }

          await Message.create({
            conversationId: conversation._id,
            organizationId,
            senderId: senderUrn,
            type: "text",
            content: messageText,
            metadata: { source: "linkedin_channel", channelId: payload.channelId },
          });
        }
      }

      return { success: true };
    } catch (err: any) {
      logger.error("[LinkedInChannelStrategy] handleInbound failed", {
        channelId: payload.channelId,
        error: err?.message,
      });
      return { success: false, error: err?.message || "Failed to process inbound LinkedIn message" };
    }
  }

  async deprovision(_channelId: string, _config: IChannelConfig): Promise<void> {
    // LinkedIn webhooks are managed at the app level; nothing to delete per-channel.
  }
}

// Verifies the X-LinkedIn-Signature for incoming LinkedIn webhook requests.
export function verifyLinkedInSignature(
  rawBody: string | Buffer,
  signature: string | undefined,
  appSecret: string,
): boolean {
  if (!signature || !rawBody) return false;
  const expected = `sha256=${createHmac("sha256", appSecret)
    .update(rawBody)
    .digest("hex")}`;
  const received = Buffer.from(signature);
  const expectedBuffer = Buffer.from(expected);
  return (
    received.length === expectedBuffer.length && timingSafeEqual(received, expectedBuffer)
  );
}
