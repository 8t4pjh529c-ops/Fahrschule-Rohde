"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import {
  AlertCircle,
  ArrowUpRight,
  Building2,
  Calendar,
  Car,
  CheckCircle2,
  Eye,
  EyeOff,
  HelpCircle,
  Inbox,
  Lock,
  LogOut,
  RefreshCw,
  Save,
  ShieldAlert,
  Star,
  User,
  X,
} from "lucide-react";
import {
  DEFAULT_SITE_CONTENT,
  type RegistrationRecord,
  type SiteContent,
} from "@/lib/site-data-schema";
import {
  FaqsTab,
  HolidayCoursesTab,
  InstructorTab,
  LicenseClassesTab,
  StammdatenTab,
  TestimonialsTab,
} from "@/components/admin/ContentEditors";
import { RegistrationsTab } from "@/components/admin/RegistrationsTab";

type AdminTabId =
  | "anmeldungen"
  | "stammdaten"
  | "klassen"
  | "ferienkurse"
  | "fahrlehrer"
  | "faqs"
  | "bewertungen";

interface ToastState {
  type: "success" | "error";
  message: string;
}

interface AuthStatusResponse {
  authenticated: boolean;
  configured: boolean;
  supabaseConfigured: boolean;
}

function sanitizeContentForSave(content: SiteContent): SiteContent {
  return {
    ...content,
    licenseClasses: content.licenseClasses.map((item) => {
      const trimmedBadge = item.badge?.trim();
      return {
        ...item,
        badge: trimmedBadge ? trimmedBadge : undefined,
        highlights: item.highlights.map((h) => h.trim()).filter(Boolean),
      };
    }),
    theorySchedule: content.theorySchedule.map((session) => ({
      ...session,
      dateRange: session.dateRange?.trim() || undefined,
      startIso: session.startIso?.trim() || undefined,
    })),
    instructor: {
      ...content.instructor,
      specialties: content.instructor.specialties
        .map((s) => s.trim())
        .filter(Boolean),
    },
  };
}

export function AdminDashboard() {
  const [authLoading, setAuthLoading] = useState(true);
  const [configured, setConfigured] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);
  const [supabaseConfigured, setSupabaseConfigured] = useState(false);

  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  const [activeTab, setActiveTab] = useState<AdminTabId>("anmeldungen");
  const [content, setContent] = useState<SiteContent>(DEFAULT_SITE_CONTENT);
  const [savedSnapshot, setSavedSnapshot] = useState<string>(() =>
    JSON.stringify(DEFAULT_SITE_CONTENT),
  );
  const [isSavingContent, setIsSavingContent] = useState(false);

  const [registrations, setRegistrations] = useState<RegistrationRecord[]>([]);
  const [isLoadingRegistrations, setIsLoadingRegistrations] = useState(false);

  const [toast, setToast] = useState<ToastState | null>(null);

  const showToast = useCallback((type: "success" | "error", message: string) => {
    setToast({ type, message });
  }, []);

  useEffect(() => {
    if (!toast || toast.type !== "success") return;
    const timer = window.setTimeout(() => {
      setToast(null);
    }, 5500);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const loadWorkspaceData = useCallback(async () => {
    setIsLoadingRegistrations(true);
    try {
      const [contentRes, regRes] = await Promise.all([
        fetch("/api/admin/content", { cache: "no-store" }),
        fetch("/api/admin/registrations", { cache: "no-store" }),
      ]);

      if (contentRes.ok) {
        const data = (await contentRes.json()) as {
          content: SiteContent;
          supabaseConfigured?: boolean;
        };
        if (data.content) {
          setContent(data.content);
          setSavedSnapshot(JSON.stringify(data.content));
        }
        if (typeof data.supabaseConfigured === "boolean") {
          setSupabaseConfigured(data.supabaseConfigured);
        }
      }

      if (regRes.ok) {
        const data = (await regRes.json()) as {
          registrations?: RegistrationRecord[];
          supabaseConfigured?: boolean;
        };
        setRegistrations(data.registrations ?? []);
        if (typeof data.supabaseConfigured === "boolean") {
          setSupabaseConfigured(data.supabaseConfigured);
        }
      } else if (regRes.status === 401) {
        setAuthenticated(false);
      }
    } catch {
      showToast("error", "Daten konnten nicht geladen werden.");
    } finally {
      setIsLoadingRegistrations(false);
    }
  }, [showToast]);

  const refreshRegistrations = useCallback(async () => {
    setIsLoadingRegistrations(true);
    try {
      const response = await fetch("/api/admin/registrations", {
        cache: "no-store",
      });
      const data = (await response.json()) as {
        registrations?: RegistrationRecord[];
        error?: string;
        supabaseConfigured?: boolean;
      };
      if (response.status === 401) {
        setAuthenticated(false);
        return;
      }
      if (!response.ok) {
        showToast(
          "error",
          data.error ?? "Anmeldungen konnten nicht aktualisiert werden.",
        );
        return;
      }
      setRegistrations(data.registrations ?? []);
      if (typeof data.supabaseConfigured === "boolean") {
        setSupabaseConfigured(data.supabaseConfigured);
      }
    } catch {
      showToast("error", "Netzwerkfehler beim Laden der Anmeldungen.");
    } finally {
      setIsLoadingRegistrations(false);
    }
  }, [showToast]);

  useEffect(() => {
    let active = true;
    async function checkAuth() {
      try {
        const response = await fetch("/api/admin/login", { cache: "no-store" });
        const data = (await response.json()) as AuthStatusResponse;
        if (!active) return;
        setConfigured(Boolean(data.configured));
        setAuthenticated(Boolean(data.authenticated));
        setSupabaseConfigured(Boolean(data.supabaseConfigured));
        if (data.authenticated) {
          void loadWorkspaceData();
        }
      } catch {
        if (!active) return;
        setLoginError("Verbindung zum Server fehlgeschlagen.");
      } finally {
        if (active) setAuthLoading(false);
      }
    }
    void checkAuth();
    return () => {
      active = false;
    };
  }, [loadWorkspaceData]);

  const hasUnsavedChanges = useMemo(
    () => JSON.stringify(content) !== savedSnapshot,
    [content, savedSnapshot],
  );

  const newRegistrationsCount = useMemo(
    () => registrations.filter((item) => item.status === "neu").length,
    [registrations],
  );

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoginError(null);
    setIsLoggingIn(true);
    try {
      const response = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const data = (await response.json()) as {
        ok?: boolean;
        error?: string;
        authenticated?: boolean;
        supabaseConfigured?: boolean;
      };
      if (!response.ok || !data.ok) {
        setLoginError(data.error ?? "Anmeldung fehlgeschlagen.");
        return;
      }
      setPassword("");
      setAuthenticated(true);
      if (typeof data.supabaseConfigured === "boolean") {
        setSupabaseConfigured(data.supabaseConfigured);
      }
      await loadWorkspaceData();
    } catch {
      setLoginError("Netzwerkfehler bei der Anmeldung.");
    } finally {
      setIsLoggingIn(false);
    }
  }

  async function handleLogout() {
    try {
      await fetch("/api/admin/login", { method: "DELETE" });
    } finally {
      setAuthenticated(false);
      setRegistrations([]);
      setToast(null);
    }
  }

  async function handleSaveContent() {
    setIsSavingContent(true);
    setToast(null);
    try {
      const payload = sanitizeContentForSave(content);
      const response = await fetch("/api/admin/content", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await response.json()) as {
        ok?: boolean;
        error?: string;
        content?: SiteContent;
      };

      if (response.status === 401) {
        setAuthenticated(false);
        setLoginError("Deine Sitzung ist abgelaufen. Bitte erneut anmelden.");
        return;
      }

      if (!response.ok || !data.ok) {
        showToast("error", data.error ?? "Speichern fehlgeschlagen.");
        return;
      }

      const persisted = data.content ?? payload;
      setContent(persisted);
      setSavedSnapshot(JSON.stringify(persisted));
      showToast(
        "success",
        "Gespeichert — Änderungen sind sofort auf der Webseite live!",
      );
    } catch {
      showToast("error", "Netzwerkfehler beim Speichern der Inhalte.");
    } finally {
      setIsSavingContent(false);
    }
  }

  /* ------------------------------------------------------------------------ */
  /* LOADING STATE                                                            */
  /* ------------------------------------------------------------------------ */
  if (authLoading) {
    return (
      <main className="flex min-h-screen items-center justify-center px-4">
        <div className="rounded-[24px] border border-[#111111]/10 bg-[#FFFFFF] px-8 py-6 text-center">
          <p className="font-display text-xl tracking-wider text-[#111111] uppercase">
            ROHDE · MANAGEMENT
          </p>
          <p className="mt-2 text-sm text-[#757575]">Sitzung wird geprüft...</p>
        </div>
      </main>
    );
  }

  /* ------------------------------------------------------------------------ */
  /* SETUP REQUIRED STATE (!configured)                                       */
  /* ------------------------------------------------------------------------ */
  if (!configured) {
    return (
      <main className="flex min-h-screen items-center justify-center px-4 py-12">
        <div className="w-full max-w-xl rounded-[24px] border border-[#111111]/10 bg-[#FFFFFF] p-7 sm:p-9">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FE7D21]/15 text-[#FE7D21]">
              <ShieldAlert className="h-6 w-6" aria-hidden="true" />
            </div>
            <div>
              <p className="text-xs font-semibold tracking-widest text-[#757575] uppercase">
                Ersteinrichtung erforderlich
              </p>
              <h1 className="font-display text-2xl tracking-wide text-[#111111] uppercase sm:text-3xl">
                ROHDE ADMIN · SETUP
              </h1>
            </div>
          </div>

          <p className="mt-5 text-sm leading-relaxed text-[#757575]">
            Der Management-Bereich ist noch nicht freigeschaltet. Hinterlege die
            folgenden Umgebungsvariablen in deiner{" "}
            <code className="rounded bg-[#ECF0F1] px-1.5 py-0.5 font-mono text-xs text-[#111111]">
              .env.local
            </code>{" "}
            (lokal) bzw. in den Environment Settings auf{" "}
            <strong className="text-[#111111]">Render</strong> und starte den
            Server neu:
          </p>

          <div className="mt-5 space-y-2.5 rounded-2xl bg-[#111111] p-4 font-mono text-xs text-[#ECF0F1]">
            <div>
              <span className="text-[#FE7D21]">ADMIN_PASSWORD</span>
              =dein-sicheres-passwort
            </div>
            <div>
              <span className="text-[#FE7D21]">SUPABASE_URL</span>
              =https://dein-projekt.supabase.co
            </div>
            <div>
              <span className="text-[#FE7D21]">SUPABASE_SERVICE_ROLE_KEY</span>
              =eyJ...
            </div>
          </div>

          <ul className="mt-5 space-y-2 text-xs text-[#757575]">
            <li>
              <strong className="text-[#111111]">ADMIN_PASSWORD:</strong>{" "}
              Schützt den Login zum Management-Bereich.
            </li>
            <li>
              <strong className="text-[#111111]">
                SUPABASE_URL &amp; SUPABASE_SERVICE_ROLE_KEY:
              </strong>{" "}
              Ermöglichen das Live-Speichern von Preisen, Ferienkursen und
              Online-Anmeldungen.
            </li>
          </ul>

          <div className="mt-7 flex flex-wrap items-center justify-between gap-3 border-t border-[#111111]/10 pt-5">
            <a
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-wider text-[#111111] uppercase transition-colors hover:text-[#FE7D21]"
            >
              Zurück zur Website
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center gap-2 rounded-full bg-[#111111] px-5 py-2.5 text-xs font-semibold tracking-wider text-[#ECF0F1] uppercase transition-colors hover:bg-[#FE7D21] hover:text-[#FFFFFF]"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              Status neu prüfen
            </button>
          </div>
        </div>
      </main>
    );
  }

  /* ------------------------------------------------------------------------ */
  /* LOGIN VIEW (!authenticated)                                              */
  /* ------------------------------------------------------------------------ */
  if (!authenticated) {
    return (
      <main className="flex min-h-screen items-center justify-center px-4 py-12">
        <div className="w-full max-w-md rounded-[24px] border border-[#111111]/10 bg-[#FFFFFF] p-7 sm:p-9">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-2 rounded-full bg-[#111111] px-3.5 py-1.5 text-[11px] font-semibold tracking-widest text-[#ECF0F1] uppercase">
              <Lock className="h-3.5 w-3.5 text-[#FE7D21]" aria-hidden="true" />
              Geschützter Bereich
            </span>
            <a
              href="/"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#757575] transition-colors hover:text-[#111111]"
            >
              Website
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </div>

          <h1 className="mt-6 font-display text-3xl tracking-wide text-[#111111] uppercase">
            ROHDE ADMIN
          </h1>
          <p className="mt-1.5 text-sm text-[#757575]">
            Melde dich an, um Anmeldungen einzusehen und Inhalte der Fahrschule
            live zu aktualisieren.
          </p>

          {loginError && (
            <div
              role="alert"
              className="mt-5 flex items-start gap-2.5 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
            >
              <AlertCircle
                className="mt-0.5 h-4 w-4 shrink-0 text-red-600"
                aria-hidden="true"
              />
              <span>{loginError}</span>
            </div>
          )}

          <form onSubmit={handleLogin} className="mt-6 space-y-5">
            <div>
              <label
                htmlFor="admin-password"
                className="mb-1.5 block text-xs font-semibold tracking-wider text-[#757575] uppercase"
              >
                Admin-Passwort
              </label>
              <div className="relative">
                <input
                  id="admin-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Passwort eingeben"
                  className="w-full rounded-xl border border-[#111111]/15 bg-[#FFFFFF] py-3 pr-12 pl-4 text-sm text-[#111111] placeholder:text-[#757575]/70 focus:border-[#FE7D21] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={
                    showPassword ? "Passwort verbergen" : "Passwort anzeigen"
                  }
                  className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-lg p-2 text-[#757575] transition-colors hover:bg-[#ECF0F1] hover:text-[#111111]"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoggingIn || !password}
              className="flex w-full items-center justify-center gap-2 rounded-full bg-[#111111] px-6 py-3.5 text-xs font-semibold tracking-widest text-[#ECF0F1] uppercase transition-colors hover:bg-[#FE7D21] hover:text-[#FFFFFF] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isLoggingIn ? "Wird angemeldet..." : "Anmelden"}
            </button>
          </form>
        </div>
      </main>
    );
  }

  /* ------------------------------------------------------------------------ */
  /* AUTHENTICATED WORKSPACE                                                  */
  /* ------------------------------------------------------------------------ */
  const tabs: Array<{
    id: AdminTabId;
    label: string;
    icon: typeof Inbox;
    badge?: number;
  }> = [
    {
      id: "anmeldungen",
      label: "Anmeldungen",
      icon: Inbox,
      badge: newRegistrationsCount,
    },
    { id: "stammdaten", label: "Stammdaten", icon: Building2 },
    { id: "klassen", label: "Klassen & Preise", icon: Car },
    { id: "ferienkurse", label: "Ferienkurse", icon: Calendar },
    { id: "fahrlehrer", label: "Fahrlehrer", icon: User },
    { id: "faqs", label: "FAQs", icon: HelpCircle },
    { id: "bewertungen", label: "Bewertungen", icon: Star },
  ];

  return (
    <div className="min-h-screen bg-[#ECF0F1] pb-16 text-[#111111]">
      {/* Sticky Top Bar */}
      <header className="sticky top-0 z-40 border-b border-[#FFFFFF]/10 bg-[#111111] text-[#ECF0F1]">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-display text-lg tracking-wider text-[#ECF0F1] uppercase sm:text-xl">
              ROHDE · MANAGEMENT
            </span>

            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-semibold ${
                supabaseConfigured
                  ? "border-emerald-400/30 bg-emerald-500/15 text-emerald-300"
                  : "border-[#FE7D21]/40 bg-[#FE7D21]/20 text-[#FFB47A]"
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  supabaseConfigured ? "bg-emerald-400" : "bg-[#FE7D21]"
                }`}
                aria-hidden="true"
              />
              {supabaseConfigured ? "Live verbunden" : "Nur Vorschau"}
            </span>

            {hasUnsavedChanges && (
              <span className="inline-flex items-center rounded-full bg-[#FE7D21]/20 px-3 py-1 text-[11px] font-semibold text-[#FFB47A]">
                Ungespeicherte Änderungen
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={isSavingContent}
              onClick={() => {
                void handleSaveContent();
              }}
              className="inline-flex items-center gap-2 rounded-full bg-[#FE7D21] px-4 py-2 text-xs font-semibold tracking-wider text-[#FFFFFF] uppercase transition-colors hover:bg-[#E56910] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSavingContent ? (
                <>
                  <RefreshCw
                    className="h-3.5 w-3.5 animate-spin"
                    aria-hidden="true"
                  />
                  Speichert...
                </>
              ) : (
                <>
                  <Save className="h-3.5 w-3.5" aria-hidden="true" />
                  Speichern &amp; Live schalten
                </>
              )}
            </button>

            <a
              href="/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-full border border-[#ECF0F1]/20 px-3.5 py-2 text-xs font-semibold text-[#ECF0F1] transition-colors hover:border-[#ECF0F1]/50 hover:bg-[#FFFFFF]/10"
            >
              Website ↗
            </a>

            <button
              type="button"
              onClick={() => {
                void handleLogout();
              }}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#ECF0F1]/20 px-3.5 py-2 text-xs font-semibold text-[#ECF0F1] transition-colors hover:border-red-400/50 hover:bg-red-500/20 hover:text-red-200"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              Abmelden
            </button>
          </div>
        </div>
      </header>

      {/* Toast Feedback Banner */}
      {toast && (
        <div className="mx-auto max-w-7xl px-4 pt-4 sm:px-6 lg:px-8">
          <div
            role={toast.type === "error" ? "alert" : "status"}
            className={`flex items-center justify-between gap-3 rounded-2xl border px-4 py-3.5 text-sm font-medium ${
              toast.type === "success"
                ? "border-emerald-300 bg-emerald-50 text-emerald-900"
                : "border-red-300 bg-red-50 text-red-900"
            }`}
          >
            <div className="flex items-center gap-2.5">
              {toast.type === "success" ? (
                <CheckCircle2
                  className="h-5 w-5 shrink-0 text-emerald-600"
                  aria-hidden="true"
                />
              ) : (
                <AlertCircle
                  className="h-5 w-5 shrink-0 text-red-600"
                  aria-hidden="true"
                />
              )}
              <span>{toast.message}</span>
            </div>
            <button
              type="button"
              onClick={() => setToast(null)}
              aria-label="Meldung schließen"
              className="rounded-lg p-1 opacity-70 transition-opacity hover:opacity-100"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {/* Horizontal Tab Navigation */}
      <nav
        aria-label="Verwaltungsbereiche"
        className="mx-auto max-w-7xl px-4 pt-6 sm:px-6 lg:px-8"
      >
        <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-2">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex shrink-0 items-center gap-2 rounded-full px-4 py-2.5 text-xs font-semibold tracking-wider uppercase transition-colors ${
                  isActive
                    ? "bg-[#111111] text-[#ECF0F1]"
                    : "border border-[#111111]/10 bg-[#FFFFFF] text-[#111111] hover:border-[#111111]/30"
                }`}
              >
                <Icon
                  className={`h-4 w-4 ${isActive ? "text-[#FE7D21]" : "text-[#757575]"}`}
                  aria-hidden="true"
                />
                <span>{tab.label}</span>
                {typeof tab.badge === "number" && tab.badge > 0 && (
                  <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-[#FE7D21] px-1.5 py-0.5 text-[11px] font-bold text-[#FFFFFF] tabular-nums">
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </nav>

      {/* Main Content Area */}
      <main className="mx-auto max-w-7xl px-4 pt-5 sm:px-6 lg:px-8">
        {activeTab === "anmeldungen" && (
          <RegistrationsTab
            registrations={registrations}
            supabaseConfigured={supabaseConfigured}
            isLoading={isLoadingRegistrations}
            onRefresh={refreshRegistrations}
            onUpdated={(updated) =>
              setRegistrations((prev) =>
                prev.map((item) => (item.id === updated.id ? updated : item)),
              )
            }
            onDeleted={(id) =>
              setRegistrations((prev) => prev.filter((item) => item.id !== id))
            }
            onNotify={showToast}
          />
        )}

        {activeTab === "stammdaten" && (
          <StammdatenTab content={content} onChange={setContent} />
        )}

        {activeTab === "klassen" && (
          <LicenseClassesTab
            classes={content.licenseClasses}
            onChange={setContent}
          />
        )}

        {activeTab === "ferienkurse" && (
          <HolidayCoursesTab
            sessions={content.theorySchedule}
            defaultInstructorName={content.instructor.name}
            onChange={setContent}
          />
        )}

        {activeTab === "fahrlehrer" && (
          <InstructorTab
            instructor={content.instructor}
            onChange={setContent}
          />
        )}

        {activeTab === "faqs" && (
          <FaqsTab faqs={content.faqs} onChange={setContent} />
        )}

        {activeTab === "bewertungen" && (
          <TestimonialsTab
            testimonials={content.testimonials}
            onChange={setContent}
          />
        )}
      </main>
    </div>
  );
}
