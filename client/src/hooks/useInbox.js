import { useCallback, useEffect, useRef, useState } from "react";
import { io } from "socket.io-client";
import { toast } from "react-hot-toast";
import { api } from "../api";
import sound from "../assets/sounds/notification.mp3";

function merge(first, second) {
  const unique = new Map([...first,...second].map(m => [m._id,m]));
  return [...unique.values()].sort((a,b) => a._id.localeCompare(b._id));
}

export function useInbox(me, setMe, active, muted) {
  const [people,setPeople] = useState([]);
  const [loading,setLoading] = useState(true);
  const [problem,setProblem] = useState("");
  const [online,setOnline] = useState([]);
  const [connected,setConnected] = useState(false);
  const [typing,setTyping] = useState({});
  const [threads,setThreads] = useState({});
  const [reconnect,setReconnect] = useState(0);
  const [retry,setRetry] = useState(0);
  const [historyError, setHistoryError] = useState("");
  const socket = useRef(null);
  const version = useRef(0);
  const soundOff = useRef(muted);
  soundOff.current = muted;
  const selected = useRef(active);
  selected.current = active;

  const refresh = useCallback(async () => {
    const request = ++version.current;
    try {
      const users = await api("/users");
      if (request === version.current) { setPeople(users);setProblem(""); }
    } catch (e) { if (request === version.current) setProblem(e.message); }
    finally { if (request === version.current) setLoading(false); }
  }, []);

  const receive = useCallback(message => {
    const incoming = message.senderId !== me._id;
    const other = incoming ? message.senderId : message.receiverId;
    setThreads(t => {
      if (selected.current !== other && !t[other]) return t;
      return { ...t, [other]:{ ...t[other], messages:merge(t[other]?.messages || [],[message]) } };
    });
    setPeople(users => users.map(p => {
      if (p._id !== other || p.latest?._id >= message._id) return p;
      return { ...p, latest:message, unread:p.unread + Number(incoming) };
    }));
  }, [me._id]);

  const read = useCallback(({ senderId, receiverId, through }) => {
    const other = senderId === me._id ? receiverId : senderId;
    setThreads(all => {
      const thread = all[other];
      if (!thread) return all;
      return {...all,[other]:{ ...thread, messages:thread.messages.map(m =>
        m.senderId === senderId && m._id <= through ? {...m,readAt:true} : m) }};
    });
    if (receiverId === me._id) setPeople(users => users.map(p =>
      p._id === other && p.latest?._id <= through ? { ...p, unread:0 } : p));
  },[me._id]);

  useEffect(() => {
    const client = io({withCredentials:true});
    socket.current = client;
    const timers = new Map();
    let first = true;
    let reload;
    let lastOnline;
    function scheduleRefresh() {
      clearTimeout(reload);
      reload = setTimeout(refresh, 220);
    }
    refresh();
    client.on("connect", () => {
      setConnected(true);
      if (!first) {refresh();setReconnect(i=>i+1);}
      first = false;
    });
    client.on("disconnect", reason => {
      setConnected(false); setOnline([]); setTyping({});
      if (reason === "io server disconnect") window.dispatchEvent(new Event("chat-expired"));
    });
    client.on("connect_error", e => {
      if (e.message === "Please sign in") window.dispatchEvent(new Event("chat-expired"));
    });
    client.on("getOnlineUsers", ids => {
      if (lastOnline && ids.some(id=>!lastOnline.includes(id))) scheduleRefresh();
      lastOnline = ids;
      setOnline(ids);
    });
    client.on("profileChanged", p => {
      setPeople(users=>users.map(u=>u._id === p._id ? {...u,...p} : u));
      if (me._id === p._id) setMe(old=>old && ({...old,avatar:p.avatar,fullName:p.fullName}));
    });
    client.on("newMessage", message => {
      receive(message);
      scheduleRefresh();
      if (message.senderId !== me._id && !soundOff.current && (selected.current !== message.senderId || document.hidden))
        new Audio(sound).play().catch(()=>{});
    });
    client.on("messagesRead", read);
    client.on("typing", ({from,active}) => {
      clearTimeout(timers.get(from));
      setTyping(t=>({...t,[from]:active}));
      timers.set(from, setTimeout(()=>setTyping(t=>({...t,[from]:false})), 3500));
    });
    return () => {
      clearTimeout(reload); timers.forEach(clearTimeout);
      client.removeAllListeners(); client.close(); socket.current = null;
    };
  }, [me._id, setMe, refresh, receive, read]);

  useEffect(() => {
    setHistoryError("");
    if (!active) return;
    const controller = new AbortController();
    api("/messages/" + active, {signal:controller.signal}).then(data => {
      if (controller.signal.aborted) return;
      setThreads(all => {
        const old = all[active];
        const messages = merge(old?.messages || [], data.messages);
        const hadEarlier = old?.loaded && old.messages[0]?._id < data.messages[0]?._id;
        return {...all, [active]:{messages, loaded:true, more:hadEarlier ? old.more : data.more}};
      });
    }).catch(e => { if (!controller.signal.aborted) setHistoryError(e.message); });
    return () => controller.abort();
  },[active, reconnect, retry]);

  async function earlier() {
    const first = threads[active].messages[0]._id;
    const data = await api("/messages/"+active+"?before="+first);
    setThreads(t=>({...t,[active]:{loaded:true,more:data.more,messages:merge(data.messages,t[active].messages)}}));
  }

  const thread = threads[active];
  const last = thread?.messages.at(-1)?._id;
  const unread = people.find(p=>p._id===active)?.unread;
  useEffect(() => {
    if (!active || !last || !thread?.loaded || !unread) return;
    function mark() {
      if (document.hidden) return;
      api("/messages/"+active+"/read",{body:{through:last}})
        .then(()=>read({senderId:active, receiverId:me._id, through:last}))
        .catch(()=>toast.error("Unable to mark as read.",{id:"read"}));
    }
    mark();
    document.addEventListener("visibilitychange",mark);
    return () => document.removeEventListener("visibilitychange",mark);
  },[active, last, unread, thread?.loaded, read, me._id, reconnect]);

  const indicate = useCallback((to,active) => {
    if (socket.current?.connected) socket.current.volatile.emit("typing", {to,active});
  },[]);
  return { people, loading, problem, refresh, connected, online, typing, thread, receive,
    earlier, historyError, retry:()=>setRetry(i=>i+1), indicate };
}
