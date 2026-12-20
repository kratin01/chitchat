import { useEffect, useRef, useState } from "react";
import { FiExternalLink } from "react-icons/fi";
import { api } from "../api";

const live = "https://chitchat-g8ts.onrender.com";
let script;
function googleLibrary() {
  if (window.google?.accounts?.id) return Promise.resolve();
  if (!script) script = new Promise((resolve, reject) => {
    const tag = document.createElement("script");
    tag.src = "https://accounts.google.com/gsi/client";
    tag.async = true;
    tag.onload = resolve;
    tag.onerror = () => { script = null; tag.remove(); reject(new Error("Google unavailable")); };
    document.head.append(tag);
  });
  return script;
}

export default function GoogleButton({ onCredential, busy, link = false }) {
  const slot = useRef(null);
  const callback = useRef(onCredential);
  callback.current = onCredential;
  const [state,setState] = useState("loading");
  const [attempt,retry] = useState(0);
  const local = window.location.origin !== live && !import.meta.env.VITE_GOOGLE_LOCAL;
  useEffect(() => {
    if (local) return;
    let mounted = true;
    const controller = new AbortController();
    const node = slot.current;
    const timeout = setTimeout(() => { if (mounted) setState("failed"); }, 14000);
    async function mount() {
      const config = await api("/auth/google", {signal:controller.signal});
      if (!mounted) return;
      if (!config.enabled) { clearTimeout(timeout); setState("disabled"); return; }
      await googleLibrary();
      if (!mounted) return;
      const google = window.google.accounts.id;
      google.initialize({
        client_id: config.clientId, nonce: config.nonce, auto_select: false, ux_mode: "popup",
        callback: ({credential}) => { if (mounted) callback.current(credential); },
      });
      node.replaceChildren();
      google.renderButton(node, {
        theme:"outline", size:"large", type:"standard", shape:"pill",
        text: link ? "signin_with" : "continue_with", width: Math.min(node.clientWidth, 400),
      });
      clearTimeout(timeout);
      setState("ready");
    }
    mount().catch(() => { if (mounted) setState("failed"); });
    return () => { mounted = false; clearTimeout(timeout); controller.abort(); };
  }, [attempt, link, local]);

  if (local) return link ? <span>Google linking is available on the live site.</span> : <a className="local-google" href={live + "/login"} target="_blank" rel="noreferrer">Use Google on the live site <FiExternalLink/></a>;
  return <div className="google" aria-busy={busy || state === "loading"}>
    <div ref={slot} className="google-slot" inert={busy ? "" : undefined}/>
    {state === "loading" && <span>Loading Google sign-in…</span>}
    {state === "failed" && <button type="button" className="link" onClick={() => {setState("loading");retry(v=>v+1);}}>Google unavailable · Retry</button>}
    {state === "disabled" && <span>Google sign-in is currently unavailable.</span>}
  </div>;
}
