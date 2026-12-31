/*
 * What a press will need, made while the button is still going down.
 *
 * The first sound a page makes needs the machine's sound to be opened, and the page stands still while that is
 * done. A mouse button is held for about a tenth of a second, which is long enough to do it in, once the button has
 * been drawn as pressed. A finger or a key has it done on the press itself, as browsers want.
 */
export const pressAhead = (make: () => void) => (e: React.PointerEvent) => {
  if (e.pointerType === "mouse" && e.button === 0) requestAnimationFrame(() => setTimeout(make));
};
