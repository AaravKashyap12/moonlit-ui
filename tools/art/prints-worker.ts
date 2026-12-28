import { draw, type Picture } from "./prints-plate";

self.onmessage = async (e: MessageEvent<Picture>) => {
  try {
    self.postMessage({ name: e.data, blob: await draw(e.data) });
  } catch {
    self.postMessage({ name: e.data });
  }
};
