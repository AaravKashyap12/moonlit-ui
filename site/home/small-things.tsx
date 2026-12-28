"use client";

import { useState } from "react";
import { enGB } from "date-fns/locale";
import { Send } from "lucide-react";
import { AvatarGroup } from "@/registry/moonlit/avatar";
import { CheckboxItem } from "@/registry/moonlit/checkbox";
import { CopyButton } from "@/registry/moonlit/copy-button";
import { DatePicker } from "@/registry/moonlit/date-picker";
import { DropdownMenuItem } from "@/registry/moonlit/dropdown-menu";
import { NumberStepper } from "@/registry/moonlit/number-stepper";
import { Rating } from "@/registry/moonlit/rating";
import { Select, SelectContent, SelectItem, SelectTrigger } from "@/registry/moonlit/select";
import { Slider } from "@/registry/moonlit/slider";
import { SplitButton, SplitButtonAction, SplitButtonMenu } from "@/registry/moonlit/split-button";
import { Switch } from "@/registry/moonlit/switch";
import { Tabs, TabsList, TabsTab } from "@/registry/moonlit/tabs";
import { TagInput } from "@/registry/moonlit/tag-input";
import { useToast } from "@/registry/moonlit/toast";
import { cn } from "@/lib/utils";
import { part } from "@/site/parts/button";
import type { Demo } from "@/site/demos/types";

/*
 * The parts a page is mostly made of, set out like type in a tray: twelve small
 * working things on the snow, no cards, each standing on a shared line with its
 * name under it. They come straight after the pamphlet, so nobody has to go
 * looking to learn that this is a library of buttons and fields too.
 */

const PEOPLE = [
  { name: "Ines Duarte", src: "/art/face-ines.avif" },
  { name: "Kofi Mensah", src: "/art/face-kofi.avif" },
  { name: "Mei Tanaka", src: "/art/face-mei.avif" },
  { name: "Ravi Iyer", src: "/art/face-ravi.avif" },
  { name: "Ada Okafor", src: "/art/face-ada.avif" },
];
const terms = { "14": "Net 14", "30": "Net 30", "60": "Net 60" };

/** One thing on its line, and its name, which leads to its page. */
function Thing({ id, name, children, className }: { id: string; name: string; children: React.ReactNode; className?: string }) {
  return (
    <li className={cn("flex min-w-0 flex-col", className)}>
      {/* every row is as tall as its tallest thing, so one that grows moves only its own name */}
      <div className="flex min-h-9 items-end min-[520px]:min-h-[76px] [&>*]:min-w-0">{children}</div>
      <a
        href={`/components/${id}`}
        className="link-ink mt-4 w-fit rounded-sm font-editorial text-[16px] leading-6 text-muted-foreground italic outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-ring"
      >
        {name}
      </a>
    </li>
  );
}

function Tray() {
  const toast = useToast();
  const [date, setDate] = useState<Date | undefined>(new Date(2027, 0, 8));
  return (
    <ul className="grid grid-cols-1 gap-x-10 gap-y-11 min-[520px]:grid-cols-2 sm:gap-x-14 sm:gap-y-10 lg:grid-cols-3 xl:grid-cols-4 xl:gap-x-20">
      <Thing id="split-button" name="Split button">
        <SplitButton>
          <SplitButtonAction onClick={() => toast.add({ title: "Invoice sent", description: "INV-2041 to Northfield Studio", type: "success" })}>
            <Send aria-hidden />
            Send invoice
          </SplitButtonAction>
          <SplitButtonMenu label="More ways to send">
            <DropdownMenuItem>Schedule send…</DropdownMenuItem>
            <DropdownMenuItem>Send as draft</DropdownMenuItem>
          </SplitButtonMenu>
        </SplitButton>
      </Thing>
      <Thing id="date" name="Date picker">
        <DatePicker aria-label="Publish on" locale={enGB} value={date} onValueChange={setDate} />
      </Thing>
      <Thing id="stepper" name="Number stepper">
        <NumberStepper aria-label="Seats" defaultValue={12} min={1} max={250} />
      </Thing>
      <Thing id="switch" name="Switch">
        <label className="flex h-9 items-center gap-4 text-[15px] text-foreground">
          <Switch defaultChecked />
          Payment reminders
        </label>
      </Thing>
      <Thing id="tabs" name="Tabs" className="max-[519px]:hidden">
        <Tabs defaultValue="month">
          <TabsList aria-label="Period">
            <TabsTab value="week">Week</TabsTab>
            <TabsTab value="month">Month</TabsTab>
            <TabsTab value="year">Year</TabsTab>
          </TabsList>
        </Tabs>
      </Thing>
      <Thing id="slider" name="Slider">
        <Slider className="w-full" label="Leading" defaultValue={20} min={14} max={34} ticks={{ minor: 1, major: 5 }} unit="pt" />
      </Thing>
      <Thing id="rating" name="Rating">
        <Rating aria-label="Rate this proof" defaultValue={4} />
      </Thing>
      <Thing id="select" name="Select" className="max-[519px]:hidden">
        <Select items={terms} defaultValue="30">
          <SelectTrigger aria-label="Payment terms" />
          <SelectContent>
            {Object.entries(terms).map(([v, label]) => (
              <SelectItem key={v} value={v}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Thing>
      <Thing id="copy" name="Copy button" className="max-[519px]:hidden">
        <CopyButton value="INV-2041" variant="label">
          Copy invoice number
        </CopyButton>
      </Thing>
      <Thing id="tags" name="Tag input" className="max-[519px]:hidden">
        <TagInput className="w-full" aria-label="Subjects" defaultValue={["Letterpress", "Paper"]} suggestions={["Binding", "Letterpress", "Paper", "Risograph", "Typography"]} max={6} placeholder="Add" />
      </Thing>
      <Thing id="checkbox" name="Checkbox">
        <CheckboxItem variant="task">Chase INV-2039</CheckboxItem>
      </Thing>
      <Thing id="avatar" name="Avatar" className="max-[519px]:hidden">
        <AvatarGroup label="Who is on this job" size="md" max={5} people={PEOPLE} />
      </Thing>
    </ul>
  );
}

/** Given in the shape of a demo, so the page sends it as markup and wakes it in a quiet moment, like the others. */
export const demo: Demo = { part: { ...part, id: "small-things" }, Proof: Tray, Tile: () => null };
