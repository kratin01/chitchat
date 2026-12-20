import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { FiArrowLeft, FiArrowDown, FiCheck, FiSend, FiSmile, FiX } from "react-icons/fi";
import { toast } from "react-hot-toast";
import { Avatar } from "./Characters";
import { api } from "../api";

const faces = ["😀","😂","🥹","😅","😉","😎","😍","🤔","🥳","😢","🤗","🤝","👍","🙌","🙏","👀","💜","❤️","✨","🔥","🎉","✅","👋","☕"];
function dayLabel(date) {
  const now = new Date();
  if (date.toDateString() === now.toDateString()) return "Today";
  now.setDate(now.getDate()-1);
  return date.toDateString() === now.toDateString() ? "Yesterday" : date.toLocaleDateString([], {dateStyle:"medium"});
}

export default function Thread({ me, person, inbox, back, draft, setDraft }) {
  const { thread, indicate, historyError, retry, earlier, receive, typing, online, connected } = inbox;
  const [sending,setSending] = useState(false);
  const [paging,setPaging] = useState(false);
  const [picker,setPicker] = useState(false);
  const [away,setAway] = useState(false);
  const scroller = useRef(null);
  const composer = useRef(null);
  const tray = useRef(null);
  const typingTimeout = useRef();
  const prevHeight = useRef(0);
  const follow = useRef(true);
  const id = person._id;
  const items = thread?.messages || [];
  const newest = items.at(-1);
  const oldest = items[0]?._id;
  const status = !connected ? "Reconnecting…" : typing[id] ? "Typing…" : online.includes(id) ? "Online" : "Offline";

  useEffect(() => () => {
    clearTimeout(typingTimeout.current);
    indicate(id,false);
  }, [id,indicate]);

  useEffect(() => {
    if (!picker) return;
    const dismiss = e => { if (!tray.current?.contains(e.target)) setPicker(false); };
    document.addEventListener("pointerdown",dismiss);
    return () => document.removeEventListener("pointerdown",dismiss);
  }, [picker]);

  useLayoutEffect(() => {
    const el = composer.current;
    el.style.height="auto";
    el.style.height=Math.min(130,el.scrollHeight)+"px";
  }, [draft]);

  useLayoutEffect(() => {
    const list=scroller.current;
    if (prevHeight.current) {
      list.scrollTop += list.scrollHeight - prevHeight.current;
      prevHeight.current=0;
    } else if (follow.current || newest?.senderId===me._id) list.scrollTop = list.scrollHeight;
  }, [newest?._id, newest?.senderId, oldest, me._id]);

  async function loadPrevious() {
    setPaging(true);
    prevHeight.current = scroller.current.scrollHeight;
    try { await earlier(); }
    catch (e) { prevHeight.current=0;toast.error(e.message); }
    finally {setPaging(false);}
  }

  function change(text) {
    setDraft(text);
    clearTimeout(typingTimeout.current);
    indicate(id,!!text.trim());
    typingTimeout.current = setTimeout(()=>indicate(id,false),1800);
  }

  async function send() {
    const message = draft.trim();
    if (!message || sending) return;
    setSending(true); setPicker(false); indicate(id,false);
    try {
      const data = await api("/messages/send/"+id, {body:{message}});
      receive(data);setDraft("");
    } catch (e) {toast.error(e.message);}
    finally {setSending(false);composer.current?.focus();}
  }
  return <section className="thread" onKeyDown={e=>{if(e.key==="Escape"){if(picker)setPicker(false);else back();}}}>
    <header className="thread-top">
      <button className="icon back" onClick={back} aria-label="Back to messages"><FiArrowLeft/></button>
      <Avatar person={person} online={online.includes(id)}/>
      <div><h2>{person.fullName}</h2><p><span className={online.includes(id)?"online":""}>{status}</span> · @{person.username}</p></div>
    </header>
    <div className="timeline" ref={scroller} role="log" aria-label={"Conversation with "+person.fullName}
      onScroll={e=>{
        const el=e.currentTarget;
        follow.current=el.scrollHeight-el.scrollTop-el.clientHeight<75;
        setAway(!follow.current);
      }}>
      {historyError && <p className="hint" role="alert">{historyError} <button className="link" onClick={retry}>Retry</button></p>}
      {!thread?.loaded && !historyError && <p className="hint">Loading messages…</p>}
      {thread?.more && <button className="older" disabled={paging} onClick={loadPrevious}>{paging?"Loading…":"Earlier messages"}</button>}
      {thread?.loaded && !items.length && <div className="first">
        <Avatar person={person} size={74}/><h3>{person.fullName}</h3><p>This is the start of your conversation.</p>
        <button className="older" onClick={()=>{change("Hey "+person.fullName.split(" ")[0]+"! 👋");composer.current.focus();}}>Say hello 👋</button>
      </div>}
      {items.map((message,i)=>{
        const mine = message.senderId === me._id;
        const date = new Date(message.createdAt);
        const prev = items[i-1];
        const newDay = !prev || date.toDateString() !== new Date(prev.createdAt).toDateString();
        const grouped = !newDay && prev.senderId === message.senderId && date-new Date(prev.createdAt)<180000;
        return <div key={message._id}>
          {newDay && <div className="date">{dayLabel(date)}</div>}
          <div className={"line"+(mine?" mine":"")+(grouped?" grouped":"")}>
            {!mine && (grouped ? <span className="spacer"/> : <Avatar person={person} size={32}/>)}
            <div className="bubble">
              <p dir="auto">{message.message}</p>
              <time dateTime={message.createdAt} title={date.toLocaleString()}>{date.toLocaleTimeString([],{hour:"numeric",minute:"2-digit"})}
                {mine && (message.readAt ? <span aria-label="Read" title="Read"><FiCheck/><FiCheck/></span> : <span aria-label="Sent" title="Sent"><FiCheck/></span>)}
              </time>
            </div>
          </div>
        </div>;
      })}
    </div>
    <div className="compose-wrap">
      {away && <button className="jump" onClick={()=>scroller.current.scrollTop=scroller.current.scrollHeight}><FiArrowDown/> Latest</button>}
      <form className="composer" onSubmit={e=>{e.preventDefault();send();}}>
        <div ref={tray} className="emojis">
          {picker && <div className="emoji-picker" role="group" aria-label="Emoji">
            {faces.map(face=><button key={face} type="button" onClick={()=>{
              const el=composer.current, pos=el.selectionStart;
              const next=draft.slice(0,pos)+face+draft.slice(el.selectionEnd);
              if (next.length<=4000) {change(next);requestAnimationFrame(()=>el.setSelectionRange(pos+face.length,pos+face.length));}
              setPicker(false);el.focus();
            }}>{face}</button>)}
          </div>}
          <button className="icon" aria-label="Choose emoji" aria-expanded={picker} type="button" onClick={()=>setPicker(!picker)}>{picker?<FiX/>:<FiSmile/>}</button>
        </div>
        <textarea ref={composer} rows="1" value={draft} placeholder="Write a message…" aria-label="Message" readOnly={sending} maxLength={4000}
          onChange={e=>change(e.target.value)} onKeyDown={e=>{
            if (e.key==="Enter" && !e.shiftKey && !e.nativeEvent.isComposing && !matchMedia("(pointer: coarse)").matches) {e.preventDefault();send();}
          }}/>
        <button className="send" aria-label="Send message" disabled={sending || !draft.trim()}><FiSend/></button>
      </form>
      {draft.length>=3800 && <small className="remaining">{4000-draft.length} characters left</small>}
    </div>
  </section>;
}
