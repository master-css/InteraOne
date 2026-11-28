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
import { FacebookMessengerIcon } from "@/shared/ui/channel-icon";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { useCreateFacebookMessengerChannel } from "../hooks/use-channels";
import {
  ChannelSetupLayout,
  SetupField,
  setupInputClassName,
} from "../components/channel-setup-layout";

type Step = "form" | "success";

function StepIndicator({ current }: { current: Step }) {
  const steps: Array<{ key: Step; label: string }> = [
    { key: "form", label: "Page Access Token" },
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
                ? "bg-blue-500 text-white"
                : i === currentIdx
                  ? "bg-blue-500 text-white ring-4 ring-blue-500/20"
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
                i < currentIdx ? "bg-blue-500" : "bg-border"
              }`}
            />
          )}
        </div>
      ))}
    </div>
  );
}

interface SuccessScreenProps {
  pageName: string;
  pageId: string;
  onDone: () => void;
}
function SuccessScreen({ pageName, pageId, onDone }: SuccessScreenProps) {
  return (
    <div className="space-y-6">
      <div className="flex items-start gap-3 p-4 rounded-xl bg-blue-500/5 border border-blue-500/20">
        <ShieldCheck className="h-5 w-5 text-blue-500 mt-0.5 shrink-0" />
        <div>
          <p className="text-sm font-semibold text-foreground">
            Facebook Messenger connected successfully!
          </p>
          <p className="text-sm text-muted-foreground mt-1">
            Your Page Access Token has been verified and the webhook is active.
            Messages sent to your Facebook Page will now appear in your Inbox.
          </p>
        </div>
      </div>

      <div className="rounded-xl border border-border p-4 space-y-4 bg-muted/20">
        <p className="text-sm font-semibold">Page Configuration</p>
        <div className="space-y-2 text-sm">
          <div className="flex justify-between py-1.5 border-b border-border/60">
            <span className="text-muted-foreground">Page Name</span>
            <span className="font-mono text-blue-600 dark:text-blue-400">
              {pageName}
            </span>
          </div>
          <div className="flex justify-between py-1.5 border-b border-border/60">
            <span className="text-muted-foreground">Page ID</span>
            <span className="font-mono text-blue-600 dark:text-blue-400">
              {pageId}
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
            Send a message to your Facebook Page — it will appear in your
            Inbox immediately!
          </div>
        </div>
      </div>

      <Button onClick={onDone} className="w-full bg-blue-600 hover:bg-blue-700 text-white" size="lg">
        <CheckCircle2 className="h-4 w-4 mr-2" />
        Finish Setup
      </Button>
    </div>
  );
}

interface FormErrors {
  name?: string;
  pageAccessToken?: string;
  pageId?: string;
  pageName?: string;
  appSecret?: string;
}

function validate(
  name: string,
  pageAccessToken: string,
  pageId: string,
  appSecret: string,
): FormErrors {
  const errors: FormErrors = {};
  if (!name.trim()) errors.name = "Channel Name is required";
  if (!pageAccessToken.trim()) {
    errors.pageAccessToken = "Page Access Token is required";
  }
  if (!pageId.trim()) {
    errors.pageId = "Page ID is required";
  }
  if (!appSecret.trim()) {
    errors.appSecret = "App Secret is required";
  }
  return errors;
}

export function FacebookMessengerChannelSetupPage() {
  const navigate = useNavigate();
  const createMutation = useCreateFacebookMessengerChannel();
  const [step, setStep] = useState<Step>("form");
  const [pageName, setPageName] = useState("");
  const [pageId, setPageId] = useState("");

  const [name, setName] = useState("Facebook Page");
  const [pageAccessToken, setPageAccessToken] = useState("");
  const [appSecret, setAppSecret] = useState("");
  const [showPageAccessToken, setShowPageAccessToken] = useState(false);
  const [showAppSecret, setShowAppSecret] = useState(false);
  const [errors, setErrors] = useState<FormErrors>({});
  const [touched, setTouched] = useState({
    name: false,
    pageAccessToken: false,
    pageId: false,
    appSecret: false,
  });

  const handleBlur = (field: keyof typeof touched) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
    const v = validate(name, pageAccessToken, pageId, appSecret);
    setErrors((prev) => ({ ...prev, [field]: v[field] }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const v = validate(name, pageAccessToken, pageId, appSecret);
    setErrors(v);
    setTouched({
      name: true,
      pageAccessToken: true,
      pageId: true,
      appSecret: true,
    });
    if (Object.keys(v).length > 0) return;

    try {
      const res = await createMutation.mutateAsync({
        name,
        pageAccessToken,
        pageId,
        pageName,
        appSecret,
      });

      const channel = res?.data?.channel;
      setPageName(
        channel?.config?.facebook_messenger?.pageName || "Your Facebook Page",
      );
      setPageId(channel?.config?.facebook_messenger?.pageId || "");
      setStep("success");
    } catch {
      // Mutation handles error state
    }
  };

  return (
    <ChannelSetupLayout
      icon={<FacebookMessengerIcon className="h-6 w-6" />}
      eyebrow="Facebook Messenger integration"
      title="Connect your Facebook Page"
      description="Receive messages sent to your Facebook Page and reply to them directly from your InteraOne inbox."
      benefits={[
        "Verify your Page Access Token before activation",
        "Configure the webhook automatically",
        "Start receiving messages immediately",
      ]}
      onBack={() => navigate("/dashboard/channels")}
    >
      <StepIndicator current={step} />

      {step === "form" && (
        <div className="space-y-6">
          <div className="rounded-lg border border-blue-500/20 bg-blue-500/5 p-4 text-sm text-muted-foreground">
            <span className="font-semibold text-foreground flex items-center gap-1.5 mb-1.5">
              <Info className="h-4 w-4 text-blue-500 shrink-0" />
              Need a Page Access Token?
            </span>
            Go to <strong>Meta for Developers</strong>, create or select your
            app, add the "Pages Messaging" feature, generate a Page Access
            Token for your Page, then copy it here.
          </div>

          <form onSubmit={handleSubmit} noValidate className="space-y-5">
            {/* Name */}
            <SetupField
              htmlFor="channel-name"
              label="Internal channel name"
              hint="A friendly label your team will see, such as “Support – Facebook Page”."
              error={touched.name ? errors.name : undefined}
            >
              <Input
                id="channel-name"
                placeholder="Support – Facebook Page"
                className={setupInputClassName}
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (touched.name) {
                    const v = validate(
                      e.target.value,
                      pageAccessToken,
                      pageId,
                      appSecret,
                    );
                    setErrors((prev) => ({ ...prev, name: v.name }));
                  }
                }}
                onBlur={() => handleBlur("name")}
              />
            </SetupField>

            {/* Page ID */}
            <SetupField
              htmlFor="page-id"
              label="Facebook Page ID"
              hint="The numeric ID of your Facebook Page (visible in Page settings)."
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
                      pageAccessToken,
                      e.target.value,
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
              hint="Long-lived Page Access Token from Meta for Developers."
              error={touched.pageAccessToken ? errors.pageAccessToken : undefined}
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
                        e.target.value,
                        pageId,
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
                        pageAccessToken,
                        pageId,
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
              className="h-11 w-full rounded-lg bg-blue-600 text-white hover:bg-blue-700"
              size="lg"
              disabled={createMutation.isPending}
            >
              {createMutation.isPending ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Verifying Page Token &amp; configuring webhook…
                </>
              ) : (
                <>
                  <FacebookMessengerIcon className="h-4 w-4 mr-2" />
                  Verify &amp; Connect Channel
                </>
              )}
            </Button>
          </form>
        </div>
      )}

      {step === "success" && (
        <SuccessScreen
          pageName={pageName}
          pageId={pageId}
          onDone={() => navigate("/dashboard/channels")}
        />
      )}
    </ChannelSetupLayout>
  );
}
