import { type Command } from "./registry.ts";

/**
 * The commands matching the typed input, best first: names starting with the
 * input, then names whose words start with the typed words (`r-c` matches
 * `random-chapter`), then descriptions containing the input.
 */
export function completions(
  commands: readonly Command[],
  input: string,
  recent: readonly string[] = [],
): Command[] {
  const query = input.trim().toLowerCase();
  const visible = commands.filter(({ hidden }) => !hidden);
  if (!query) {
    const rank = (name: string) => {
      const index = recent.indexOf(name);
      return index < 0 ? recent.length : index;
    };
    return [...visible].sort((a, b) => rank(a.name) - rank(b.name));
  }
  const score = ({ name, description }: Command) => {
    if (name.startsWith(query)) return 0;
    if (wordsMatch(name, query)) return 1;
    if (description.toLowerCase().includes(query)) return 2;
    return -1;
  };
  return visible
    .map((command) => ({ command, score: score(command) }))
    .filter(({ score }) => score >= 0)
    .sort((a, b) => a.score - b.score)
    .map(({ command }) => command);
}

function wordsMatch(name: string, query: string): boolean {
  const words = name.split("-");
  let i = 0;
  for (const part of query.split(/[-\s]+/).filter(Boolean)) {
    while (i < words.length && !words[i].startsWith(part)) i++;
    if (i === words.length) return false;
    i++;
  }
  return true;
}

/**
 * Tab completion: the longest common prefix of the names that start with the
 * input, or the input itself if no name does.
 */
export function completePrefix(
  commands: readonly Command[],
  input: string,
): string {
  const names = commands
    .filter(({ hidden }) => !hidden)
    .map(({ name }) => name)
    .filter((name) => name.startsWith(input));
  if (names.length === 0) return input;
  let prefix = names[0];
  for (const name of names) {
    while (!name.startsWith(prefix)) prefix = prefix.slice(0, -1);
  }
  return prefix.length > input.length ? prefix : input;
}
