/** A moment that passes, in place of a server. */
export const wait = (ms: number) => new Promise<void>((done) => setTimeout(done, ms));
