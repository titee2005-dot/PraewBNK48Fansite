// Everyone a timetable can name, by group and generation. The admin page reads sheets against this
// list, and names it does not know can still be typed in there.
const generations = {
  BNK48: {
    3: "Fame Hoop Monet Pancake Yoghurt",
    4: "Berry Emmy Janry L Marine Micha Palmmy Patt Sindy Wawa",
    5: "Arlee Galeya Jew Khaimook Mayji Nall Nammonn Neen Niya Proud Saonoi",
    6: "Blythe Cartoon Grape Inkcha Khowjow Luksorn Mail Mint Mirin Praew Rose",
  },
  CGM48: {
    2: "Emma Ginna Jingjing Lookked Nana",
    3: "Kwan Lingling Ploen Prae",
    4: "Else Hongyok Nisha Praifa Satangpound Shenae Valentine",
    5: "Chifa Lewlew Namphet Punpon Tara",
  },
};
const names = (group: Record<number, string>) =>
  Object.values(group)
    .flatMap((list) => list.split(" "))
    .sort();
export const members = {
  BNK48: names(generations.BNK48),
  CGM48: names(generations.CGM48),
};
export const roster = [...members.BNK48, ...members.CGM48];

export type Generation = { gen: number; names: string[] };
export type Team = { team: string; gens: Generation[] };
// These people by group and generation, with whoever is in neither at the end.
export function teamsOf(people: string[]): Team[] {
  const teams = Object.entries(generations).map(([team, group]) => ({
    team,
    gens: Object.entries(group).map(([gen, list]) => ({
      gen: Number(gen),
      names: list.split(" ").filter((name) => people.includes(name)),
    })),
  }));
  const guests = people.filter((name) => !roster.includes(name)).sort();
  return [...teams, { team: "อื่นๆ", gens: [{ gen: 0, names: guests }] }]
    .map(({ team, gens }) => ({
      team,
      gens: gens.filter((g) => g.names.length),
    }))
    .filter(({ gens }) => gens.length);
}
