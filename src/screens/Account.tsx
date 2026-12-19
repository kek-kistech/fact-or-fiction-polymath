import { useState, type FormEvent } from "react";
import { useStore } from "../store";
import { PRIVACY_URL } from "../platform/config";
import { Button, Sheet } from "../components/ui";

type Mode = "create" | "signin";

const STATUS_TEXT = {
  idle: "Signed in",
  syncing: "Saving…",
  saved: "Progress saved to your account",
  offline: "Offline. Your progress will save when you reconnect.",
} as const;

/** Optional account for saving progress across devices. Only rendered when cloud save is configured. */
export function AccountSheet({ open, onClose, toast }: { open: boolean; onClose: () => void; toast: (m: string) => void }) {
  const { cloud } = useStore();
  const [mode, setMode] = useState<Mode>("create");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmSent, setConfirmSent] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const removeAccount = async () => {
    setBusy(true);
    setError(null);
    try {
      await cloud.deleteAccount();
      toast("Account deleted. Your progress stays on this device.");
      close();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't delete the account. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const close = () => {
    setError(null);
    setConfirmSent(false);
    setConfirmDelete(false);
    setPassword("");
    onClose();
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setError(null);
    if (mode === "create" && password.length < 8) {
      setError("Use at least 8 characters for your password.");
      return;
    }
    setBusy(true);
    try {
      if (mode === "create") {
        const result = await cloud.createAccount(email.trim(), password);
        if (result === "confirm-email") {
          setConfirmSent(true);
          setMode("signin");
          setPassword("");
          return;
        }
        toast("Account created. Your progress is saved.");
      } else {
        await cloud.signIn(email.trim(), password);
        toast("Signed in. Progress from both devices is combined.");
      }
      close();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const field =
    "mt-1.5 block min-h-12 w-full rounded-xl border border-ash bg-obsidian px-3.5 text-base text-parchment placeholder:text-ash focus:border-brass focus:outline-none focus-visible:ring-2 focus-visible:ring-brass/40";

  if (cloud.email) {
    return (
      <Sheet open={open} onClose={close} title="Your account">
        <p className="text-sm text-stone">Signed in as</p>
        <p className="mt-0.5 break-all font-semibold text-parchment">{cloud.email}</p>
        <p role="status" className="mt-3 text-sm text-stone">
          {STATUS_TEXT[cloud.status]}
        </p>
        <Button
          variant="secondary"
          className="mt-5 w-full"
          onClick={async () => {
            await cloud.signOut();
            toast("Signed out. Your progress stays on this device.");
            close();
          }}
        >
          Sign out
        </Button>

        <div className="mt-6 border-t border-ash/60 pt-4">
          {!confirmDelete ? (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="min-h-12 w-full rounded-xl text-sm font-semibold text-parchment underline decoration-terracotta decoration-2 underline-offset-4 hover:bg-terracotta/10"
            >
              Delete account
            </button>
          ) : (
            <div role="alertdialog" aria-labelledby="delete-title" aria-describedby="delete-body" className="rounded-xl border border-terracotta/60 bg-terracotta/10 p-4">
              <p id="delete-title" className="font-semibold text-parchment">
                Delete your account?
              </p>
              <p id="delete-body" className="mt-1 text-sm leading-relaxed text-stone">
                Your email and saved progress are removed from our servers for good. Progress on this device stays until you reset it.
              </p>
              {error && (
                <p role="alert" className="mt-2 text-sm text-parchment">
                  {error}
                </p>
              )}
              <div className="mt-3 flex gap-2.5">
                <Button variant="fiction" className="flex-1 bg-terracotta! hover:bg-terracotta/85!" disabled={busy} onClick={removeAccount}>
                  {busy ? "Deleting…" : "Delete for good"}
                </Button>
                <Button variant="ghost" className="text-stone!" onClick={() => setConfirmDelete(false)}>
                  Keep it
                </Button>
              </div>
            </div>
          )}
        </div>
      </Sheet>
    );
  }

  return (
    <Sheet open={open} onClose={close} title={mode === "create" ? "Save your progress" : "Sign in"}>
      <p className="text-sm leading-relaxed text-stone">
        {mode === "create"
          ? "Optional. A free account keeps your streak, XP and collection safe, and lets you continue on another device."
          : "Sign in to combine this device's progress with your account."}
      </p>

      {confirmSent && (
        <p role="status" className="mt-3 rounded-xl border border-brass/30 bg-brass/10 p-3 text-sm text-parchment">
          Check your inbox to confirm your email, then sign in here.
        </p>
      )}

      <form className="mt-4" onSubmit={submit} noValidate>
        <label className="block text-sm font-medium text-parchment">
          Email
          <input
            type="email"
            inputMode="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={field}
            placeholder="you@example.com"
          />
        </label>
        <label className="mt-3 block text-sm font-medium text-parchment">
          Password
          <input
            type="password"
            autoComplete={mode === "create" ? "new-password" : "current-password"}
            required
            minLength={mode === "create" ? 8 : undefined}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={field}
            aria-describedby={mode === "create" ? "password-hint" : undefined}
          />
        </label>
        {mode === "create" && (
          <p id="password-hint" className="mt-1.5 text-xs text-stone">
            At least 8 characters.
          </p>
        )}

        {error && (
          <p role="alert" className="mt-3 rounded-xl border border-terracotta/60 bg-terracotta/15 p-3 text-sm text-parchment">
            {error}
          </p>
        )}

        <Button type="submit" className="mt-5 w-full" disabled={busy || !email || !password}>
          {busy ? "One moment…" : mode === "create" ? "Create account" : "Sign in"}
        </Button>
      </form>

      <button
        type="button"
        onClick={() => {
          setMode(mode === "create" ? "signin" : "create");
          setError(null);
        }}
        className="mt-3 min-h-12 w-full text-sm font-semibold text-brass hover:text-brass-soft"
      >
        {mode === "create" ? "Already have an account? Sign in" : "New here? Create an account"}
      </button>

      <p className="mt-2 text-center text-xs leading-relaxed text-stone">
        We store only your email and game progress.{" "}
        <a href={PRIVACY_URL} target="_blank" rel="noreferrer" className="underline underline-offset-2">
          Privacy policy
        </a>
      </p>
    </Sheet>
  );
}
