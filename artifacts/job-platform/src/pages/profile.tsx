import React, { useState, useEffect, useCallback } from "react";
import { useUser } from "@clerk/react";
import { customFetch } from "@workspace/api-client-react";
import { toast } from "@/hooks/use-toast";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  Briefcase,
  MapPin,
  Phone,
  Mail,
  Globe,
  Github,
  Linkedin,
  Save,
  Edit,
  RefreshCw,
  AlertCircle,
  CheckCircle,
  Mail as MailIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface ProfileData {
  id: number;
  clerkId: string;
  email: string;
  name: string | null;
  title: string | null;
  location: string | null;
  phone: string | null;
  bio: string | null;
  dateOfBirth: string | null;
  gender: string | null;
  portfolio: string | null;
  linkedinUrl: string | null;
  githubUrl: string | null;
  skills: string[];
  experience: string | null;
  targetRole: string | null;
  emailVerified: boolean;
  createdAt: string;
  updatedAt: string | null;
}

interface FormValues {
  title: string;
  location: string;
  phone: string;
  bio: string;
  dateOfBirth: string;
  gender: string;
  portfolio: string;
  linkedinUrl: string;
  githubUrl: string;
  skills: string;
  experience: string;
  targetRole: string;
}

export default function Profile() {
  const { user } = useUser();
  const primaryEmail = user?.primaryEmailAddress;
  const clerkEmail = primaryEmail?.emailAddress ?? "";
  const clerkEmailVerified = primaryEmail?.verification.status === "verified";
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [form, setForm] = useState<FormValues>({
    title: "",
    location: "",
    phone: "",
    bio: "",
    dateOfBirth: "",
    gender: "",
    portfolio: "",
    linkedinUrl: "",
    githubUrl: "",
    skills: "",
    experience: "",
    targetRole: "",
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  // Clerk email verification state
  const [verifyLoading, setVerifyLoading] = useState(false);
  const [verifyCode, setVerifyCode] = useState("");
  const [verifyStep, setVerifyStep] = useState<"idle" | "code-sent" | "verifying">("idle");
  const [verifyError, setVerifyError] = useState<string | null>(null);

  const emailToVerify = (clerkEmail || profile?.email) ?? "";

  useEffect(() => {
    let ignore = false;

    (async () => {
      setLoading(true);
      try {
        const data = await customFetch<ProfileData>("/api/users/me");
        if (ignore) return;
        setProfile(data);
        setForm({
          title: data.title ?? "",
          location: data.location ?? "",
          phone: data.phone ?? "",
          bio: data.bio ?? "",
          dateOfBirth: data.dateOfBirth ?? "",
          gender: data.gender ?? "",
          portfolio: data.portfolio ?? "",
          linkedinUrl: data.linkedinUrl ?? "",
          githubUrl: data.githubUrl ?? "",
          skills: Array.isArray(data.skills) ? data.skills.join(", ") : "",
          experience: data.experience ?? "",
          targetRole: data.targetRole ?? "",
        });
      } catch (err) {
        if (!ignore) {
          toast({
            title: "Failed to load profile",
            description: err instanceof Error ? err.message : "Unknown error",
            variant: "destructive",
          });
        }
      } finally {
        if (!ignore) setLoading(false);
      }
    })();

    return () => {
      ignore = true;
    };
  }, []);

  const handleInputChange = (
    key: keyof FormValues,
    value: string
  ) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const skillsArray = form.skills
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);

      const updated = await customFetch<ProfileData>("/api/users/me", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          title: form.title || null,
          location: form.location || null,
          phone: form.phone || null,
          bio: form.bio || null,
          dateOfBirth: form.dateOfBirth || null,
          gender: form.gender || null,
          portfolio: form.portfolio || null,
          linkedinUrl: form.linkedinUrl || null,
          githubUrl: form.githubUrl || null,
          skills: skillsArray,
          experience: form.experience || null,
          targetRole: form.targetRole || null,
        }),
      });

      setProfile(updated);
      toast({
        title: "Profile saved",
        description: "Your personal information has been updated.",
      });
    } catch (err) {
      toast({
        title: "Failed to save profile",
        description:
          err instanceof Error ? err.message : "Unknown error",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleReset = useCallback(() => {
    if (!profile) return;
    setForm({
      title: profile.title ?? "",
      location: profile.location ?? "",
      phone: profile.phone ?? "",
      bio: profile.bio ?? "",
      dateOfBirth: profile.dateOfBirth ?? "",
      gender: profile.gender ?? "",
      portfolio: profile.portfolio ?? "",
      linkedinUrl: profile.linkedinUrl ?? "",
      githubUrl: profile.githubUrl ?? "",
      skills: Array.isArray(profile.skills) ? profile.skills.join(", ") : "",
      experience: profile.experience ?? "",
      targetRole: profile.targetRole ?? "",
    });
  }, [profile]);

  // Clerk email verification
  const handleSendVerification = async () => {
    if (!primaryEmail) {
      setVerifyError("No email address found on your Clerk account.");
      return;
    }
    setVerifyLoading(true);
    setVerifyError(null);
    try {
      // Initiate Clerk's email-code verification flow
      await primaryEmail.prepareVerification({ strategy: "email_code" });
      setVerifyStep("code-sent");
      toast({
        title: "Verification email sent",
        description: "Check your inbox and enter the code below to verify your email.",
      });
    } catch (err) {
      setVerifyError(err instanceof Error ? err.message : "Failed to send verification email.");
      toast({
        title: "Failed to send verification email",
        description: err instanceof Error ? err.message : "Unknown error",
        variant: "destructive",
      });
    } finally {
      setVerifyLoading(false);
    }
  };

  const handleVerifyCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!verifyCode.trim()) {
      setVerifyError("Please enter the verification code.");
      return;
    }
    if (!primaryEmail) return;
    setVerifyLoading(true);
    setVerifyError(null);
    try {
      await primaryEmail.attemptVerification({ code: verifyCode.trim() });
      setVerifyStep("verifying");
      setVerifyCode("");
      toast({
        title: "Email verified",
        description: "Your email address has been verified successfully.",
      });
    } catch (err) {
      setVerifyError(err instanceof Error ? err.message : "Invalid or expired verification code.");
      setVerifyStep("code-sent");
      toast({
        title: "Verification failed",
        description: err instanceof Error ? err.message : "Unknown error",
        variant: "destructive",
      });
    } finally {
      setVerifyLoading(false);
    }
  };

  const handleResendVerification = async () => {
    await handleSendVerification();
  };

  const isEmailVerified = (clerkEmailVerified || profile?.emailVerified) ?? false;

  if (loading) {
    return (
      <div className="p-8 max-w-3xl mx-auto w-full flex flex-col items-center justify-center min-h-[400px]">
        <div className="flex flex-col items-center gap-3">
          <div className="h-12 w-12 rounded-full bg-primary/10 animate-pulse flex items-center justify-center">
            <MailIcon className="w-6 h-6 text-primary" />
          </div>
          <h1 className="text-3xl font-bold tracking-tight">Profile</h1>
        </div>
        <div className="w-full flex flex-col gap-3 mt-6">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-4 animate-pulse rounded-lg bg-muted" />
          ))}
        </div>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="p-8 max-w-3xl mx-auto w-full text-center">
        <h1 className="text-3xl font-bold tracking-tight">Profile</h1>
        <p className="text-muted-foreground mt-1">
          Unable to load your profile. Please sign in again.
        </p>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-3xl mx-auto w-full space-y-8">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
        <div className="flex flex-col gap-2">
          <h1 className="text-3xl font-bold tracking-tight">Profile</h1>
          <p className="text-muted-foreground">
            Manage your personal information. Changes are saved to your account
            and visible across JobQuest.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <EmailVerifyBadge
            verified={isEmailVerified}
            onVerify={handleSendVerification}
            loading={verifyLoading}
          />
        </div>
      </div>

      {/* Profile preview card */}
      <Card className="overflow-hidden">
        <CardHeader className="flex flex-row items-center gap-5 p-6">
          <div className="w-24 h-24 rounded-3xl bg-primary/10 flex items-center justify-center text-primary overflow-hidden border border-primary/20 shrink-0">
            <Avatar className="h-full w-full">
              <AvatarImage clerkAvatarUrl={user?.imageUrl ?? null} />
              <AvatarFallback>
                {(profile.name ?? "U").charAt(0).toUpperCase()}
              </AvatarFallback>
            </Avatar>
          </div>
          <div className="flex-1 min-w-0">
            <h2 className="text-xl font-bold leading-tight">{profile.name || "No name set"}</h2>
            {profile.title && (
              <p className="text-sm text-muted-foreground mt-1 line-clamp-1">{profile.title}</p>
            )}
            {profile.location && (
              <p className="text-xs text-muted-foreground mt-2 flex items-center gap-1">
                <MapPin className="w-3 h-3" /> {profile.location}
              </p>
            )}
          </div>
          <div className="flex items-center gap-2">
            <EmailVerifyBadge
              verified={isEmailVerified}
              onVerify={handleSendVerification}
              loading={verifyLoading}
              compact
            />
          </div>
        </CardHeader>
        <CardContent className="p-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <InfoRow label="Email" value={profile.email || "—"} icon={<Mail className="w-4 h-4" />} />
            <InfoRow label="Location" value={profile.location || "—"} icon={<MapPin className="w-4 h-4" />} />
            <InfoRow label="Phone" value={profile.phone || "—"} icon={<Phone className="w-4 h-4" />} />
            <InfoRow label="Experience" value={profile.experience || "—"} icon={<Briefcase className="w-4 h-4" />} />
          </div>
        </CardContent>
      </Card>

      {/* Clerk email verification card */}
      {(!isEmailVerified || verifyStep !== "idle") && (
        <Card className="overflow-hidden">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <MailIcon className="w-4 h-4" /> Email Verification
            </CardTitle>
            <CardDescription>
              Verify your email address to secure your account and receive
              important JobQuest notifications.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {verifyStep === "idle" ? (
              <>
                <p className="text-sm text-muted-foreground">
                  Your email <span className="font-medium truncate md:max-w-[200px]">{emailToVerify}</span>
                  is not yet verified.
                </p>
                <Button
                  onClick={handleSendVerification}
                  disabled={verifyLoading}
                  className="w-full md:w-auto"
                >
                  {verifyLoading ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin mr-2" /> Sending…
                    </>
                  ) : (
                    <>
                      <MailIcon className="w-4 h-4 mr-2" /> Send verification email
                    </>
                  )}
                </Button>
              </>
            ) : verifyStep === "code-sent" ? (
              <>
                <p className="text-sm text-muted-foreground">
                  A verification code has been sent to{" "}
                  <span className="font-medium truncate md:max-w-[200px]">{emailToVerify}</span>.
                  Enter the code below to complete verification.
                </p>
                <form onSubmit={handleVerifyCode} className="space-y-3">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Input
                      id="verify-code"
                      type="text"
                      maxLength={10}
                      value={verifyCode}
                      onChange={(e) => setVerifyCode(e.target.value)}
                      placeholder="Enter code"
                      className="min-w-0"
                    />
                    <Button
                      type="submit"
                      disabled={verifyLoading || !verifyCode.trim()}
                      className="w-full"
                    >
                      {verifyLoading ? "Verifying…" : "Verify email"}
                    </Button>
                  </div>
                  <Button
                    type="button"
                    onClick={handleResendVerification}
                    disabled={verifyLoading}
                    variant="outline"
                    size="sm"
                    className="w-full md:w-auto"
                  >
                    {verifyLoading ? "Sending…" : "Resend code"}
                  </Button>
                </form>
                {verifyError && (
                  <div className="rounded-lg border border-destructive/50 bg-destructive/50 p-3 text-xs text-destructive">
                    {verifyError}
                  </div>
                )}
              </>
            ) : (
              <>
                <div className="flex items-center gap-3">
                  <CheckCircle className="w-5 h-5 text-emerald-500" />
                  <div>
                    <h3 className="font-semibold">Email verified</h3>
                    <p className="text-xs text-muted-foreground">
                      Your email address is now verified.
                    </p>
                  </div>
                </div>
                <Button
                  onClick={() => setVerifyStep("idle")}
                  variant="outline"
                  size="sm"
                >
                  Done
                </Button>
              </>
            )}
          </CardContent>
        </Card>
      )}

      {/* Editable form */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Edit className="w-4 h-4" /> Personal Information
          </CardTitle>
          <CardDescription>
            Edit your professional details. Email is managed through Clerk
            and cannot be changed here.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <form onSubmit={handleSave} className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <FormField
                label="Professional headline / Title"
                id="title"
                value={form.title}
                onChange={(v) => handleInputChange("title", v)}
                placeholder="e.g. Software Engineer"
                icon={<Briefcase className="w-4 h-4" />}
              />
              <FormField
                label="Location"
                id="location"
                value={form.location}
                onChange={(v) => handleInputChange("location", v)}
                placeholder="e.g. Bangalore, India"
                icon={<MapPin className="w-4 h-4" />}
              />
              <FormField
                label="Phone number"
                id="phone"
                type="tel"
                value={form.phone}
                onChange={(v) => handleInputChange("phone", v)}
                placeholder="+91 98765 43210"
                icon={<Phone className="w-4 h-4" />}
              />
            </div>

            <FormField
              label="Bio / Professional summary"
              id="bio"
              as="textarea"
              rows={4}
              value={form.bio}
              onChange={(v) => handleInputChange("bio", v)}
              placeholder="A short summary of your background and goals…"
            />

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <FormField
                label="Date of birth"
                id="dateOfBirth"
                type="date"
                value={form.dateOfBirth}
                onChange={(v) => handleInputChange("dateOfBirth", v)}
              />
              <FormField
                label="Gender"
                id="gender"
                value={form.gender}
                onChange={(v) => handleInputChange("gender", v)}
                placeholder="e.g. Prefer not to say"
              />
              <FormField
                label="Target role"
                id="targetRole"
                value={form.targetRole}
                onChange={(v) => handleInputChange("targetRole", v)}
                placeholder="e.g. Frontend Developer"
                icon={<Briefcase className="w-4 h-4" />}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <FormField
                label="Skills (comma-separated)"
                id="skills"
                value={form.skills}
                onChange={(v) => handleInputChange("skills", v)}
                placeholder="React, TypeScript, Node.js, UI Design"
              />
              <FormField
                label="Portfolio URL"
                id="portfolio"
                type="url"
                value={form.portfolio}
                onChange={(v) => handleInputChange("portfolio", v)}
                placeholder="https://portfolio.example.com"
                icon={<Globe className="w-4 h-4" />}
              />
              <FormField
                label="LinkedIn URL"
                id="linkedinUrl"
                type="url"
                value={form.linkedinUrl}
                onChange={(v) => handleInputChange("linkedinUrl", v)}
                placeholder="https://linkedin.com/in/username"
                icon={<Linkedin className="w-4 h-4" />}
              />
              <FormField
                label="GitHub URL"
                id="githubUrl"
                type="url"
                value={form.githubUrl}
                onChange={(v) => handleInputChange("githubUrl", v)}
                placeholder="https://github.com/username"
                icon={<Github className="w-4 h-4" />}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <FormField
                label="Total experience"
                id="experience"
                value={form.experience}
                onChange={(v) => handleInputChange("experience", v)}
                placeholder="e.g. 3 years"
                icon={<Briefcase className="w-4 h-4" />}
              />
            </div>

            <Separator />
            <div className="flex flex-row gap-3 justify-end sm:justify-end md:justify-end lg:justify-end">
              <Button
                type="button"
                onClick={handleReset}
                disabled={saving}
                variant="outline"
              >
                <RefreshCw className="w-4 h-4 mr-2" /> Reset
              </Button>
              <Button
                type="submit"
                disabled={saving}
              >
                {saving ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin mr-2" /> Saving…
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4 mr-2" /> Save changes
                  </>
                )}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Account */}
      <Card>
        <CardHeader>
          <CardTitle>Account</CardTitle>
          <CardDescription>
            Account identifiers and email status. Email is managed through
            Clerk.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Email</span>
            <span className="font-medium truncate max-w-xs">{clerkEmail || profile.email}</span>
          </div>
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Email verified</span>
            <span className={cn(
              "inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium border",
              isEmailVerified
                ? "bg-emerald-500/10 text-emerald-700 border border-emerald-500/20"
                : "bg-amber-500/10 text-amber-700 border border-amber-500/20"
            )}>
              {isEmailVerified ? <CheckCircle className="w-3 h-3" /> : <AlertCircle className="w-3 h-3" />}
              {isEmailVerified ? "Verified" : "Not verified"}
            </span>
          </div>
          <p className="text-xs text-muted-foreground">
            Email changes are handled through Clerk. Sign out and sign back in
            after updating your email in Clerk to refresh it here.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

function FormField({
  label,
  id,
  value,
  onChange,
  type = "text",
  as,
  rows,
  placeholder,
  icon,
}: {
  label: string;
  id: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
  as?: "textarea";
  rows?: number;
  placeholder?: string;
  icon?: React.ReactNode;
}) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id} className="flex items-center gap-1.5 text-sm font-medium">
        {icon && <span className="text-muted-foreground/70 shrink-0">{icon}</span>}
        {label}
      </Label>
      {as === "textarea" ? (
        <Textarea
          id={id}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          rows={rows ?? 3}
          className="min-h-[96px] min-w-0"
        />
      ) : (
        <Input
          id={id}
          type={type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="min-w-0"
        />
      )}
    </div>
  );
}

function InfoRow({
  label,
  value,
  icon,
}: {
  label: string;
  value: string | null | undefined;
  icon: React.ReactNode;
}) {
  return (
    <div className="flex items-center gap-3 px-3 py-2 rounded-lg border border-border/50 bg-muted/30 min-w-0">
      <span className="w-6 text-muted-foreground/50 shrink-0">{icon}</span>
      <div className="min-w-0">
        <p className="text-xs text-muted-foreground truncate">{label}</p>
        <p className="text-sm font-medium truncate leading-none">{String(value)}</p>
      </div>
    </div>
  );
}

function EmailVerifyBadge({
  verified,
  onVerify,
  loading = false,
  compact = false,
}: {
  verified: boolean;
  onVerify: () => void;
  loading?: boolean;
  compact?: boolean;
}) {
  return (
    <span className={cn(
      "inline-flex items-center gap-2 rounded-full text-xs font-medium border px-3 py-1.5",
      verified
        ? "bg-emerald-500/10 text-emerald-700 border border-emerald-500/20"
        : "bg-amber-500/10 text-amber-700 border border-amber-500/20"
    )}>
      {verified ? (
        <>
          <CheckCircle className="w-3 h-3 shrink-0" />
          <span className="truncate">Email verified</span>
        </>
      ) : (
        <>
          <AlertCircle className="w-3 h-3 shrink-0" />
          <span className="truncate">Email not verified</span>
          {!compact && (
            <Button
              onClick={onVerify}
              disabled={loading}
              size="sm"
              variant="outline"
              className="ml-1 px-2 py-0 border-transparent hover:bg-transparent hover:border-transparent focus-visible:ring-0"
            >
              Verify
            </Button>
          )}
        </>
      )}
    </span>
  );
}
