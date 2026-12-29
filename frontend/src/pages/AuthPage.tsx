import { type FormEvent, useState } from "react";
import { Link } from "react-router-dom";
import { api, messageOf } from "../api";

interface Props {
  mode: "login" | "signup";
  onToken: (token: string) => void;
}

const AuthPage = ({ mode, onToken }: Props) => {
  const isSignup = mode === "signup";
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const email = String(form.get("email"));
    const password = String(form.get("password"));
    setError("");
    setBusy(true);
    try {
      const { jwt } = isSignup
        ? await api.signup({ name: String(form.get("name")), email, password })
        : await api.signin({ email, password });
      onToken(jwt);
    } catch (e) {
      setError(messageOf(e));
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-sm">
      <h1 className="mb-6 font-serif text-3xl">{isSignup ? "Create an account" : "Sign in"}</h1>
      <form onSubmit={submit} className="space-y-4">
        {isSignup && (
          <label className="block">
            <span className="mb-1 block text-sm font-medium">Name</span>
            <input name="name" autoComplete="name" required className="field" />
          </label>
        )}
        <label className="block">
          <span className="mb-1 block text-sm font-medium">Email</span>
          <input name="email" type="email" autoComplete="email" required className="field" />
        </label>
        <label className="block">
          <span className="mb-1 block text-sm font-medium">Password</span>
          <input
            name="password"
            type="password"
            autoComplete={isSignup ? "new-password" : "current-password"}
            minLength={isSignup ? 6 : undefined}
            required
            className="field"
          />
        </label>
        {error && <p role="alert" className="text-red-700">{error}</p>}
        <button disabled={busy} className="button w-full">{isSignup ? "Create account" : "Sign in"}</button>
      </form>
      <p className="mt-6 text-muted">
        {isSignup ? "Already have an account? " : "New here? "}
        <Link to={isSignup ? "/login" : "/signup"} className="text-accent underline">
          {isSignup ? "Sign in" : "Create an account"}
        </Link>
      </p>
    </div>
  );
};

export default AuthPage;
