/*
 * Every demo at once, for the server only: it renders the page from these, so
 * each part's place and look are in the first paint. The browser never loads
 * this file; it fetches parts one at a time (lazy-demo.tsx).
 */
import type { Demo } from "./types";
import { demo as d_folio } from "./folio";
import { demo as d_score } from "./score";
import { demo as d_peel } from "./peel";
import { demo as d_folder } from "./folder";
import { demo as d_witness } from "./witness";
import { demo as d_hours } from "./hours";
import { demo as d_measure } from "./measure";
import { demo as d_prints } from "./prints";
import { demo as d_button } from "./button";
import { demo as d_split_button } from "./split-button";
import { demo as d_copy } from "./copy";
import { demo as d_bin } from "./bin";
import { demo as d_stamp } from "./stamp";
import { demo as d_confirm } from "./confirm";
import { demo as d_theme_toggle } from "./theme-toggle";
import { demo as d_toast } from "./toast";
import { demo as d_alert } from "./alert";
import { demo as d_progress } from "./progress";
import { demo as d_meter } from "./meter";
import { demo as d_skeleton } from "./skeleton";
import { demo as d_empty } from "./empty";
import { demo as d_field } from "./field";
import { demo as d_combobox } from "./combobox";
import { demo as d_select } from "./select";
import { demo as d_choice } from "./choice";
import { demo as d_checkbox } from "./checkbox";
import { demo as d_radio } from "./radio";
import { demo as d_switch } from "./switch";
import { demo as d_stepper } from "./stepper";
import { demo as d_slider } from "./slider";
import { demo as d_dial } from "./dial";
import { demo as d_date } from "./date";
import { demo as d_otp } from "./otp";
import { demo as d_rating } from "./rating";
import { demo as d_tags } from "./tags";
import { demo as d_inline_edit } from "./inline-edit";
import { demo as d_composer } from "./composer";
import { demo as d_signature } from "./signature";
import { demo as d_file } from "./file";
import { demo as d_upload } from "./upload";
import { demo as d_tabs } from "./tabs";
import { demo as d_breadcrumb } from "./breadcrumb";
import { demo as d_pagination } from "./pagination";
import { demo as d_steps } from "./steps";
import { demo as d_tree } from "./tree";
import { demo as d_command } from "./command";
import { demo as d_dropdown } from "./dropdown";
import { demo as d_context_menu } from "./context-menu";
import { demo as d_popover } from "./popover";
import { demo as d_hovercard } from "./hovercard";
import { demo as d_tooltip } from "./tooltip";
import { demo as d_dialog } from "./dialog";
import { demo as d_drawer } from "./drawer";
import { demo as d_lightbox } from "./lightbox";
import { demo as d_card } from "./card";
import { demo as d_accordion } from "./accordion";
import { demo as d_resizable } from "./resizable";
import { demo as d_carousel } from "./carousel";
import { demo as d_sortable } from "./sortable";
import { demo as d_table } from "./table";
import { demo as d_filters } from "./filters";
import { demo as d_chart } from "./chart";
import { demo as d_stat } from "./stat";
import { demo as d_heatmap } from "./heatmap";
import { demo as d_timeline } from "./timeline";
import { demo as d_compare } from "./compare";
import { demo as d_avatar } from "./avatar";
import { demo as d_badge } from "./badge";
import { demo as d_kbd } from "./kbd";
import { demo as d_approval } from "./approval";
import { demo as d_run } from "./run";
import { demo as d_answer } from "./answer";
import { demo as d_inbox } from "./inbox";
import { demo as d_dashboard } from "./dashboard";
import { demo as d_sign_in } from "./sign-in";
import { demo as d_notification_settings } from "./notification-settings";
import { demo as d_hero_live } from "./hero-live";
import { demo as d_changelog } from "./changelog";
import { demo as d_footer } from "./footer";
import { demo as d_pricing } from "./pricing";

export const all: Record<string, Demo> = {
  folio: d_folio,
  score: d_score,
  peel: d_peel,
  folder: d_folder,
  witness: d_witness,
  hours: d_hours,
  measure: d_measure,
  prints: d_prints,
  button: d_button,
  "split-button": d_split_button,
  copy: d_copy,
  bin: d_bin,
  stamp: d_stamp,
  confirm: d_confirm,
  "theme-toggle": d_theme_toggle,
  toast: d_toast,
  alert: d_alert,
  progress: d_progress,
  meter: d_meter,
  skeleton: d_skeleton,
  empty: d_empty,
  field: d_field,
  combobox: d_combobox,
  select: d_select,
  choice: d_choice,
  checkbox: d_checkbox,
  radio: d_radio,
  switch: d_switch,
  stepper: d_stepper,
  slider: d_slider,
  dial: d_dial,
  date: d_date,
  otp: d_otp,
  rating: d_rating,
  tags: d_tags,
  "inline-edit": d_inline_edit,
  composer: d_composer,
  signature: d_signature,
  file: d_file,
  upload: d_upload,
  tabs: d_tabs,
  breadcrumb: d_breadcrumb,
  pagination: d_pagination,
  steps: d_steps,
  tree: d_tree,
  command: d_command,
  dropdown: d_dropdown,
  "context-menu": d_context_menu,
  popover: d_popover,
  hovercard: d_hovercard,
  tooltip: d_tooltip,
  dialog: d_dialog,
  drawer: d_drawer,
  lightbox: d_lightbox,
  card: d_card,
  accordion: d_accordion,
  resizable: d_resizable,
  carousel: d_carousel,
  sortable: d_sortable,
  table: d_table,
  filters: d_filters,
  chart: d_chart,
  stat: d_stat,
  heatmap: d_heatmap,
  timeline: d_timeline,
  compare: d_compare,
  avatar: d_avatar,
  badge: d_badge,
  kbd: d_kbd,
  approval: d_approval,
  run: d_run,
  answer: d_answer,
  inbox: d_inbox,
  dashboard: d_dashboard,
  "sign-in": d_sign_in,
  "notification-settings": d_notification_settings,
  "hero-live": d_hero_live,
  changelog: d_changelog,
  footer: d_footer,
  pricing: d_pricing,
};
