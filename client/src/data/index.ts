/**
 * Remaining mock layer. Most modules are now API-backed; only the Team directory
 * (still unbuilt server-side) reads from here, plus `currentUser` for the shell.
 */
export { teamMembers, currentUser } from './team';

/** Modest, believable network latency (~200–400ms). */
function latencyMs(): number {
  return 200 + Math.floor(Math.random() * 200);
}

/** Resolve a value as if it came from the network (used by the mock Team hook). */
export function mockQuery<T>(produce: () => T): Promise<T> {
  return new Promise((resolve) => {
    setTimeout(() => resolve(produce()), latencyMs());
  });
}
