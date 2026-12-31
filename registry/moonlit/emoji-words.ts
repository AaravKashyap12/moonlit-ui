/*
 * Faces by what they feel like, and the rest by what they are.
 *
 * A face has a place: across from unhappy (-1) to happy (1), and up from quiet (0) to strong (1). Those two lines
 * are the ones psychologists use for feelings, and studies that asked people to rate emoji found that they spread
 * along them. The places here are ours, set by eye. The note is how it is often taken, which isn't always how it looks.
 */

export type Emoji = { char: string; name: string; words: string; note?: string; x?: number; y?: number; tone?: boolean };

const FACES = `😀|Grinning|.6|.58|happy hello|Plainly cheerful
😃|Big smile|.7|.66|happy joy|Open and glad
😄|Smiling eyes|.77|.69|happy joy laugh|Open and glad
😁|Beaming|.62|.72|proud teeth|Pleased. Now and then, awkward
😆|Laughing hard|.74|.83|funny haha|That was funny
😅|Phew|.28|.6|sweat relief nervous oops|Relief, or a near miss
🤣|Rolling about|.84|.96|funny haha lol|Couldn’t be funnier
😂|Tears of laughter|.8|.89|funny haha lol cry|Very funny. To younger people, a little dated
🙂|Slight smile|.22|.2|ok fine polite|Polite. Can read as cold
🙃|Upside down|.04|.35|irony silly|Often means the opposite of what was said
😉|Wink|.44|.44|joke flirt|A joke between two. Can read as flirting
😊|Warm smile|.72|.4|thanks happy blush shy|Warm, and a little shy
😇|Halo|.6|.3|angel innocent good|Innocent, or making out to be
🥰|Full of love|.94|.66|love hearts adore|For someone close
😍|Heart eyes|.92|.8|love adore want|Loves it
🤩|Dazzled|.9|.9|wow stars amazing excited|Can’t believe the luck
😘|Blowing a kiss|.86|.56|love kiss bye|For someone close. Not for work
😋|Tasty|.64|.49|yum food delicious|That looks good
😛|Tongue out|.48|.56|silly tease|Teasing
😜|Winking, tongue out|.5|.72|silly joke crazy|Being silly
🤪|Gone silly|.46|.87|crazy wild goofy|Not to be taken seriously
🤗|Hug|.76|.54|thanks comfort welcome|Thanks, or welcome
🤭|Hand over mouth|.4|.38|oops giggle secret|A giggle, or oops
🤫|Hush|.1|.28|secret quiet|Between us
🤔|Thinking|-.06|.36|hmm wonder doubt|Wondering. Can read as doubt
🫡|Salute|.2|.47|yes sir ok will do|Will do. Sometimes a joke about being told
🤨|One eyebrow up|-.24|.46|doubt really suspicious|Really?
😐|Straight face|-.14|.12|meh neutral|Nothing to say, which says something
😑|Eyes shut, no smile|-.34|.15|tired annoyed meh|Had enough of this
😶|No mouth|-.02|.2|silent speechless|Lost for words
😏|Smirk|.14|.42|smug flirt|Knowing. Can read as flirting
😒|Not amused|-.46|.32|annoyed meh side eye|Not impressed
🙄|Eyes to heaven|-.5|.48|annoyed whatever|Annoyed. Seldom kind
😬|Gritted teeth|-.28|.58|awkward yikes nervous|Awkward
😌|At peace|.46|.1|calm relief relaxed|Calm
😔|Downcast|-.55|.17|sad sorry|Sad, and quiet about it
😪|Sleepy|-.24|.04|tired|Nodding off. The drop is not a tear
😴|Asleep|.06|.03|tired sleep night zzz|Asleep, or bored to sleep
😷|Mask|-.42|.24|ill sick cold|Not well
🤒|Feverish|-.52|.38|ill sick temperature|Ill in bed
🤢|Queasy|-.74|.54|ill sick disgust|That turns the stomach
🤮|Being sick|-.86|.79|ill disgust vomit|Disgusted
🥵|Too hot|-.36|.77|hot sweat summer|Boiling. Sometimes, attractive
🥶|Freezing|-.42|.67|cold winter ice|Frozen
🤯|Mind blown|.02|.93|wow shock amazing|Can hardly take it in
🥳|Party|.88|.76|birthday celebrate congratulations|Hooray
😎|Sunglasses|.56|.22|cool sun|All is well
🤓|Glasses|.3|.33|nerd clever study|Pleased with the details
😕|Unsure|-.4|.25|confused sad|Not quite happy with it
🙁|Slight frown|-.56|.28|sad disappointed|A little sad
😟|Worried|-.62|.44|worry anxious|Worried for someone
😮|Oh|.04|.57|surprise wow|Surprised
😲|Astonished|.06|.77|surprise shock wow|Didn’t see that coming
😳|Flushed|-.08|.66|embarrassed shy blush|Embarrassed, or caught out
🥺|Pleading|-.2|.34|please beg puppy|Please. Can be put on
😨|Frightened|-.66|.72|fear scared|Frightened
😰|Cold sweat|-.72|.66|anxious nervous stress|Dreading it
😥|Sad but relieved|-.6|.5|sad phew sorry|Sad, with some relief
😢|A tear|-.74|.42|sad cry sorry|Sad
😭|Sobbing|-.6|.93|sad cry tears|Grief. Just as often, laughter or joy
😱|Screaming|-.48|.98|fear shock scared|Shocked, often in fun
😖|Screwed up|-.76|.6|pain frustrated|It hurts
😞|Let down|-.68|.24|sad disappointed|Disappointed
😩|Worn out|-.56|.62|tired weary|Can’t take any more
🥱|Yawning|-.14|.05|tired bored sleep|Tired, or bored by you
😤|Huffing|-.46|.79|angry proud steam|Fuming. In Japan, triumph
😠|Angry|-.84|.68|mad cross|Cross
😡|Furious|-.9|.86|mad rage|Very angry
🤬|Swearing|-.96|.97|mad rage curse|Beyond words
😈|Little devil|.1|.68|naughty mischief evil|Up to something
💀|Skull|.32|.94|dead lol death|“Dead”, as in dead with laughing
🥲|Smiling, with a tear|.12|.5|sad brave bittersweet|Putting a brave face on it
🫠|Melting|-.1|.42|hot embarrassed awkward|Sinking into the floor
🥹|Holding back tears|.52|.63|moved proud grateful|Moved`;

const REST: Record<string, string> = {
  Hands: `👍|Thumbs up|yes good ok like|Yes. Can read as curt|t
👎|Thumbs down|no bad|No|t
👌|Fine|ok perfect|Just right. Rude in some places|t
✌️|Two fingers up|peace victory|Peace. Palm inwards, rude in Britain|t
🤞|Fingers crossed|luck hope|Hoping|t
🤟|Love you|love sign rock|“I love you” in American signing|t
🤘|Horns|rock metal|Rock and roll. An insult in Italy and Spain|t
🤙|Call me|phone shaka|Ring me, or all good|t
👋|Wave|hello bye hi|Hello, or goodbye|t
👏|Clapping|well done bravo|Well done. One between each word is sarcasm|t
🙌|Hands up|hooray praise|Hooray|t
🫶|Heart hands|love thanks|With love|t
🙏|Palms together|please thank pray|Please, thank you, or praying|t
🤝|Handshake|deal agree|Agreed
💪|Arm|strong gym|Strong. You can do it|t
🤌|Pinched fingers|italian what perfect|In Italy, “what do you want?” Elsewhere, perfect|t
👈|Pointing left|that|That one|t
👉|Pointing right|this|This one|t
👆|Pointing up|above this|What they said|t
👇|Pointing down|below|See below|t
☝️|One finger up|wait one|One thing|t
✋|Palm|stop high five|Stop, or a high five|t
👊|Fist|bump punch|A fist bump|t
✊|Raised fist|power solidarity|Solidarity|t
✍️|Writing|note sign|Noted|t
👀|Eyes|look watching|Looking at this. Or, tell me more
🫂|Hugging|comfort sorry hug|I’m here
💃|Dancing|party dance|Let’s dance|t`,
  Nature: `🐶|Dog|pet puppy
🐱|Cat|pet kitten
🐰|Rabbit|hare bunny
🐇|Hare|rabbit run
🦊|Fox|
🐻|Bear|
🐼|Panda|
🦔|Hedgehog|
🦉|Owl|bird night
🐦|Bird|
🐧|Penguin|
🐸|Frog|
🐢|Tortoise|slow turtle
🐟|Fish|
🐳|Whale|sea
🐝|Bee|busy insect
🦋|Butterfly|insect
🐌|Snail|slow
🌸|Blossom|flower spring pink
🌹|Rose|flower love
🌻|Sunflower|flower summer
🌱|Seedling|grow plant new
🌳|Tree|
🍀|Four leaves|luck clover
🍂|Fallen leaves|autumn
☀️|Sun|weather summer
🌙|Moon|night
⭐|Star|favourite
🌧️|Rain|weather
⛄|Snowman|winter cold
🌈|Rainbow|weather pride
🌊|Wave|sea water`,
  Food: `☕|Coffee|tea hot drink
🍵|Green tea|drink
🍺|Beer|drink pub cheers
🍷|Wine|drink
🥂|Glasses|cheers celebrate toast
🍞|Bread|loaf
🥐|Croissant|breakfast
🧀|Cheese|
🥚|Egg|
🍎|Apple|fruit
🍋|Lemon|fruit sour
🍓|Strawberry|fruit
🍑|Peach|fruit|A peach. Seldom only a peach
🍆|Aubergine|vegetable eggplant|An aubergine. Seldom only that
🥕|Carrot|vegetable
🍄|Mushroom|
🌶️|Chilli|hot spicy
🍕|Pizza|
🍔|Burger|
🍜|Noodles|soup ramen
🍣|Sushi|fish
🍚|Rice|
🥗|Salad|healthy
🍿|Popcorn|film|This will be good to watch
🍰|Cake|slice dessert
🎂|Birthday cake|celebrate
🍪|Biscuit|cookie
🍫|Chocolate|
🍦|Ice cream|summer
🍯|Honey|sweet`,
  Things: `🎉|Popper|party congratulations celebrate
🎁|Present|gift birthday
🎈|Balloon|party
🔥|Fire|hot great|Very good, or literally on fire
💯|Hundred|perfect agree|Completely
💡|Light bulb|idea
📌|Pin|save important
📎|Paper clip|attach
✏️|Pencil|write edit
📚|Books|read study
📷|Camera|photo picture
🎨|Paints|art design
🎵|Music|song note
🎧|Headphones|music listen
⏰|Alarm clock|time late
📅|Calendar|date day
✉️|Letter|mail post
📦|Parcel|box delivery post
🔑|Key|lock
🏠|House|home
✈️|Aeroplane|travel fly holiday
🚆|Train|travel
🚲|Bicycle|ride
⚽|Football|sport
🏆|Cup|win trophy
💰|Money|rich
☂️|Umbrella|rain
🕯️|Candle|light`,
  Signs: `❤️|Red heart|love|Love. The plainest of them
🧡|Orange heart|love|Warm, a step short of red
💛|Yellow heart|love friend|Friendship
💚|Green heart|love
💙|Blue heart|love|Loyal, calm
💜|Purple heart|love
🖤|Black heart|love dark|Dry humour, or grief
🤍|White heart|love|Often for someone who has died
💔|Broken heart|sad love
💕|Two hearts|love
✅|Done|yes tick check
❌|No|wrong cross
❓|Question|what
❗|Exclamation|important
⚠️|Warning|careful
🚫|Not allowed|no stop
♻️|Recycle|again green
➕|Plus|add
➡️|Right|next arrow
⬅️|Left|back arrow
⬆️|Up|arrow
⬇️|Down|arrow
🔁|Again|repeat loop
💤|Sleep|tired zzz
💬|Speech|talk message
🔔|Bell|remind alert
🔒|Locked|private secret
🟢|Green|go free`,
};

export const faces: Emoji[] = FACES.split("\n").map((l) => {
  const [char, name, x, y, words, note] = l.split("|");
  return { char, name, x: Number(x), y: Number(y), words, note };
});
export const groups: { id: string; list: Emoji[] }[] = Object.entries(REST).map(([id, text]) => ({
  id,
  list: text.split("\n").map((l) => {
    const [char, name, words, note, tone] = l.split("|");
    return { char, name, words: words ?? "", note: note || undefined, tone: tone === "t" };
  }),
}));

/** Those that fit what is typed: names first, then words, then notes. */
export function findEmoji(q: string) {
  const typed = q.toLowerCase().split(/\s+/).filter(Boolean);
  const begins = (s: string, t: string) => s.toLowerCase().split(/[^\p{L}]+/u).some((w) => w.startsWith(t));
  return [...faces, ...groups.flatMap((g) => g.list)]
    .map((e) => ({ e, rank: Math.max(...typed.map((t) => (begins(e.name, t) ? 0 : begins(e.words, t) ? 1 : begins(e.note ?? "", t) ? 2 : 9))) }))
    .filter((r) => r.rank < 9)
    .sort((a, b) => a.rank - b.rank)
    .map((r) => r.e);
}

const TONES = ["", "\u{1F3FB}", "\u{1F3FC}", "\u{1F3FD}", "\u{1F3FE}", "\u{1F3FF}"];
export const toned = (e: Emoji, tone: number) => (e.tone && tone ? e.char.replace("\uFE0F", "") + TONES[tone] : e.char);

/** Faces with nearly the same feeling would lie on top of each other, so they are eased apart until each can be seen. */
export function spread(list: Emoji[], w: number, h: number, room: number) {
  const pad = room * 0.62;
  // the words have the top and the bottom line
  const [roof, floor] = [pad + 15, h - pad - 19];
  const p = list.map((e) => ({ x: pad + ((e.x! + 1) / 2) * (w - 2 * pad), y: floor - e.y! * (floor - roof) }));
  const home = p.map((q) => ({ ...q }));
  for (let turn = 0; turn < 160; turn++) {
    for (let i = 0; i < p.length; i++)
      for (let j = i + 1; j < p.length; j++) {
        const [dx, dy] = [p[j].x - p[i].x || 0.01 * (j - i), p[j].y - p[i].y];
        const d = Math.hypot(dx, dy) || 0.01;
        if (d >= room) continue;
        const by = (room - d) / 2 / d;
        p[i].x -= dx * by;
        p[i].y -= dy * by;
        p[j].x += dx * by;
        p[j].y += dy * by;
      }
    p.forEach((q, i) => {
      // drawn a little back to where it belongs, while there is time
      const k = turn < 110 ? 0.03 : 0;
      q.x = Math.min(w - pad, Math.max(pad, q.x + (home[i].x - q.x) * k));
      q.y = Math.min(floor, Math.max(roof, q.y + (home[i].y - q.y) * k));
    });
  }
  return p;
}
