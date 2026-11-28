export interface CreateEmailChannelInput {
  name: string;
  /** Full email address: support@acme.com */
  email?: string;
  /** Domain only: acme.com */
  domain: string;
}

export interface CreateWhatsAppChannelInput {
  name: string;
  phoneNumber: string;
  accountSid: string;
  authToken: string;
  messagingServiceSid?: string;
}

export interface CreateTelegramChannelInput {
  name: string;
  botToken: string;
}

export interface CreateFacebookMessengerChannelInput {
  name: string;
  pageAccessToken: string;
  pageId: string;
  pageName?: string;
  appSecret: string;
}

export interface CreateInstagramDmChannelInput {
  name: string;
  instagramAccountId: string;
  pageId: string;
  pageAccessToken: string;
  username?: string;
  appSecret: string;
}

export interface CreateLinkedInChannelInput {
  name: string;
  memberUrn: string;
  accessToken: string;
  pageUrn?: string;
  memberName?: string;
  appSecret: string;
}

