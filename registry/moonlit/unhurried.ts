/*
 * Long work, a few milliseconds at a time.
 *
 * Cutting a photograph into inks, or engraving a seal, takes a tenth of a second, and on an old phone a good
 * deal more. Done in one go, nothing on the page answers meanwhile. So the work is written as a generator that
 * says `yield` wherever it can be put down, and this takes it up again between whatever else there is to do.
 */

export type Work<T> = Generator<undefined, T>;

/** Lets everything that is waiting go first. A timer would do, but browsers hold those back by 4 ms each time. */
const giveWay = () =>
  new Promise<void>((on) => {
    const { port1, port2 } = new MessageChannel();
    port1.onmessage = () => {
      port1.close();
      on();
    };
    port2.postMessage(0);
  });

/** What the work comes to, or null if `live` stops being true on the way: nobody wants it any more. */
export async function unhurried<T>(work: Work<T>, live: () => boolean, most = 5): Promise<T | null> {
  for (;;) {
    await giveWay();
    if (!live()) return null;
    const until = performance.now() + most;
    do {
      const step = work.next();
      if (step.done) return step.value;
    } while (performance.now() < until);
  }
}
