/*
 * Every demo at once, for the server only: it renders the page from these, so
 * each part's place and look are in the first paint. The browser never loads
 * this file; it fetches parts one at a time (lazy-demo.tsx).
 *
 * Made by tools/light.mjs from site/parts/index.ts. Don't change it by hand.
 */
import type { Demo } from "./types";
import { demo as d_seats } from "./seats";
import { demo as d_swatches } from "./swatches";
import { demo as d_tables } from "./tables";
import { demo as d_gradient } from "./gradient";
import { demo as d_address } from "./address";
import { demo as d_pad } from "./pad";
import { demo as d_folio } from "./folio";
import { demo as d_prints } from "./prints";
import { demo as d_peel } from "./peel";
import { demo as d_score } from "./score";
import { demo as d_folder } from "./folder";
import { demo as d_hours } from "./hours";
import { demo as d_witness } from "./witness";
import { demo as d_measure } from "./measure";
import { demo as d_approval } from "./approval";
import { demo as d_run } from "./run";
import { demo as d_answer } from "./answer";
import { demo as d_prompt } from "./prompt";
import { demo as d_thinking } from "./thinking";
import { demo as d_tool_call } from "./tool-call";
import { demo as d_code_stream } from "./code-stream";
import { demo as d_context } from "./context";
import { demo as d_branches } from "./branches";
import { demo as d_voice } from "./voice";
import { demo as d_suggestions } from "./suggestions";
import { demo as d_artifact } from "./artifact";
import { demo as d_research } from "./research";
import { demo as d_task_queue } from "./task-queue";
import { demo as d_rewind } from "./rewind";
import { demo as d_memory } from "./memory";
import { demo as d_variations } from "./variations";
import { demo as d_answer_compare } from "./answer-compare";
import { demo as d_steer } from "./steer";
import { demo as d_agent_screen } from "./agent-screen";
import { demo as d_fill_in } from "./fill-in";
import { demo as d_correction } from "./correction";
import { demo as d_what_it_read } from "./what-it-read";
import { demo as d_usage_line } from "./usage-line";
import { demo as d_model_picker } from "./model-picker";
import { demo as d_data_answer } from "./data-answer";
import { demo as d_thread } from "./thread";
import { demo as d_inbox } from "./inbox";
import { demo as d_dashboard } from "./dashboard";
import { demo as d_sign_in } from "./sign-in";
import { demo as d_notification_settings } from "./notification-settings";
import { demo as d_hero_live } from "./hero-live";
import { demo as d_changelog } from "./changelog";
import { demo as d_footer } from "./footer";
import { demo as d_pricing } from "./pricing";
import { demo as d_team_members } from "./team-members";
import { demo as d_calendar_app } from "./calendar-app";
import { demo as d_questions } from "./questions";
import { demo as d_call_to_action } from "./call-to-action";
import { demo as d_onboarding } from "./onboarding";
import { demo as d_features } from "./features";
import { demo as d_not_found } from "./not-found";
import { demo as d_chat_app } from "./chat-app";
import { demo as d_search_results } from "./search-results";
import { demo as d_quotes } from "./quotes";
import { demo as d_checkout } from "./checkout";
import { demo as d_order_tracking } from "./order-tracking";
import { demo as d_invoice } from "./invoice";
import { demo as d_billing } from "./billing";
import { demo as d_file_library } from "./file-library";
import { demo as d_booking } from "./booking";
import { demo as d_nights } from "./nights";
import { demo as d_replies } from "./replies";
import { demo as d_spending } from "./spending";
import { demo as d_subscriptions } from "./subscriptions";
import { demo as d_keep_in_touch } from "./keep-in-touch";
import { demo as d_meetings } from "./meetings";
import { demo as d_home_energy } from "./home-energy";
import { demo as d_bookshelf } from "./bookshelf";
import { demo as d_article } from "./article";
import { demo as d_newsletter } from "./newsletter";
import { demo as d_numbers } from "./numbers";
import { demo as d_logo_row } from "./logo-row";
import { demo as d_photographs } from "./photographs";
import { demo as d_owed } from "./owed";
import { demo as d_shop_week } from "./shop-week";
import { demo as d_time_off } from "./time-off";
import { demo as d_comparison } from "./comparison";
import { demo as d_roadmap } from "./roadmap";
import { demo as d_status_page } from "./status-page";
import { demo as d_contact } from "./contact";
import { demo as d_product } from "./product";
import { demo as d_api_keys } from "./api-keys";
import { demo as d_trip } from "./trip";
import { demo as d_availability } from "./availability";
import { demo as d_button } from "./button";
import { demo as d_split_button } from "./split-button";
import { demo as d_copy } from "./copy";
import { demo as d_bin } from "./bin";
import { demo as d_stamp } from "./stamp";
import { demo as d_confirm } from "./confirm";
import { demo as d_theme_toggle } from "./theme-toggle";
import { demo as d_swipe } from "./swipe";
import { demo as d_reactions } from "./reactions";
import { demo as d_toast } from "./toast";
import { demo as d_alert } from "./alert";
import { demo as d_progress } from "./progress";
import { demo as d_meter } from "./meter";
import { demo as d_skeleton } from "./skeleton";
import { demo as d_empty } from "./empty";
import { demo as d_live_pill } from "./live-pill";
import { demo as d_notifications } from "./notifications";
import { demo as d_announcement_bar } from "./announcement-bar";
import { demo as d_undo_bar } from "./undo-bar";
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
import { demo as d_colour } from "./colour";
import { demo as d_time } from "./time";
import { demo as d_curve } from "./curve";
import { demo as d_password } from "./password";
import { demo as d_range } from "./range";
import { demo as d_shortcut } from "./shortcut";
import { demo as d_crop } from "./crop";
import { demo as d_wheel } from "./wheel";
import { demo as d_phone } from "./phone";
import { demo as d_money } from "./money";
import { demo as d_size } from "./size";
import { demo as d_transfer } from "./transfer";
import { demo as d_segmented } from "./segmented";
import { demo as d_search } from "./search";
import { demo as d_mention } from "./mention";
import { demo as d_emoji } from "./emoji";
import { demo as d_quantity } from "./quantity";
import { demo as d_repeat } from "./repeat";
import { demo as d_dates } from "./dates";
import { demo as d_duration } from "./duration";
import { demo as d_split } from "./split";
import { demo as d_text_size } from "./text-size";
import { demo as d_opening } from "./opening";
import { demo as d_currency } from "./currency";
import { demo as d_tabs } from "./tabs";
import { demo as d_breadcrumb } from "./breadcrumb";
import { demo as d_pagination } from "./pagination";
import { demo as d_steps } from "./steps";
import { demo as d_tree } from "./tree";
import { demo as d_command } from "./command";
import { demo as d_sidebar } from "./sidebar";
import { demo as d_dock } from "./dock";
import { demo as d_contents } from "./contents";
import { demo as d_radial_menu } from "./radial-menu";
import { demo as d_workspace_switcher } from "./workspace-switcher";
import { demo as d_swipe_list } from "./swipe-list";
import { demo as d_tab_strip } from "./tab-strip";
import { demo as d_mega_menu } from "./mega-menu";
import { demo as d_pull_to_refresh } from "./pull-to-refresh";
import { demo as d_swipe_cards } from "./swipe-cards";
import { demo as d_bottom_bar } from "./bottom-bar";
import { demo as d_account_menu } from "./account-menu";
import { demo as d_find_in_page } from "./find-in-page";
import { demo as d_nested_menu } from "./nested-menu";
import { demo as d_overview } from "./overview";
import { demo as d_dropdown } from "./dropdown";
import { demo as d_context_menu } from "./context-menu";
import { demo as d_popover } from "./popover";
import { demo as d_hovercard } from "./hovercard";
import { demo as d_tooltip } from "./tooltip";
import { demo as d_dialog } from "./dialog";
import { demo as d_drawer } from "./drawer";
import { demo as d_lightbox } from "./lightbox";
import { demo as d_bottom_sheet } from "./bottom-sheet";
import { demo as d_tour } from "./tour";
import { demo as d_consent } from "./consent";
import { demo as d_action_sheet } from "./action-sheet";
import { demo as d_floating_toolbar } from "./floating-toolbar";
import { demo as d_shortcuts } from "./shortcuts";
import { demo as d_share_sheet } from "./share-sheet";
import { demo as d_explain } from "./explain";
import { demo as d_side_form } from "./side-form";
import { demo as d_card } from "./card";
import { demo as d_accordion } from "./accordion";
import { demo as d_resizable } from "./resizable";
import { demo as d_carousel } from "./carousel";
import { demo as d_sortable } from "./sortable";
import { demo as d_window } from "./window";
import { demo as d_canvas } from "./canvas";
import { demo as d_scroll_area } from "./scroll-area";
import { demo as d_side_by_side } from "./side-by-side";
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
import { demo as d_kanban } from "./kanban";
import { demo as d_uptime } from "./uptime";
import { demo as d_gantt } from "./gantt";
import { demo as d_log_viewer } from "./log-viewer";
import { demo as d_trend_table } from "./trend-table";
import { demo as d_org_chart } from "./org-chart";
import { demo as d_workflow } from "./workflow";
import { demo as d_event_calendar } from "./event-calendar";
import { demo as d_data_grid } from "./data-grid";
import { demo as d_pivot } from "./pivot";
import { demo as d_json_viewer } from "./json-viewer";
import { demo as d_bar_chart } from "./bar-chart";
import { demo as d_donut } from "./donut";
import { demo as d_flow } from "./flow";
import { demo as d_surface } from "./surface";
import { demo as d_network } from "./network";
import { demo as d_scatter } from "./scatter";
import { demo as d_waterfall } from "./waterfall";
import { demo as d_treemap } from "./treemap";
import { demo as d_cohort } from "./cohort";
import { demo as d_funnel } from "./funnel";
import { demo as d_small_multiples } from "./small-multiples";
import { demo as d_beeswarm } from "./beeswarm";
import { demo as d_radar } from "./radar";
import { demo as d_turntable } from "./turntable";
import { demo as d_picture } from "./picture";
import { demo as d_weather } from "./weather";
import { demo as d_loupe } from "./loupe";
import { demo as d_music_box } from "./music-box";
import { demo as d_globe } from "./globe";
import { demo as d_clock } from "./clock";
import { demo as d_gift_card } from "./gift-card";
import { demo as d_woodblock } from "./woodblock";
import { demo as d_loop_disc } from "./loop-disc";
import { demo as d_ensemble } from "./ensemble";
import { demo as d_gallery_wall } from "./gallery-wall";
import { demo as d_sampler } from "./sampler";
import { demo as d_rubbing } from "./rubbing";
import { demo as d_countdown } from "./countdown";
import { demo as d_brass } from "./brass";
import { demo as d_plate } from "./plate";
import { demo as d_album } from "./album";
import { demo as d_highlighter } from "./highlighter";
import { demo as d_fitted } from "./fitted";
import { demo as d_reword } from "./reword";
import { demo as d_running_total } from "./running-total";
import { demo as d_proof } from "./proof";
import { demo as d_skim } from "./skim";

export const all: Record<string, Demo> = {
  seats: d_seats,
  swatches: d_swatches,
  tables: d_tables,
  gradient: d_gradient,
  address: d_address,
  pad: d_pad,
  folio: d_folio,
  prints: d_prints,
  peel: d_peel,
  score: d_score,
  folder: d_folder,
  hours: d_hours,
  witness: d_witness,
  measure: d_measure,
  approval: d_approval,
  run: d_run,
  answer: d_answer,
  prompt: d_prompt,
  thinking: d_thinking,
  "tool-call": d_tool_call,
  "code-stream": d_code_stream,
  context: d_context,
  branches: d_branches,
  voice: d_voice,
  suggestions: d_suggestions,
  artifact: d_artifact,
  research: d_research,
  "task-queue": d_task_queue,
  rewind: d_rewind,
  memory: d_memory,
  variations: d_variations,
  "answer-compare": d_answer_compare,
  steer: d_steer,
  "agent-screen": d_agent_screen,
  "fill-in": d_fill_in,
  correction: d_correction,
  "what-it-read": d_what_it_read,
  "usage-line": d_usage_line,
  "model-picker": d_model_picker,
  "data-answer": d_data_answer,
  thread: d_thread,
  inbox: d_inbox,
  dashboard: d_dashboard,
  "sign-in": d_sign_in,
  "notification-settings": d_notification_settings,
  "hero-live": d_hero_live,
  changelog: d_changelog,
  footer: d_footer,
  pricing: d_pricing,
  "team-members": d_team_members,
  "calendar-app": d_calendar_app,
  questions: d_questions,
  "call-to-action": d_call_to_action,
  onboarding: d_onboarding,
  features: d_features,
  "not-found": d_not_found,
  "chat-app": d_chat_app,
  "search-results": d_search_results,
  quotes: d_quotes,
  checkout: d_checkout,
  "order-tracking": d_order_tracking,
  invoice: d_invoice,
  billing: d_billing,
  "file-library": d_file_library,
  booking: d_booking,
  nights: d_nights,
  replies: d_replies,
  spending: d_spending,
  subscriptions: d_subscriptions,
  "keep-in-touch": d_keep_in_touch,
  meetings: d_meetings,
  "home-energy": d_home_energy,
  bookshelf: d_bookshelf,
  article: d_article,
  newsletter: d_newsletter,
  numbers: d_numbers,
  "logo-row": d_logo_row,
  photographs: d_photographs,
  owed: d_owed,
  "shop-week": d_shop_week,
  "time-off": d_time_off,
  comparison: d_comparison,
  roadmap: d_roadmap,
  "status-page": d_status_page,
  contact: d_contact,
  product: d_product,
  "api-keys": d_api_keys,
  trip: d_trip,
  availability: d_availability,
  button: d_button,
  "split-button": d_split_button,
  copy: d_copy,
  bin: d_bin,
  stamp: d_stamp,
  confirm: d_confirm,
  "theme-toggle": d_theme_toggle,
  swipe: d_swipe,
  reactions: d_reactions,
  toast: d_toast,
  alert: d_alert,
  progress: d_progress,
  meter: d_meter,
  skeleton: d_skeleton,
  empty: d_empty,
  "live-pill": d_live_pill,
  notifications: d_notifications,
  "announcement-bar": d_announcement_bar,
  "undo-bar": d_undo_bar,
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
  colour: d_colour,
  time: d_time,
  curve: d_curve,
  password: d_password,
  range: d_range,
  shortcut: d_shortcut,
  crop: d_crop,
  wheel: d_wheel,
  phone: d_phone,
  money: d_money,
  size: d_size,
  transfer: d_transfer,
  segmented: d_segmented,
  search: d_search,
  mention: d_mention,
  emoji: d_emoji,
  quantity: d_quantity,
  repeat: d_repeat,
  dates: d_dates,
  duration: d_duration,
  split: d_split,
  "text-size": d_text_size,
  opening: d_opening,
  currency: d_currency,
  tabs: d_tabs,
  breadcrumb: d_breadcrumb,
  pagination: d_pagination,
  steps: d_steps,
  tree: d_tree,
  command: d_command,
  sidebar: d_sidebar,
  dock: d_dock,
  contents: d_contents,
  "radial-menu": d_radial_menu,
  "workspace-switcher": d_workspace_switcher,
  "swipe-list": d_swipe_list,
  "tab-strip": d_tab_strip,
  "mega-menu": d_mega_menu,
  "pull-to-refresh": d_pull_to_refresh,
  "swipe-cards": d_swipe_cards,
  "bottom-bar": d_bottom_bar,
  "account-menu": d_account_menu,
  "find-in-page": d_find_in_page,
  "nested-menu": d_nested_menu,
  overview: d_overview,
  dropdown: d_dropdown,
  "context-menu": d_context_menu,
  popover: d_popover,
  hovercard: d_hovercard,
  tooltip: d_tooltip,
  dialog: d_dialog,
  drawer: d_drawer,
  lightbox: d_lightbox,
  "bottom-sheet": d_bottom_sheet,
  tour: d_tour,
  consent: d_consent,
  "action-sheet": d_action_sheet,
  "floating-toolbar": d_floating_toolbar,
  shortcuts: d_shortcuts,
  "share-sheet": d_share_sheet,
  explain: d_explain,
  "side-form": d_side_form,
  card: d_card,
  accordion: d_accordion,
  resizable: d_resizable,
  carousel: d_carousel,
  sortable: d_sortable,
  window: d_window,
  canvas: d_canvas,
  "scroll-area": d_scroll_area,
  "side-by-side": d_side_by_side,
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
  kanban: d_kanban,
  uptime: d_uptime,
  gantt: d_gantt,
  "log-viewer": d_log_viewer,
  "trend-table": d_trend_table,
  "org-chart": d_org_chart,
  workflow: d_workflow,
  "event-calendar": d_event_calendar,
  "data-grid": d_data_grid,
  pivot: d_pivot,
  "json-viewer": d_json_viewer,
  "bar-chart": d_bar_chart,
  donut: d_donut,
  flow: d_flow,
  surface: d_surface,
  network: d_network,
  scatter: d_scatter,
  waterfall: d_waterfall,
  treemap: d_treemap,
  cohort: d_cohort,
  funnel: d_funnel,
  "small-multiples": d_small_multiples,
  beeswarm: d_beeswarm,
  radar: d_radar,
  turntable: d_turntable,
  picture: d_picture,
  weather: d_weather,
  loupe: d_loupe,
  "music-box": d_music_box,
  globe: d_globe,
  clock: d_clock,
  "gift-card": d_gift_card,
  woodblock: d_woodblock,
  "loop-disc": d_loop_disc,
  ensemble: d_ensemble,
  "gallery-wall": d_gallery_wall,
  sampler: d_sampler,
  rubbing: d_rubbing,
  countdown: d_countdown,
  brass: d_brass,
  plate: d_plate,
  album: d_album,
  highlighter: d_highlighter,
  fitted: d_fitted,
  reword: d_reword,
  "running-total": d_running_total,
  proof: d_proof,
  skim: d_skim,
};
