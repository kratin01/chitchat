import { useState } from "react";
import { Link } from "react-router-dom";
import { FiArrowRight, FiAtSign, FiEye, FiEyeOff, FiLock, FiUser } from "react-icons/fi";
import { Brand, Friends } from "../components/Characters";
import GoogleButton from "../components/GoogleButton";
import { api } from "../api";

function Field({ label, icon:Icon, type="text", ...props }) {
  const [reveal, setReveal] = useState(false);
  return <label className="field">
    <span>{label}</span>
    <span className="control">
      <Icon aria-hidden="true"/>
      <input {...props} required type={reveal ? "text" : type}/>
      {type === "password" && <button type="button" className="icon" aria-label={(reveal ? "Hide " : "Show ") + label.toLowerCase()} onClick={() => setReveal(!reveal)}>
        {reveal ? <FiEyeOff/> : <FiEye/>}
      </button>}
    </span>
  </label>;
}

export default function Auth({ signup, setMe }) {
  const [pending, setPending] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [expired, setExpired] = useState(false);
  const creating = signup || pending;
  async function send(path, body) {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const result = await api("/auth/" + path, { body });
      if (result.setup) setPending({ credential:body.credential, name:result.fullName });
      else setMe(result);
    } catch (e) {
      setError(e.message);
      if (path === "google" && e.status === 401) { setPending(null); setExpired(true); }
    } finally { setBusy(false); }
  }
  function submit(event) {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget));
    data.username = data.username.trim();
    if (pending) return send("google", { ...data, usePhoto: data.usePhoto === "on", credential:pending.credential });
    if (signup && data.password !== data.confirmpassword) return setError("The passwords don’t match.");
    send(signup ? "signup" : "login", data);
  }
  return <main className="auth">
    <section className="poster">
      <Brand/>
      <div className="poster-copy">
        <h2>Say hi.<br/>Stay close<span>.</span></h2>
        <Friends/>
      </div>
    </section>
    <section className="welcome">
      <div className="sheet">
        <h1>{pending ? "Make it yours" : signup ? "Create an account" : "Welcome back"}</h1>
        <p className="sub">{pending ? "Choose the name and username your contacts will see." :
          signup ? "Pick a username your friends can find." : "Sign in to pick up where you left off."}</p>
        {!pending && <>
          {expired ? <button type="button" className="link" onClick={() => window.location.reload()}>Refresh Google sign-in</button> :
            <GoogleButton busy={busy} onCredential={credential => send("google", { credential })}/>}
          <div className="or">or {signup ? "create with a password" : "sign in with username"}</div>
        </>}
        <form onSubmit={submit} key={pending ? "google" : "password"}>
          {creating && <Field icon={FiUser} label="Display name" name="fullName" defaultValue={pending?.name} placeholder="Your name" autoComplete="name" maxLength={60}/>}
          <Field icon={FiAtSign} label="Username" name="username" placeholder={creating ? "Choose a username" : "Your username"} autoComplete="username"
            spellCheck={false} autoCapitalize="none" {...(creating ? { pattern:"[a-zA-Z0-9_.\\-]{3,30}", title:"3–30 letters, numbers, dots, underscores or dashes" } : {})}/>
          {pending ? <label className="checkbox"><input name="usePhoto" type="checkbox"/>Show my Google photo to other members</label> : <>
            <Field icon={FiLock} label="Password" name="password" type="password" placeholder={signup ? "At least 8 characters" : "Your password"}
              autoComplete={signup ? "new-password" : "current-password"} minLength={signup ? 8 : undefined}/>
            {signup && <Field icon={FiLock} name="confirmpassword" type="password" label="Confirm password" placeholder="Repeat your password" autoComplete="new-password"/>}
          </>}
          {error && <p role="alert" className="error">{error}</p>}
          <button disabled={busy} className="btn" type="submit">{busy ? "Please wait…" : creating ? "Create account" : "Sign in"} <FiArrowRight/></button>
        </form>
        {pending ? <p className="switch">Already have chats? <button className="link" onClick={() => {setPending(null);setError("");}}>Go back</button> and sign in with your password, then connect Google in your profile.</p> :
          <p className="switch">{signup ? "Already have an account? " : "New to ChitChat? "}
            <Link to={signup ? "/login" : "/signup"}>{signup ? "Sign in" : "Create account"}</Link>
          </p>}
      </div>
    </section>
  </main>;
}
