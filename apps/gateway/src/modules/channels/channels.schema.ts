import Joi from "joi";

const domainPattern = /^[a-zA-Z0-9]([a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(\.[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])+(\.[a-zA-Z]{2,})$/;
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const channelsSchema = {
  createEmailChannel: Joi.object({
    name: Joi.string().min(2).max(100).required(),
    email: Joi.string().pattern(emailPattern).optional().messages({
      "string.pattern.base": "Must be a valid email address",
    }),
    domain: Joi.string().pattern(domainPattern).required().messages({
      "string.pattern.base": "Must be a valid subdomain (e.g. support.acme.com)",
    }),
  }),

  updateEmailChannelAddresses: Joi.object({
    emails: Joi.array().items(Joi.string().pattern(emailPattern)).required().messages({
      "string.pattern.base": "Must be a valid email address",
    }),
  }),

  createWhatsAppChannel: Joi.object({
    name: Joi.string().min(2).max(100).required(),
    phoneNumber: Joi.string().required().messages({
      "string.empty": "WhatsApp phone number is required",
    }),
    accountSid: Joi.string().required().messages({
      "string.empty": "Twilio Account SID is required",
    }),
    authToken: Joi.string().required().messages({
      "string.empty": "Twilio Auth Token is required",
    }),
    messagingServiceSid: Joi.string().allow("").optional(),
  }),

  createTelegramChannel: Joi.object({
    name: Joi.string().min(2).max(100).required(),
    botToken: Joi.string().required().messages({
      "string.empty": "Telegram Bot Token is required",
    }),
  }),

  createFacebookMessengerChannel: Joi.object({
    name: Joi.string().min(2).max(100).required(),
    pageAccessToken: Joi.string().required().messages({
      "string.empty": "Facebook Page Access Token is required",
    }),
    pageId: Joi.string().required().messages({
      "string.empty": "Facebook Page ID is required",
    }),
    pageName: Joi.string().allow("").optional(),
    appSecret: Joi.string().required().messages({
      "string.empty": "Facebook App Secret is required",
    }),
  }),

  createInstagramDmChannel: Joi.object({
    name: Joi.string().min(2).max(100).required(),
    instagramAccountId: Joi.string().required().messages({
      "string.empty": "Instagram Business Account ID is required",
    }),
    pageId: Joi.string().required().messages({
      "string.empty": "Facebook Page ID is required",
    }),
    pageAccessToken: Joi.string().required().messages({
      "string.empty": "Page Access Token is required",
    }),
    username: Joi.string().allow("").optional(),
    appSecret: Joi.string().required().messages({
      "string.empty": "Facebook App Secret is required",
    }),
  }),

  createLinkedInChannel: Joi.object({
    name: Joi.string().min(2).max(100).required(),
    memberUrn: Joi.string().required().messages({
      "string.empty": "LinkedIn Member URN is required",
    }),
    accessToken: Joi.string().required().messages({
      "string.empty": "LinkedIn Access Token is required",
    }),
    pageUrn: Joi.string().allow("").optional(),
    memberName: Joi.string().allow("").optional(),
    appSecret: Joi.string().required().messages({
      "string.empty": "LinkedIn App Secret is required",
    }),
  }),

  channelParams: Joi.object({
    channelId: Joi.string().required(),
  }),
};
