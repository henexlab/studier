import React, { useEffect, useState } from "react";
import { supabase, supabaseReady } from "./lib/supabase";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import ForgotPasswordPage from "./pages/ForgotPasswordPage";
import PrivacyPolicyPage from "./pages/PrivacyPolicyPage";
import StudyListPage from "./pages/StudyListPage";
import StudyBuilderPage from "./pages/StudyBuilderPage";
import DashboardPage from "./pages/DashboardPage";
import GuidePage from "./pages/GuidePage";
import VersionHistoryPage from "./pages/VersionHistoryPage";
import AccountPage from "./pages/AccountPage";
import ToneGuidePage from "./pages/tonetest/ToneGuidePage";
import PreviewRunnerPage from "./pages/PreviewRunnerPage";
import ToneBuilderPage from "./pages/tonetest/ToneBuilderPage";
import PublicTestRouter from "./pages/tonetest/PublicTestRouter";
import ConsentPage, { hasLocalConsent, hasProfileConsent } from "./pages/ConsentPage";
import NotFoundPage from "./pages/NotFoundPage";

function parsePath() {
  const parts = window.location.pathname.split("/").filter(Boolean);
  return { parts, first: parts[0] || "" };
}

function navigateTo(path) {
  window.history.pushState({}, "", path);
  window.dispatchEvent(new PopStateEvent("popstate"));
}

function isPlainLeftClick(event) {
  return event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
}

function sameUser(previousSession, nextSession) {
  return previousSession?.user?.id && nextSession?.user?.id && previousSession.user.id === nextSession.user.id;
}

export default function App() {
  const [{ parts, first }, setRoute] = useState(parsePath());
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [authChecked, setAuthChecked] = useState(!supabaseReady);
  const [profileChecked, setProfileChecked] = useState(false);
  const [isRecoverySession, setIsRecoverySession] = useState(false);

  useEffect(() => {
    const onPop = () => setRoute(parsePath());
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  useEffect(() => {
    function onDocumentClick(event) {
      if (!isPlainLeftClick(event)) return;
      const link = event.target.closest?.("a[href]");
      if (!link) return;
      if (link.target && link.target !== "_self") return;
      if (link.hasAttribute("download")) return;

      const url = new URL(link.href, window.location.origin);
      if (url.origin !== window.location.origin) return;
      if (url.pathname === window.location.pathname && url.search === window.location.search) return;

      event.preventDefault();
      navigateTo(`${url.pathname}${url.search}${url.hash}`);
    }

    document.addEventListener("click", onDocumentClick);
    return () => document.removeEventListener("click", onDocumentClick);
  }, []);

  useEffect(() => {
    if (!supabaseReady) return;
    let active = true;

    async function checkSession() {
      const { data } = await supabase.auth.getSession();
      if (!active) return;
      setSession(data.session || null);
      setAuthChecked(true);
    }

    checkSession();

    const { data: listener } = supabase.auth.onAuthStateChange((event, nextSession) => {
      setAuthChecked(true);

      // A recovery link signs the browser in with a short-lived session for
      // the sole purpose of setting a new password. Marking that state here,
      // separately from an ordinary sign-in, is what stops that session
      // landing in the signed-in app with the old password still active
      // before a new one is chosen. See Registration Step 7.
      if (event === "PASSWORD_RECOVERY") setIsRecoverySession(true);
      if (event === "SIGNED_OUT") setIsRecoverySession(false);

      setSession((previousSession) => {
        if (event === "SIGNED_OUT" || !nextSession) {
          setProfile(null);
          setProfileChecked(true);
          return null;
        }

        if (sameUser(previousSession, nextSession)) return nextSession;

        setProfile(null);
        setProfileChecked(false);
        return nextSession;
      });
    });

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!supabaseReady || !authChecked) return;
    let active = true;

    async function loadProfile() {
      if (!session?.user) {
        setProfile(null);
        setProfileChecked(true);
        return;
      }

      if (profile?.id === session.user.id) {
        setProfileChecked(true);
        return;
      }

      setProfileChecked(false);

      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", session.user.id)
        .maybeSingle();

      if (!active) return;

      if (error) {
        setProfile({ id: session.user.id, email: session.user.email, role: "user", display_name: null });
      } else {
        setProfile(data || { id: session.user.id, email: session.user.email, role: "user", display_name: null });
      }

      setProfileChecked(true);
    }

    loadProfile();
    return () => { active = false; };
  }, [authChecked, session?.user?.id]);

  if (!supabaseReady) {
    return (
      <main className="container narrow">
        <section className="card">
          <h1>Configuration needed</h1>
          <p>Database environment variables are missing.</p>
        </section>
      </main>
    );
  }

  // Readable by anyone, signed in or not, and before consent. Somebody
  // deciding whether to register needs to read it before they have an
  // account, and a participant deciding whether to answer has no account
  // at all.
  if (first === "privacy") return <PrivacyPolicyPage />;

  if (first === "test" && parts[1]) return <PublicTestRouter slug={parts[1]} />;

  if (first === "consent") {
    return <ConsentPage profile={profile} onAccepted={setProfile} />;
  }

  if (first === "register") {
    if (!hasLocalConsent()) return <ConsentPage />;
    return <RegisterPage />;
  }

  // Reachable without a consent check: someone locked out of their account
  // already has one, and already consented when they registered it.
  if (first === "forgot-password") return <ForgotPasswordPage />;
  // Old reset links from before the move to Neon land here; the reset now
  // works with an emailed code on the same page as "forgot password".
  if (first === "reset-password") return <ForgotPasswordPage />;

  const firstAppLoad = !authChecked || (session?.user && !profileChecked && !profile);

  if (firstAppLoad) {
    return (
      <div className="page-shell">
        <main className="container narrow">
          <section className="card">Loading...</section>
        </main>
      </div>
    );
  }

  if (!session || !profile) return <LoginPage />;
  if (!hasProfileConsent(profile)) return <ConsentPage profile={profile} onAccepted={setProfile} />;

  // The root, for someone signed in who has consented. It sits below the
  // three gates above and not with the public routes, because everything
  // it renders needs a profile: StudyListPage reads profile.role on its
  // first line of work, so reaching it with null is a blank page, not a
  // degraded one. That is exactly what happened on 8 September 2026 when
  // this line was first added above the gates.
  //
  // Sending a signed-in visitor here to the consent screen, which is what
  // the root did before that date, asked a question they had already
  // answered. It matters now because the home screen icon starts here.
  if (first === "") return <StudyListPage profile={profile} />;

  if (first === "guide") {
    if (parts[1] === "tone") return <ToneGuidePage profile={profile} />;
    return <GuidePage profile={profile} section={parts[1]} />;
  }
  if (first === "version-history") return <VersionHistoryPage profile={profile} />;
  if (first === "account") return <AccountPage profile={profile} onUpdated={setProfile} />;
  if (first === "preview" && parts[1]) return <PreviewRunnerPage profile={profile} studyId={parts[1]} />;
  if (first === "builder" && parts[1]) return <StudyBuilderPage profile={profile} studyId={parts[1]} />;
  if (first === "tone-builder" && parts[1]) return <ToneBuilderPage profile={profile} studyId={parts[1]} />;
  if (first === "dashboard" && parts[1]) return <DashboardPage profile={profile} studyId={parts[1]} />;
  if (first === "admin") return <StudyListPage profile={profile} />;

  // Every recognised route is listed above. Anything else, once signed in,
  // used to silently fall through to the test collection, which made a
  // stale bookmark or a typo look like a working page. Audit finding B3.
  return <NotFoundPage />;
}
