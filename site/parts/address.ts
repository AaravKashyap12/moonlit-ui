import type { PartMeta } from "@/site/parts/types";

export const part: PartMeta = {
  id: "address",
  name: "Address field",
  kind: "Component",
  purpose: "Takes a whole address in one go, and writes it on the envelope.",
  behaviour:
    "Type or paste it all, in any order. It is written on the envelope as that country’s post wants it, with a gap wherever something is missing. Any line can be put right by hand. Send it abroad and it goes by air.",
  file: "registry/moonlit/address-field.tsx",
  deps: ["lucide-react"],
  states: [
    { id: "gap", label: "Something missing" },
    { id: "abroad", label: "Going abroad" },
    { id: "empty", label: "Empty" },
  ],
  checklist: [
    "Reads “12 rue oberkampf 75011 paris” as it stands: no commas and no capitals needed",
    "Knows the order and the postcode of 22 countries: Paris after its number, Bristol on its own line in capitals",
    "The country finds itself from what is written, or is chosen",
    "It says what is missing by name, and takes you to it",
    "“Postcodes there look like BS1 4DJ” when one is short",
    "It looks nothing up and sends nothing anywhere, so it can’t know whether a house is there",
    "It goes by the shape of the words, so it can be wrong: of twenty addresses it had never seen, it read fifteen right. The other five were then mended. Every line on the envelope can be written on",
    "Paste a whole address on any one line of the envelope and it is read just the same",
    "Browsers can fill it in, line by line",
    "The envelope is paper by night as well",
    "Reduced motion: the stripes and the label are simply there",
  ],
  keys: [
    ["Tab", "From the lines of the envelope to the one box"],
    ["Enter", "In the box: a new line, as addresses have"],
  ],
  props: [
    ["value, defaultValue", "Address", "{ name, extra, street, town, region, postcode, country }"],
    ["onValueChange", "(value, { missing, ready, printed }) => void", "printed is ready for a label"],
    ["home", "string = “GB”", "Where it is posted from, and the country meant when none is said"],
    ["defaultText", "string", "What is in the one box to begin with"],
    ["locale", "string = “en-GB”", "For the names of countries"],
    ["readAddress, writeAddress, wanting", "functions", "The same reading and writing, for your server"],
  ],
  motion: [
    ["Going abroad", "the striped edge comes up in 420 ms, and the blue label is stuck on with a small thud"],
    ["Writing", "each line is there as you type it"],
  ],
  rules: [
    "For parcels, have a carrier check it as well. This knows how an address looks, not whether it is real.",
    "Keep the pieces, and print with writeAddress.",
    "Ask for a phone number only if somebody will ring it.",
  ],
  usage: {
    imports: `import { AddressField } from "@/components/moonlit/address-field";`,
    code: `<AddressField
  home="GB"
  onValueChange={(address, { ready, printed }) => {
    if (ready) save(address, printed);
  }}
/>`,
  },
};
