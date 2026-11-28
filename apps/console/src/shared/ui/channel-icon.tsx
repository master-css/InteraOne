import type { SVGProps } from "react";
import { MessagesSquare } from "lucide-react";
import whatsappIcon from "@/assets/icons/whatsapp.png";
import facebookIcon from "@/assets/icons/facebook.png";
import instagramIcon from "@/assets/icons/instagram.png";
import gmailIcon from "@/assets/icons/gmail.png";
import linkedinIcon from "@/assets/icons/linkedin.png";

type ChannelIconProps = SVGProps<SVGSVGElement> & {
  channel: string;
};

type IconProps = Omit<SVGProps<SVGSVGElement>, "children">;

const ICON_SIZE = 20;

export function WhatsAppIcon({ className = "" }: IconProps) {
  return (
    <img
      src={whatsappIcon}
      alt="WhatsApp"
      role="img"
      aria-hidden="true"
      className={`size-${ICON_SIZE} ${className}`}
      width={ICON_SIZE}
      height={ICON_SIZE}
      loading="eager"
      decoding="async"
    />
  );
}

export function TelegramIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" role="img" aria-hidden="true" {...props}>
      <path
        fill="#229ED9"
        d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0h-.056Zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635Z"
      />
    </svg>
  );
}

export function FacebookMessengerIcon({ className = "" }: IconProps) {
  return (
    <img
      src={facebookIcon}
      alt="Facebook Messenger"
      role="img"
      aria-hidden="true"
      className={`size-${ICON_SIZE} ${className}`}
      width={ICON_SIZE}
      height={ICON_SIZE}
      loading="eager"
      decoding="async"
    />
  );
}

export function InstagramDmIcon({ className = "" }: IconProps) {
  return (
    <img
      src={instagramIcon}
      alt="Instagram DM"
      role="img"
      aria-hidden="true"
      className={`size-${ICON_SIZE} ${className}`}
      width={ICON_SIZE}
      height={ICON_SIZE}
      loading="eager"
      decoding="async"
    />
  );
}

export function LinkedInIcon({ className = "" }: IconProps) {
  return (
    <img
      src={linkedinIcon}
      alt="LinkedIn"
      role="img"
      aria-hidden="true"
      className={`size-${ICON_SIZE} ${className}`}
      width={ICON_SIZE}
      height={ICON_SIZE}
      loading="eager"
      decoding="async"
    />
  );
}

export function EmailIcon({ className = "" }: IconProps) {
  return (
    <img
      src={gmailIcon}
      alt="Email"
      role="img"
      aria-hidden="true"
      className={`size-${ICON_SIZE} ${className}`}
      width={ICON_SIZE}
      height={ICON_SIZE}
      loading="eager"
      decoding="async"
    />
  );
}

export function WebIcon(props: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="#6366F1"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      role="img"
      aria-hidden="true"
      {...props}
    >
      <circle cx="12" cy="12" r="10" />
      <path d="M12 2a14.5 14.5 0 0 1 0 20A14.5 14.5 0 0 1 12 2M2 12h20" />
    </svg>
  );
}

export function AllChannelsIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" strokeWidth="1.75" role="img" aria-hidden="true" {...props}>
      <rect x="2" y="3" width="7" height="7" rx="1" stroke="#8B5CF6" />
      <rect x="15" y="3" width="7" height="7" rx="1" stroke="#06B6D4" />
      <rect x="2" y="14" width="7" height="7" rx="1" stroke="#10B981" />
      <rect x="15" y="14" width="7" height="7" rx="1" stroke="#F59E0B" />
    </svg>
  );
}

export function ChannelIcon({ channel, ...props }: ChannelIconProps) {
  const normalized = channel.toLowerCase().replace(/_channel$/, "");

  if (normalized === "threads") return <MessagesSquare {...props} />;
  if (normalized.includes("email")) return <EmailIcon {...props} />;
  if (normalized.includes("whatsapp")) return <WhatsAppIcon {...props} />;
  if (normalized.includes("telegram")) return <TelegramIcon {...props} />;
  if (normalized.includes("facebook_messenger")) return <FacebookMessengerIcon {...props} />;
  if (normalized.includes("instagram_dm")) return <InstagramDmIcon {...props} />;
  if (normalized.includes("linkedin")) return <LinkedInIcon {...props} />;
  return <WebIcon {...props} />;
}
