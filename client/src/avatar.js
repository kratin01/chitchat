export function avatarIndex(person) {
  return person.avatar ?? Array.from(person.username || person._id || "U").reduce((s,c) => (s*31+c.codePointAt(0)) % 12,0);
}
