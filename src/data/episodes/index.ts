import { Episode } from '../../types';

// Automatically imports every ep*.json in this directory!
// To add Episode 11 permanently, just drop ep11.json in src/data/episodes/ — zero code changes required.
const modules = import.meta.glob('./ep*.json', { eager: true }) as Record<
  string,
  { default: Episode } | Episode
>;

export const BUILTIN_EPISODES: Episode[] = Object.values(modules)
  .map((mod) => ('default' in mod ? mod.default : mod))
  .sort((a, b) => a.order - b.order);
