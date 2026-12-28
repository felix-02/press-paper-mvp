import catalogue from "@/data/categories.json";

export type Topic = { id: string; name: string; retired?: boolean };
export type Group = Topic & { items: Topic[] };

export const groups: Group[] = (catalogue.categories as Group[]).filter(g => !g.retired)
  .map(group => ({ ...group, items: group.items.filter(item => !item.retired) }));
const normalize = (s:string) => s.trim().toLowerCase().replaceAll("'", "’");
const names = new Map<string, Topic>();
const parents = new Map<string, Group>();
for (const group of catalogue.categories) {
  for (const topic of [group,...group.items]) {
    names.set(topic.id, topic);
    names.set(normalize(topic.name), topic);
  }
}
for (const group of groups) for (const topic of [group,...group.items]) parents.set(topic.id,group);

// Keep old names and links readable. Unknown historic tags are display-only.
export const topicName = (s:string) => names.get(normalize(s))?.name ?? s;
export const topicId = (s:string) => names.get(normalize(s))?.id ?? s;
export const parentOf = (s:string) => parents.get(topicId(s));
export const activeTopic = (s:string) => !!parentOf(s);
export const sortedTopics = (items:string[]) => [...new Set(items.map(topicId))]
  .sort((a,b) => topicName(a).localeCompare(topicName(b),"en-GB"));
export const topicLink = (id:string) => "/explore?category=" + encodeURIComponent(topicId(id));
export const topicMatches = (chosen:string, tag:string) =>
  topicId(chosen) === topicId(tag) || topicId(chosen) === parentOf(tag)?.id;

export function toggleTopic(values:string[], id:string) {
  const group = parentOf(id);
  if (!group) return values;
  if (values.includes(id)) return values.filter(v => v !== id);
  const keep = values.filter(v => id === group.id ? parentOf(v) !== group : v !== group.id);
  return sortedTopics([...keep, id]);
}

export function topGroups(interests:string[]) {
  if (!interests.length) return ["economy","education","energy","environment","government","health","infrastructure","technology"];
  const counts = new Map<string,number>();
  for (const item of interests) {
    const id = parentOf(item)?.id;
    if (id) counts.set(id,1+(counts.get(id) ?? 0));
  }
  return sortedTopics([...counts.keys()].sort((a,b) =>
    counts.get(b)! - counts.get(a)! || topicName(a).localeCompare(topicName(b))).slice(0,6));
}
