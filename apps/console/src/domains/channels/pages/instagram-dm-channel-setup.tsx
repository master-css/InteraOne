import { useState } from "react";
import { useNavigate } from "react-router";
import {
  CheckCircle2,
  Loader2,
  ShieldCheck,
  Info,
  Eye,
  EyeOff,
} from "lucide-react";
import { InstagramDmIcon } from "@/shared/ui/channel-icon";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { useCreateInstagramDmChannel } from "../hooks/use-channels";
import {
  ChannelSetupLayout,
  SetupField,
  setupInputClassName,
} from "../components/channel-setup-layout";

type Step = "form" | "success";

function StepIndicator({ current }: { current: Step }) {
  const steps: Array<{ key: Step; label: string }> = [
    { key: "form", label: "Instagram Account" },
    { key: "success", label: "Connection Active" },
  ];
  const currentIdx = steps.findIndex((s) => s.key === current);
  return (
    <div className="flex items-center gap-2 mb-8">
      {steps.map((s, i) => (
        <div key={s.key} className="flex items-center gap-2">
          <div
            className={`h-7 w-7 rounded-full flex items-center justify-center text-xs font-bold transition-all duration-300 ${
              i < currentIdx
                ? "bg-purple-500 text-white"
                : i === currentIdx
                  ? "bg-purple-500 text-white ring-4 ring-purple-500/20"
                  : "bg-muted text-muted-foreground"
            }`}
          >
            {i < currentIdx ? <CheckCircle2 className="h-4 w-4" /> : i + 1}
          </div>
          <span
            className={`text-sm font-medium hidden sm:block ${
              i === currentIdx ? "text-foreground" : "text-muted-foreground"
            }`}
          >
            {s.label}
          </span>
          {i < steps.length - 1 && (
            <div
              className={`h-px w-8 sm:w-12 mx-1 transition-all duration-500 ${
                i < currentIdx ? "bg-purple-500" : "bg-border"
              }`}
            />
          )}
        </div>
      ))}
    </div>
  );
}

interface SuccessScreenProps {
  username: string;
  instagramAccountId: string;
  onDone: () => void;
}
function SuccessScreen({
  username,
  instagramAccountId,
  onDone,
}: SuccessScreenProps) {
  return (
    <div className="space-y-6">
      <div className="flex items-start gap-3 p-4 rounded-xl bg-purple-500/5 border border-purple-500/20">
        <ShieldCheck className="h-5 w-5 text-purple-500 mt-0.5 shrink-0" />
        <div>
          <p className="text-sm font-semibold text-foreground">
            Instagram DM connected successfully!
          </p>
          <p className="text-sm text-muted-foreground mt-1">
            Your Instagram Business account is connected. Direct Messages sent to
            your Instagram account will now appear in your Inbox.
          </p>
        </div>
      </div>

      <div className="rounded-xl border border-border p-4 space-y-4 bg-muted/20">
        <p className="text-sm font-semibold">Account Configuration</p>
        <div className="space-y-2 text-sm">
          <div className="flex justify-between py-1.5 border-b border-border/60">
            <span className="text-muted-foreground">Username</span>
            <span className="font-mono text-purple-600 dark:text-purple-400">
              @{username}
            </span>
          </div>
          <div className="flex justify-between py-1.5 border-b border-border/60">
            <span className="text-muted-foreground">Account ID</span>
            <span className="font-mono text-purple-600 dark:text-purple-400">
              {instagramAccountId}
            </span>
          </div>
          <div className="flex justify-between py-1.5 border-b border-border/60">
            <span className="text-muted-foreground">Status</span>
            <span className="text-emerald-500 font-semibold flex items-center gap-1">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
              Active Webhook
            </span>
          </div>
          <div className="pt-2 text-xs text-muted-foreground">
            <span className="font-semibold text-foreground block mb-1">
              Testing instruction:
            </span>{" "}
            Send a Direct Message to your Instagram account — it will appear in
            your Inbox immediately!
          </div>
        </div>
      </div>

      <Button
        onClick={onDone}
        className="w-full bg-purple-600 hover:bg-purple-700 text-white"
        size="lg"
      >
        <CheckCircle2 className="h-4 w-4 mr-2" />
        Finish Setup
      </Button>
    </div>
  );
}

interface FormErrors {
  name?: string;
  instagramAccountId?: string;
  pageId?: string;
  pageAccessToken?: string;
  appSecret?: string;
}

function validate(
  name: string,
  instagramAccountId: string,
  pageId: string,
  pageAccessToken: string,
  appSecret: string,
): FormErrors {
  const errors: FormErrors = {};
  if (!name.trim()) errors.name = "Channel Name is required";
  if (!instagramAccountId.trim()) {
    errors.instagramAccountId = "Instagram Business Account ID is required";
  }
  if (!pageId.trim()) {
    errors.pageId = "Facebook Page ID is required";
  }
  if (!pageAccessToken.trim()) {
    errors.pageAccessToken = "Page Access Token is required";
  }
  if (!appSecret.trim()) {
    errors.appSecret = "App Secret is required";
  }
  return errors;
}

export function InstagramDmChannelSetupPage() {
  const navigate = useNavigate();
  const createMutation = useCreateInstagramDmChannel();
  const [step, setStep] = useState<Step>("form");
  const [username, setUsername] = useState("");
  const [instagramAccountId, setInstagramAccountId] = useState("");

  const [name, setName] = useState("Instagram Business");
  const [pageId, setPageId] = useState("");
  const [pageAccessToken, setPageAccessToken] = useState("");
  const [appSecret, setAppSecret] = useState("");
  const [showPageAccessToken, setShowPageAccessToken] = useState(false);
  const [showAppSecret, setShowAppSecret] = useState(false);
  const [errors, setErrors] = useState<FormErrors>({});
  const [touched, setTouched] = useState({
    name: false,
    instagramAccountId: false,
    pageId: false,
    pageAccessToken: false,
    appSecret: false,
  });

  const handleBlur = (field: keyof typeof touched) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
    const v = validate(
      name,
      instagramAccountId,
      pageId,
      pageAccessToken,
      appSecret,
    );
    setErrors((prev) => ({ ...prev, [field]: v[field] }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const v = validate(
      name,
      instagramAccountId,
      pageId,
      pageAccessToken,
      appSecret,
    );
    setErrors(v);
    setTouched({
      name: true,
      instagramAccountId: true,
      pageId: true,
      pageAccessToken: true,
      appSecret: true,
    });
    if (Object.keys(v).length > 0) return;

    try {
      const res = await createMutation.mutateAsync({
        name,
        instagramAccountId,
        pageId,
        pageAccessToken,
        username,
        appSecret,
      });

      const channel = res?.data?.channel;
      setUsername(
        channel?.config?.instagram_dm?.username || "Your Instagram Account",
      );
      setInstagramAccountId(
        channel?.config?.instagram_dm?.instagramAccountId || "",
      );
      setStep("success");
    } catch {
      // Mutation handles error state
    }
  };

  return (
    <ChannelSetupLayout
      icon={<InstagramDmIcon className="h-6 w-6" />}
      eyebrow="Instagram DM integration"
      title="Connect your Instagram Business account"
      description="Receive Direct Messages sent to your Instagram account and reply to them directly from your InteraOne inbox."
      benefits={[
        "Verify your Page Access Token before activation",
        "Configure the webhook automatically",
        "Start receiving Direct Messages immediately",
      ]}
      onBack={() => navigate("/dashboard/channels")}
    >
      <StepIndicator current={step} />

      {step === "form" && (
        <div className="space-y-6">
          <div className="rounded-lg border border-purple-500/20 bg-purple-500/5 p-4 text-sm text-muted-foreground">
            <span className="font-semibold text-foreground flex items-center gap-1.5 mb-1.5">
              <Info className="h-4 w-4 text-purple-500 shrink-0" />
              Need Instagram Business setup?
            </span>
            Convert your Instagram account to a Professional/Business account,
            link it to a Facebook Page you manage, then generate a Page Access
            Token with Instagram permissions from Meta for Developers.
          </div>

          <form onSubmit={handleSubmit} noValidate className="space-y-5">
            {/* Name */}
            <SetupField
              htmlFor="channel-name"
              label="Internal channel name"
              hint="A friendly label your team will see, such as “Support – Instagram”."
              error={touched.name ? errors.name : undefined}
            >
              <Input
                id="channel-name"
                placeholder="Support – Instagram"
                className={setupInputClassName}
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (touched.name) {
                    const v = validate(
                      e.target.value,
                      instagramAccountId,
                      pageId,
                      pageAccessToken,
                      appSecret,
                    );
                    setErrors((prev) => ({ ...prev, name: v.name }));
                  }
                }}
                onBlur={() => handleBlur("name")}
              />
            </SetupField>

            {/* Instagram Account ID */}
            <SetupField
              htmlFor="instagram-account-id"
              label="Instagram Business Account ID"
              hint="The ID of your Instagram Business account (from Meta for Developers)."
              error={
                touched.instagramAccountId ? errors.instagramAccountId : undefined
              }
            >
              <Input
                id="instagram-account-id"
                placeholder="17841405829304915"
                className={`${setupInputClassName} font-mono text-sm`}
                value={instagramAccountId}
                onChange={(e) => {
                  setInstagramAccountId(e.target.value);
                  if (touched.instagramAccountId) {
                    const v = validate(
                      name,
                      e.target.value,
                      pageId,
                      pageAccessToken,
                      appSecret,
                    );
                    setErrors((prev) => ({
                      ...prev,
                      instagramAccountId: v.instagramAccountId,
                    }));
                  }
                }}
                onBlur={() => handleBlur("instagramAccountId")}
              />
            </SetupField>

            {/* Facebook Page ID */}
            <SetupField
              htmlFor="page-id"
              label="Linked Facebook Page ID"
              hint="The Facebook Page linked to your Instagram Business account."
              error={touched.pageId ? errors.pageId : undefined}
            >
              <Input
                id="page-id"
                placeholder="123456789012345"
                className={`${setupInputClassName} font-mono text-sm`}
                value={pageId}
                onChange={(e) => {
                  setPageId(e.target.value);
                  if (touched.pageId) {
                    const v = validate(
                      name,
                      instagramAccountId,
                      e.target.value,
                      pageAccessToken,
                      appSecret,
                    );
                    setErrors((prev) => ({ ...prev, pageId: v.pageId }));
                  }
                }}
                onBlur={() => handleBlur("pageId")}
              />
            </SetupField>

            {/* Page Access Token */}
            <SetupField
              htmlFor="page-access-token"
              label="Page Access Token"
              hint="Long-lived Page Access Token from Meta for Developers with Instagram permissions."
              error={
                touched.pageAccessToken ? errors.pageAccessToken : undefined
              }
            >
              <div className="relative">
                <Input
                  id="page-access-token"
                  type={showPageAccessToken ? "text" : "password"}
                  placeholder="EAAB..."
                  className={`${setupInputClassName} pr-11 font-mono text-sm`}
                  autoComplete="new-password"
                  spellCheck={false}
                  value={pageAccessToken}
                  onChange={(e) => {
                    setPageAccessToken(e.target.value);
                    if (touched.pageAccessToken) {
                      const v = validate(
                        name,
                        instagramAccountId,
                        pageId,
                        e.target.value,
                        appSecret,
                      );
                      setErrors((prev) => ({
                        ...prev,
                        pageAccessToken: v.pageAccessToken,
                      }));
                    }
                  }}
                  onBlur={() => handleBlur("pageAccessToken")}
                />
                <button
                  type="button"
                  onClick={() => setShowPageAccessToken((value) => !value)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer text-muted-foreground hover:text-foreground"
                  aria-label={
                    showPageAccessToken
                      ? "Hide Page Access Token"
                      : "Show Page Access Token"
                  }
                >
                  {showPageAccessToken ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </SetupField>

            {/* App Secret */}
            <SetupField
              htmlFor="app-secret"
              label="App Secret"
              hint="Your Meta App Secret, used to verify incoming webhook signatures."
              error={touched.appSecret ? errors.appSecret : undefined}
            >
              <div className="relative">
                <Input
                  id="app-secret"
                  type={showAppSecret ? "text" : "password"}
                  placeholder="1a2b3c4d5e6f..."
                  className={`${setupInputClassName} pr-11 font-mono text-sm`}
                  autoComplete="new-password"
                  spellCheck={false}
                  value={appSecret}
                  onChange={(e) => {
                    setAppSecret(e.target.value);
                    if (touched.appSecret) {
                      const v = validate(
                        name,
                        instagramAccountId,
                        pageId,
                        pageAccessToken,
                        e.target.value,
                      );
                      setErrors((prev) => ({ ...prev, appSecret: v.appSecret }));
                    }
                  }}
                  onBlur={() => handleBlur("appSecret")}
                />
                <button
                  type="button"
                  onClick={() => setShowAppSecret((value) => !value)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer text-muted-foreground hover:text-foreground"
                  aria-label={
                    showAppSecret ? "Hide App Secret" : "Show App Secret"
                  }
                >
                  {showAppSecret ? <EyeOff className="h-4 w-4" /> : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </SetupField>

            {/* Mutation API Error */}
            {createMutation.isError && (
              <div className="p-3 rounded-lg bg-destructive/10 border border-destructive/20 text-sm text-destructive">
                {(createMutation.error as Error)?.message ||
                  "Verification failed. Check your Page Access Token."}
              </div>
            )}

            <Button
              type="submit"
              className="h-11 w-full rounded-lg bg-purple-600 text-white hover:bg-purple-700"
              size="lg"
              disabled={createMutation.isPending}
            >
              {createMutation.isPending ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Verifying Account &amp; configuring webhook…
                </>
              ) : (
                <>
                  <InstagramDmIcon className="h-4 w-4 mr-2" />
                  Verify &amp; Connect Channel
                </>
              )}
            </Button>
          </form>
        </div>
      )}

      {step === "success" && (
        <SuccessScreen
          username={username}
          instagramAccountId={instagramAccountId}
          onDone={() => navigate("/dashboard/channels")}
        />
      )}
    </ChannelSetupLayout>
  );
}
