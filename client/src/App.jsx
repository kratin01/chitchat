import { useEffect, useRef, useState } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { Toaster, toast } from "react-hot-toast";
import { api } from "./api";
import { Brand } from "./components/Characters";
import Auth from "./pages/Auth";
import Home from "./pages/home/Home";

export default function App() {
  const sessions = useRef(null);
  const [me, setMe] = useState();
  const [issue, setIssue] = useState("");
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    // Discard the old cached profile. The HttpOnly cookie is the session authority.
    try { localStorage.removeItem("chat-user"); } catch { /* Storage is optional. */ }
    const controller = new AbortController();
    api("/auth/me", {signal:controller.signal}).then(data => setMe(data.signedOut ? null : data)).catch(error => {
      if (controller.signal.aborted) return;
      if (error.status === 401) setMe(null);
      else setIssue(error.message);
    });
    const expire = () => {setMe(null);toast.error("Your session ended. Sign in again.",{id:"expired"});};
    const channel = typeof BroadcastChannel === "function" && new BroadcastChannel("chitchat-session");
    sessions.current = channel;
    if (channel) channel.onmessage = () => window.location.reload();
    window.addEventListener("chat-expired", expire);
    return () => {controller.abort();if(channel) channel.close();window.removeEventListener("chat-expired", expire);};
  }, [attempt]);

  function changeAccount(value) {
    setMe(value);
    if (sessions.current) sessions.current.postMessage("refresh");
    if (!value) window.location.replace("/login");
  }
  return <>
    <Toaster position="top-center" toastOptions={{duration:3200}}/>
    {me === undefined ? <main className="center"><Brand/><p role="status">{issue || "Connecting to ChitChat…"}</p>
      {issue && <button className="btn" onClick={() => {setIssue(""); setAttempt(a=>a+1);}}>Try again</button>}
    </main> :
    <Routes>
      <Route path="/" element={me ? <Home key={me._id} me={me} setMe={setMe} signOutAccount={()=>changeAccount(null)}/> : <Navigate to="/login" replace/>}/>
      {["/login","/signup"].map(path => <Route key={path} path={path} element={me ? <Navigate to="/" replace/> :
        <Auth key={path} signup={path === "/signup"} setMe={changeAccount}/>}/>)}
      <Route path="*" element={<Navigate replace to="/"/>}/>
    </Routes>}
  </>;
}
