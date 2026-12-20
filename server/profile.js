// Drop stale third-party avatar URLs. Older accounts get a stable local character.
export function profile(user, owner = false) {
  const photo = user.profilePic || "";
  return {
    _id: user._id, fullName: user.fullName, username: user.username,
    avatar: user.avatar ?? null,
    profilePic: (owner || user.avatar == null) && /^https:\/\/lh[0-9]+\.googleusercontent\.com\//.test(photo) ? photo : "",
  };
}

export const ownProfile = user => ({ ...profile(user, true), googleLinked: !!user.googleSub });
export const validHandle = value => typeof value === "string" && /^[a-zA-Z0-9_.-]{3,30}$/.test(value);
export function readName(value) {
  const name = typeof value === "string" ? value.trim().replace(/\s+/g, " ") : "";
  return name.length > 0 && name.length <= 60 ? name : null;
}
