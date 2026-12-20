import { useEffect, useRef, useState } from "react";
import { FiEdit, FiLogOut, FiMoon, FiSun, FiVolume2, FiVolumeX, FiSearch, FiX, FiSettings } from "react-icons/fi";
import { toast } from "react-hot-toast";
import { api } from "../../api";
import { Avatar, Brand, Friends } from "../../components/Characters";
import Profile from "../../components/Profile";
import Thread from "../../components/Thread";
import { useInbox } from "../../hooks/useInbox";

function usePreference(key) {
  const [enabled,toggle] = useState(()=> {
    try {return localStorage.getItem(key)==="true";} catch {return false;}
  });
  return [enabled,()=>{try {localStorage.setItem(key,String(!enabled));} catch { /* Ignore disabled storage. */ } toggle(!enabled);}];
}

function previewTime(value) {
  const date = new Date(value);
  return date.toDateString() === new Date().toDateString()
    ? date.toLocaleTimeString([], {hour:"numeric",minute:"2-digit"})
    : date.toLocaleDateString([], {month:"short",day:"numeric"});
}

export default function Home({ me, setMe, signOutAccount }) {
  const [active,select] = useState(null);
  const [query,search] = useState("");
  const [filter,setFilter] = useState("All");
  const [dark,toggleDark] = usePreference("chitchat-dark");
  const [muted,toggleMute] = usePreference("chitchat-muted");
  const [edit,setEdit] = useState(false);
  const [drafts,setDrafts] = useState({});
  const box = useRef(null);
  const inbox = useInbox(me,setMe,active,muted);
  const { people, loading, problem, refresh, connected, online, typing } = inbox;
  const person = people.find(p=>p._id===active);
  const term = query.trim().toLowerCase().replace(/^@/,"");
  const filtered = people.filter(p => (filter==="All" || (filter==="Online" ? online.includes(p._id) : p.unread)) &&
    (p.fullName+" "+p.username).toLowerCase().includes(term)).sort((a,b)=>
      (b.latest?._id||"").localeCompare(a.latest?._id||"") || a.fullName.localeCompare(b.fullName));
  const total = people.reduce((n,p)=>n+p.unread,0);
  useEffect(() => {
    document.title = (total ? "("+total+") " : "")+"ChitChat · Messages";
    return () => {document.title="ChitChat · Messages";};
  },[total]);
  function start() {
    select(null); setFilter("All"); search("");
    requestAnimationFrame(()=>box.current?.focus());
  }
  async function signOut() {
    try {await api("/auth/logout",{body:{}});signOutAccount();}
    catch (e) {toast.error(e.message);}
  }
  return <main className={"workspace"+(dark ? " dark" : "")}>
    <div className="messenger" data-chat={!!person}>
      <aside className="side">
        <div className="side-top">
          <div className="row"><Brand/><div className="actions">
            <button className="icon" title={muted?"Enable sounds":"Mute sounds"} aria-label={muted?"Enable sounds":"Mute sounds"} onClick={toggleMute}>{muted?<FiVolumeX/>:<FiVolume2/>}</button>
            <button className="icon" title="Change theme" aria-label={dark?"Light mode":"Dark mode"} onClick={toggleDark}>{dark?<FiSun/>:<FiMoon/>}</button>
          </div></div>
          <div className="row inbox-title"><h1>Messages</h1><button className="icon new" aria-label="New chat" title="New chat" onClick={start}><FiEdit/></button></div>
          <label className="search"><FiSearch/><input ref={box} value={query} placeholder="Search name or username" aria-label="Search people"
            onChange={e=>search(e.target.value)} onKeyDown={e=>{if(e.key==="Enter" && filtered[0]) select(filtered[0]._id);if(e.key==="Escape")search("");}}/>
            {query && <button className="icon" onClick={()=>search("")} aria-label="Clear search"><FiX/></button>}
          </label>
          <div className="filters">
            {["All","Unread","Online"].map(name=><button key={name} aria-pressed={filter===name} onClick={()=>setFilter(name)}>{name}{name==="Unread" && total>0 ? " "+total : ""}</button>)}
          </div>
        </div>
        <div className="people">
          {!connected && !loading && <p role="status" className="hint">Reconnecting to live chat…</p>}
          {problem ? <p role="alert" className="hint">{problem} <button className="link" onClick={refresh}>Retry</button></p> :
            loading ? <p className="hint" role="status">Loading chats…</p> :
            !filtered.length && <p className="hint">{term?"No people match your search.":filter==="Online"?"Nobody is online right now.":filter==="Unread"?"You’re all caught up.":"Other members will appear here."}
              {(term || filter!=="All") && <button className="link" onClick={start}> Show all</button>}</p>}
          {filtered.map(p=>{
            const draft = drafts[p._id];
            const latest = p.latest;
            const onlineNow = online.includes(p._id);
            return <button key={p._id} className="person" aria-current={active===p._id} onClick={()=>select(p._id)}>
              <Avatar person={p} online={onlineNow}/>
              <span className="summary">
                <span className="row"><strong>{p.fullName}</strong>{latest && <time>{previewTime(latest.createdAt)}</time>}</span>
                <span className="row"><span className="preview">{typing[p._id] ? <em>Typing…</em> :
                  draft ? <><em>Draft · </em>{draft}</> : latest ? (latest.senderId === me._id ? "You · " : "") + latest.message : "@"+p.username}</span>
                  {p.unread>0 && <b className="badge">{p.unread}</b>}</span>
              </span>
            </button>;
          })}
        </div>
        <div className="account-bar">
          <button className="account" aria-label="Edit profile" onClick={()=>setEdit(true)}>
            <Avatar person={me} size={40} online={connected}/><span><strong>{me.fullName}</strong><small>@{me.username}</small></span><FiSettings/>
          </button>
          <button className="icon" aria-label="Sign out" title="Sign out" onClick={signOut}><FiLogOut/></button>
        </div>
      </aside>
      {person ? <Thread key={active} me={me} person={person} inbox={inbox} back={()=>select(null)}
        draft={drafts[active]||""} setDraft={text=>setDrafts(prev=>({...prev,[active]:text}))}/> :
        <section className="empty">
          <Friends/><h2>Who’s on your mind?</h2>
          <p>Choose someone from the list or search for a friend.</p>
          <button className="btn" onClick={start}><FiEdit/> Start a chat</button>
        </section>}
    </div>
    {edit && <Profile me={me} setMe={setMe} close={()=>setEdit(false)}/>}
  </main>;
}
