import React, { useState, useEffect, useCallback } from "react";
import { useUser } from "@clerk/react";
import { Link } from "wouter";
import { customFetch } from "@workspace/api-client-react";
import { toast } from "@/hooks/use-toast";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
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

  const fetchProfile = useCallback(async () => {
    setLoading(true);
    try {
      const data = await customFetch<ProfileData>("/api/users/me");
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
      toast({
        title: "Failed to load profile",
        description: err instanceof Error ? err.message : "Unknown error",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchProfile();
  }, [fetchProfile]);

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

  if (loading) {
    return (
      <div className="p-8 max-w-3xl mx-auto w-full">
        <h1 className="text-3xl font-bold tracking-tight">Profile</h1>
        <div className="mt-4 flex flex-col gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-8 animate-pulse rounded-lg bg-muted" />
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
    <div className="p-8 max-w-3xl mx-auto w-full space-y-8">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Profile</h1>
          <p className="text-muted-foreground mt-1">
            Manage your personal information. Changes are saved to your
            account and visible across JobQuest.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <BadgeStatus
            verified={profile.emailVerified}
            email={profile.email ?? ""}
          />
        </div>
      </div>

      {/* Profile preview card */}
      <Card className="overflow-hidden">
        <CardHeader className="flex flex-row items-center gap-4 p-6">
          <div className="w-20 h-20 rounded-2xl bg-primary/10 flex items-center justify-center text-primary overflow-hidden border border-primary/20">
            <Avatar className="h-full w-full">
              <AvatarImage clerkAvatarUrl={user?.imageUrl ?? null} />
              <AvatarFallback>
                {(profile.name ?? "U").charAt(0).toUpperCase()}
              </AvatarFallback>
            </Avatar>
          </div>
          <div className="flex-1">
            <h2 className="text-xl font-bold">{profile.name || "No name set"}</h2>
            {profile.title && (
              <p className="text-sm text-muted-foreground mt-1">{profile.title}</p>
            )}
            <p className="text-xs text-muted-foreground mt-2">
              {profile.clerkId}
            </p>
          </div>
        </CardHeader>
        <CardContent className="p-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <InfoRow label="Email" value={profile.email} icon={<Mail className="w-4 h-4" />} />
            <InfoRow label="Location" value={profile.location || "—"} icon={<MapPin className="w-4 h-4" />} />
            <InfoRow label="Phone" value={profile.phone || "—"} icon={<Phone className="w-4 h-4" />} />
            <InfoRow label="Experience" value={profile.experience || "—"} icon={<Briefcase className="w-4 h-4" />} />
          </div>
        </CardContent>
      </Card>

      {/* Editable form */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Edit className="w-4 h-4" /> Basic Personal Information
          </CardTitle>
          <CardDescription>
            Edit your professional details. Email is managed through Clerk
            and cannot be changed here.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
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
            <div className="flex flex-row gap-3 justify-end sm:justify-end lg:justify-end md:justify-end">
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

      {/* Read-only identity info */}
      <Card>
        <CardHeader>
          <CardTitle>Account</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Clerk ID</span>
            <span className="font-mono text-xs text-muted-foreground truncate max-w-xs">{profile.clerkId}</span>
          </div>
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Email</span>
            <span className="font-medium">{profile.email}</span>
          </div>
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Email verified</span>
            <span className={cn("inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium",
              profile.emailVerified
                ? "bg-emerald-500/10 text-emerald-700 border border-emerald-500/20"
                : "bg-amber-500/10 text-amber-700 border border-amber-500/20")}>
              {profile.emailVerified ? <CheckCircle className="w-3 h-3" /> : <AlertCircle className="w-3 h-3" />}
              {profile.emailVerified ? "Verified" : "Not verified"}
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
        {icon && <span className="text-muted-foreground/70">{icon}</span>}
        {label}
      </Label>
      {as === "textarea" ? (
        <Textarea
          id={id}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          rows={rows ?? 3}
          className="min-h-[96px]"
        />
      ) : (
        <Input
          id={id}
          type={type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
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
    <div className="flex items-center gap-3 px-3 py-2 rounded-lg border border-border/50 bg-muted/30">
      <span className="w-6 text-muted-foreground/50">{icon}</span>
      <div>
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="text-sm font-medium truncate">{value}</p>
      </div>
    </div>
  );
}

function BadgeStatus({ verified, email }: { verified: boolean; email: string }) {
  return (
    <span className={cn(
      "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border",
      verified
        ? "bg-emerald-500/10 text-emerald-700 border border-emerald-500/20"
        : "bg-amber-500/10 text-amber-700 border border-amber-500/20"
    )}>
      {verified ? <CheckCircle className="w-3 h-3" /> : <AlertCircle className="w-3 h-3" />}
      {verified ? "Email verified" : "Email not verified"}
    </span>
  );
}
