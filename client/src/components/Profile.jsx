import { useEffect, useRef, useState } from "react";
import { FiCheck, FiX } from "react-icons/fi";
import { toast } from "react-hot-toast";
import { api } from "../api";
import { avatarIndex } from "../avatar";
import { Avatar, Character } from "./Characters";
import GoogleButton from "./GoogleButton";

export default function Profile({ me, setMe, close }) {
  const node = useRef(null);
  const [avatar, choose] = useState(me.avatar);
  const [name, setName] = useState(me.fullName);
  const [error,setError] = useState("");
  const [linking,setLinking] = useState(false);
  const [busy,setBusy] = useState(false);
  useEffect(() => {
    const modal = node.current;
    modal.showModal();
    return () => modal.close();
  }, []);
  async function update(credential) {
    if (busy) return;
    setBusy(true); setError("");
    try {
      const result = credential
        ? await api("/auth/google/link", {body:{credential}})
        : await api("/users/me", {method:"PATCH", body:{fullName:name,avatar}});
      setMe(result);
      toast.success(credential ? "Google connected" : "Profile updated");
      if (!credential) close();
    } catch (e) { setError(e.message); if (e.status === 401) setLinking("expired"); }
    finally {setBusy(false);}
  }
  return <dialog ref={node} onCancel={close} aria-labelledby="profile-title" className="profile">
    <div className="row"><h2 id="profile-title">Your profile</h2><button className="icon" aria-label="Close profile" onClick={close}><FiX/></button></div>
    <div className="profile-id"><Avatar person={{...me,avatar}} size={72}/><span>@{me.username}</span></div>
    <form onSubmit={e => {e.preventDefault();update();}}>
      <label className="field">Display name<input className="control" value={name} onChange={e=>setName(e.target.value)} maxLength={60} required/></label>
      <fieldset><legend>Choose an avatar</legend><div className="picker">
        {Array.from({length:12},(_,i)=><button key={i} type="button" aria-label={"Avatar "+(i+1)}
          aria-pressed={i===(avatar ?? (me.profilePic ? -1 : avatarIndex(me)))} onClick={() => choose(i)}>
          <Character index={i}/>
        </button>)}
      </div></fieldset>
      {me.profilePic && <button type="button" className="link" onClick={()=>choose(null)}>Use Google photo</button>}
      <button type="submit" className="btn" disabled={busy || !name.trim()}>Save changes</button>
    </form>
    {error && <p className="error" role="alert">{error}</p>}
    <div className="connections">{me.googleLinked ? <span><FiCheck/> Google connected</span> :
      linking === "expired" ? <button className="link" onClick={()=>window.location.reload()}>Refresh Google sign-in</button> :
      linking ? <><p>Connect Google to this profile to keep your chats when signing in with Google.</p>
        <GoogleButton link onCredential={update} busy={busy}/></> :
        <button className="link" onClick={() => setLinking(true)}>Connect Google account</button>}
    </div>
  </dialog>;
}
