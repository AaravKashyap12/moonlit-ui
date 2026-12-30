import type { PartMeta } from "@/site/parts/types";

export const part: PartMeta = {
  id: "emoji",
  name: "Emoji picker",
  kind: "Component",
  purpose: "Finds a face by what it feels like, and says how it is often taken.",
  behaviour:
    "Faces lie on a map: happier to the right, stronger towards the top. Go to the feeling and the ones around it are a shade more or less so. Each says how it is often read, which isn’t always how it was meant.",
  file: "registry/moonlit/emoji-picker.tsx",
  deps: ["lucide-react"],
  states: [{ id: "faces", label: "In a reply" }],
  checklist: [
    "74 faces on one page, with no scrolling",
    "“Slight smile: Polite. Can read as cold.” The note is there before you send it",
    "Find by feeling as well as by name: “awkward”, “thanks”, “tired”",
    "Hands, nature, food, things and signs are in plain grids. Not every emoji there is: the couple of hundred people use",
    "Hands take the skin colour you choose, and it is told to you so that you can keep it",
    "Under a finger, the face is shown large below, clear of your hand",
    "Arrow keys go to the nearest face that way",
    "The places and notes are ours, set by eye, on the two lines research on feelings uses. People differ, and so do countries",
    "Drawn by the device, so they look as they will to you, and not always as they will to others",
    "Reduced motion: the face comes forward at once",
  ],
  keys: [
    ["Arrow keys", "The nearest one that way"],
    ["Enter · Space", "Take it"],
    ["Enter, while finding", "Take the first found"],
  ],
  props: [
    ["onPick", "(emoji, about) => void", "The character, and its name and note"],
    ["tone, defaultTone, onToneChange", "0 to 5", "Skin for hands: 0 is none"],
    ["label", "string = “Emoji”", "Read out for the whole"],
  ],
  motion: [
    ["Under the hand", "faces come forward to 1.85 times their size and the ones around them make way, following with a lag of about 35 ms"],
    ["Leaving", "they settle back in about 200 ms"],
  ],
  rules: [
    "Put it in a popover from your message field.",
    "Keep the skin colour for next time with onToneChange.",
    "For just five or six, use the reaction bar.",
  ],
  usage: {
    imports: `import { EmojiPicker } from "@/components/moonlit/emoji-picker";`,
    code: `<EmojiPicker onPick={(emoji) => setText((t) => t + emoji)} />`,
  },
};
