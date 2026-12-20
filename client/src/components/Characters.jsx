import { avatarIndex } from "../avatar";
import { useState } from "react";

const colors = ["#f9bf48","#9377ff","#81d7be","#ff9683","#a6caff","#edb1ea","#fbae65","#b2d87c","#fac6a9","#75cfe9","#ffc8db","#c1b4ff"];
const ink = "#231d3b";

export function Brand() {
  return <div className="brand"><img src="/chat.svg" alt="" width="38" height="38"/>ChitChat</div>;
}

export function Character({ index }) {
  const i = index % colors.length;
  const shape = i % 4;
  return (
    <svg className="character" aria-hidden="true" viewBox="0 0 100 100" fill="none">
      <rect width="100" height="100" fill={colors[i]}/>
      <g fill={ink}>
        {shape === 0 && <><path d="M15 40q4-18 19-13M64 27q16-6 20 11" stroke={ink} strokeWidth="4" strokeLinecap="round" fill="none"/><ellipse cx="32" cy="50" rx="5" ry="10"/><ellipse cx="67" cy="50" rx="5" ry="10"/></>}
        {shape === 1 && <><circle cx="35" cy="44" r="17" fill="#fff"/><circle cx="66" cy="44" r="17" fill="#fff"/><circle cx="39" cy="45" r="9"/><circle cx="70" cy="45" r="9"/></>}
        {shape === 2 && <><path d="M12 36h76l-4 13c-3 14-24 15-29 0l-3-7h-4l-3 7c-6 15-26 14-29 0Z"/><path d="m22 49 8-9m34 9 8-9" stroke="white" opacity=".72" strokeWidth="3"/></>}
        {shape === 3 && <><path d="M19 46q11-17 22 0M59 46q11-17 22 0" fill="none" stroke={ink} strokeWidth="6" strokeLinecap="round"/><ellipse cx="23" cy="59" rx="9" ry="5" fill="#e66258"/><ellipse cx="77" cy="59" rx="9" ry="5" fill="#e66258"/></>}
        {i % 3 === 0 ? <path d="M35 63q15 5 31 0C64 86 37 86 35 63Z"/> :
          <path d={i % 3 === 1 ? "M36 65q14 17 29-2" : "M42 70q17 3 23-9"} stroke={ink} strokeWidth="5" strokeLinecap="round" fill="none"/>}
        {i > 7 && <path d="m44 18 4-11 5 9 8-5-3 11z" fill="#fff"/>}
        {i >= 4 && i <= 7 && <path d="M8 50C7 0 93 0 92 50M9 44v18m82-18v18" stroke={ink} strokeWidth="7" strokeLinecap="round" fill="none"/>}
      </g>
    </svg>
  );
}


export function Avatar({ person, online, size=46 }) {
  const [failed, setFailed] = useState("");
  const photo = person.avatar == null && person.profilePic && failed !== person.profilePic;
  return <span className="avatar" style={{width:size,height:size}} aria-hidden="true">
    <span className="avatar-face"><Character index={avatarIndex(person)}/>
      {photo && <img src={person.profilePic} referrerPolicy="no-referrer" onError={() => setFailed(person.profilePic)} alt=""/>}
    </span>
    {online && <i/>}
  </span>;
}

export function Friends() {
  return <svg className="friends" viewBox="0 0 520 386" fill="none" aria-hidden="true">
    <g stroke={ink} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M27 315C115 393 469 380 497 318" opacity=".12"/>
      <path d="M70 144 47 138m36-12-17-22m38 10-3-29M427 226l32-5m-31 23 26 14"/>
      <path d="M212 92C244-8 399-11 443 70c25 47 5 92-31 115l9 42-57-24c-126 16-180-36-152-111Z" fill="#ffd060"/>
      <path d="M270 80q11-21 28-10m46-2q13-13 29 4"/>
      <ellipse cx="289" cy="98" rx="5" ry="12" fill={ink}/><ellipse cx="360" cy="96" rx="5" ry="12" fill={ink}/>
      <path d="M296 130q29 36 61-3" strokeWidth="8"/>
      <path d="M63 263C25 172 118 110 193 118c84 4 142 60 126 135-13 62-89 101-174 81l-63 26 13-53q-22-16-32-44Z" fill="#8263f8"/>
      <g fill="#fff" strokeWidth="4">
        <ellipse cx="170" cy="213" rx="35" ry="43"/><ellipse cx="235" cy="206" rx="35" ry="43"/>
      </g>
      <g fill={ink}><ellipse cx="183" cy="205" rx="16" ry="22"/><ellipse cx="246" cy="198" rx="16" ry="22"/></g>
      <path d="M184 271q36 20 54-10" strokeWidth="8"/>
      <path d="M81 252C33 98 225 48 289 141" strokeWidth="13"/>
      <rect x="52" y="216" width="55" height="84" rx="27" transform="rotate(-18 52 216)" fill="#fa816b"/>
      <path d="M76 225q-4 26 15 47"/>
      <path d="M367 238q3 52 58 57-55 8-58 63-8-53-60-63 52-5 60-57Z" fill="#ff8d7b"/>
      <path d="M161 26q4 23 27 26-23 6-27 28-4-22-27-28 23-3 27-26Z" fill="#fff"/>
      <path d="M463 31q13-27 27-11c9 15-9 33-23 46-26-15-33-28-29-38q9-15 25 3Z" fill="#ff8d7b"/>
      <path d="M470 150q58 0 19 29t8 19"/>
    </g>
  </svg>;
}
