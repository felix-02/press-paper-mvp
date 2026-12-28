import catalogue from "../src/data/categories.json" with { type:"json" };

// Run with node scripts/category-seed.mjs to generate a new data-only migration.
// IDs are permanent. Mark a topic retired instead of deleting it.
export function seed(groups) {
  const rows = groups.flatMap(group => [group,...group.items].map(item => ({
    id:item.id,name:item.name,parent_id:item === group ? null : group.id,retired:!!(group.retired || item.retired)
  })));
  const quote = value => value === null ? "null" : "'"+value.replaceAll("'","''")+"'";
  return `-- Generated from src/data/categories.json by scripts/category-seed.mjs
insert into public.release_categories (id,name,parent_id,retired) values
${rows.map(t=>"  ("+[quote(t.id),quote(t.name),quote(t.parent_id),t.retired].join(", ")+")").join(",\n")}
on conflict(id) do update set name=excluded.name, parent_id=excluded.parent_id, retired=excluded.retired;`;
}
console.log(seed(catalogue.categories));
