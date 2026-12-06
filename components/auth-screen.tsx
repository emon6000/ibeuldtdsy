import { Compass, MountainSnow, LockKeyhole, ArrowRight } from "lucide-react";
import { Form } from "./forms";
export function Brand() {
  return (
    <div className="brand">
      <span className="brandmark">
        <MountainSnow size={25} strokeWidth={1.9} />
      </span>
      <span>
        IELTS <b>Journey</b>
      </span>
    </div>
  );
}
export function AuthScreen({
  register,
  full,
}: {
  register: boolean;
  full: boolean;
}) {
  const signup = register && !full;
  return (
    <div className="authpage">
      <header className="authhead">
        <Brand />
        <span>
          <LockKeyhole size={14} /> Private workspace
        </span>
      </header>
      <main className="authmain">
        <section className="authart">
          <div className="arttop">
            <Compass size={19} /> ACADEMIC IELTS
          </div>
          <h1>
            Your IELTS
            <br />
            journey begins here<span>.</span>
          </h1>
          <p>
            A personal space for practice, vocabulary,
            <br />
            and progress across all four skills.
          </p>
          <div className="landscape" />
          <div className="artcaption">
            <MountainSnow size={16} /> LISTENING · READING · WRITING · SPEAKING
          </div>
        </section>
        <section className="authform">
          <div className="eyebrow">
            <i />
            {signup ? "GET STARTED" : "YOUR WORKSPACE"}
          </div>
          <h2>{signup ? "Create your account" : "Welcome back"}</h2>
          <p>
            {signup
              ? "Set up your private study workspace."
              : "Sign in to continue your study journey."}
          </p>
          <Form
            key={signup ? "join" : "login"}
            action={signup ? "register" : "login"}
            label={signup ? "Create account" : "Sign in"}
          >
            {signup && (
              <label>
                Display name
                <input
                  name="name"
                  required
                  autoComplete="given-name"
                  maxLength={80}
                />
              </label>
            )}
            <label>
              Email address
              <input
                type="email"
                name="email"
                placeholder="you@example.com"
                autoComplete="email"
                required
              />
            </label>
            <label>
              Password
              <input
                name="password"
                type="password"
                placeholder={
                  signup ? "At least 12 characters" : "Enter your password"
                }
                autoComplete={signup ? "new-password" : "current-password"}
                minLength={signup ? 12 : 1}
                maxLength={160}
                required
              />
            </label>
          </Form>
          {!full && (
            <div className="authswitch">
              {signup ? "Already have an account?" : "New to IELTS Journey?"}{" "}
              <a href={signup ? "/" : "/?register=1"}>
                {signup ? "Sign in" : "Create account"} <ArrowRight size={13} />
              </a>
            </div>
          )}
        </section>
      </main>
      <footer className="authfoot">
        <span>IELTS Journey</span>
        <span>Personal study workspace</span>
      </footer>
    </div>
  );
}
