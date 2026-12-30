import type { PartMeta } from "./types";
import { part as p_prints } from "./prints";
import { part as p_witness } from "./witness";
import { part as p_measure } from "./measure";
import { part as p_hours } from "./hours";
import { part as p_folio } from "./folio";
import { part as p_folder } from "./folder";
import { part as p_peel } from "./peel";
import { part as p_score } from "./score";
import { part as p_button } from "./button";
import { part as p_split_button } from "./split-button";
import { part as p_copy } from "./copy";
import { part as p_bin } from "./bin";
import { part as p_stamp } from "./stamp";
import { part as p_confirm } from "./confirm";
import { part as p_theme_toggle } from "./theme-toggle";
import { part as p_toast } from "./toast";
import { part as p_alert } from "./alert";
import { part as p_progress } from "./progress";
import { part as p_meter } from "./meter";
import { part as p_skeleton } from "./skeleton";
import { part as p_empty } from "./empty";
import { part as p_field } from "./field";
import { part as p_combobox } from "./combobox";
import { part as p_select } from "./select";
import { part as p_choice } from "./choice";
import { part as p_checkbox } from "./checkbox";
import { part as p_radio } from "./radio";
import { part as p_switch } from "./switch";
import { part as p_stepper } from "./stepper";
import { part as p_slider } from "./slider";
import { part as p_dial } from "./dial";
import { part as p_date } from "./date";
import { part as p_otp } from "./otp";
import { part as p_rating } from "./rating";
import { part as p_tags } from "./tags";
import { part as p_inline_edit } from "./inline-edit";
import { part as p_composer } from "./composer";
import { part as p_signature } from "./signature";
import { part as p_file } from "./file";
import { part as p_upload } from "./upload";
import { part as p_tabs } from "./tabs";
import { part as p_breadcrumb } from "./breadcrumb";
import { part as p_pagination } from "./pagination";
import { part as p_steps } from "./steps";
import { part as p_tree } from "./tree";
import { part as p_command } from "./command";
import { part as p_dropdown } from "./dropdown";
import { part as p_context_menu } from "./context-menu";
import { part as p_popover } from "./popover";
import { part as p_hovercard } from "./hovercard";
import { part as p_tooltip } from "./tooltip";
import { part as p_dialog } from "./dialog";
import { part as p_drawer } from "./drawer";
import { part as p_lightbox } from "./lightbox";
import { part as p_card } from "./card";
import { part as p_accordion } from "./accordion";
import { part as p_resizable } from "./resizable";
import { part as p_carousel } from "./carousel";
import { part as p_sortable } from "./sortable";
import { part as p_table } from "./table";
import { part as p_filters } from "./filters";
import { part as p_chart } from "./chart";
import { part as p_stat } from "./stat";
import { part as p_heatmap } from "./heatmap";
import { part as p_timeline } from "./timeline";
import { part as p_compare } from "./compare";
import { part as p_avatar } from "./avatar";
import { part as p_badge } from "./badge";
import { part as p_kbd } from "./kbd";
import { part as p_approval } from "./approval";
import { part as p_run } from "./run";
import { part as p_answer } from "./answer";
import { part as p_inbox } from "./inbox";
import { part as p_dashboard } from "./dashboard";
import { part as p_sign_in } from "./sign-in";
import { part as p_notification_settings } from "./notification-settings";
import { part as p_hero_live } from "./hero-live";
import { part as p_changelog } from "./changelog";
import { part as p_footer } from "./footer";
import { part as p_pricing } from "./pricing";
import { part as p_sidebar } from "./sidebar";
import { part as p_prompt } from "./prompt";
import { part as p_colour } from "./colour";
import { part as p_time } from "./time";
import { part as p_curve } from "./curve";
import { part as p_password } from "./password";
import { part as p_range } from "./range";
import { part as p_seats } from "./seats";
import { part as p_shortcut } from "./shortcut";
import { part as p_crop } from "./crop";
import { part as p_bar_chart } from "./bar-chart";
import { part as p_kanban } from "./kanban";
import { part as p_donut } from "./donut";
import { part as p_uptime } from "./uptime";
import { part as p_flow } from "./flow";
import { part as p_gantt } from "./gantt";
import { part as p_surface } from "./surface";
import { part as p_log_viewer } from "./log-viewer";
import { part as p_turntable } from "./turntable";
import { part as p_highlighter } from "./highlighter";
import { part as p_fitted } from "./fitted";
import { part as p_picture } from "./picture";
import { part as p_weather } from "./weather";
import { part as p_loupe } from "./loupe";
import { part as p_music_box } from "./music-box";
import { part as p_globe } from "./globe";
import { part as p_dock } from "./dock";
import { part as p_live_pill } from "./live-pill";
import { part as p_bottom_sheet } from "./bottom-sheet";
import { part as p_notifications } from "./notifications";
import { part as p_contents } from "./contents";
import { part as p_tour } from "./tour";
import { part as p_radial_menu } from "./radial-menu";
import { part as p_thinking } from "./thinking";
import { part as p_tool_call } from "./tool-call";
import { part as p_code_stream } from "./code-stream";
import { part as p_context } from "./context";
import { part as p_branches } from "./branches";
import { part as p_voice } from "./voice";
import { part as p_team_members } from "./team-members";
import { part as p_calendar_app } from "./calendar-app";
import { part as p_questions } from "./questions";
import { part as p_call_to_action } from "./call-to-action";
import { part as p_onboarding } from "./onboarding";
import { part as p_features } from "./features";
import { part as p_not_found } from "./not-found";
import { part as p_chat_app } from "./chat-app";
import { part as p_suggestions } from "./suggestions";
import { part as p_search_results } from "./search-results";
import { part as p_quotes } from "./quotes";
import { part as p_checkout } from "./checkout";
import { part as p_order_tracking } from "./order-tracking";
import { part as p_invoice } from "./invoice";
import { part as p_billing } from "./billing";
import { part as p_file_library } from "./file-library";
import { part as p_booking } from "./booking";
import { part as p_nights } from "./nights";
import { part as p_replies } from "./replies";
import { part as p_spending } from "./spending";
import { part as p_subscriptions } from "./subscriptions";
import { part as p_keep_in_touch } from "./keep-in-touch";
import { part as p_meetings } from "./meetings";
import { part as p_home_energy } from "./home-energy";
import { part as p_bookshelf } from "./bookshelf";
import { part as p_consent } from "./consent";
import { part as p_workspace_switcher } from "./workspace-switcher";
import { part as p_action_sheet } from "./action-sheet";
import { part as p_swipe_list } from "./swipe-list";
import { part as p_tab_strip } from "./tab-strip";
import { part as p_mega_menu } from "./mega-menu";
import { part as p_window } from "./window";
import { part as p_floating_toolbar } from "./floating-toolbar";
import { part as p_gradient } from "./gradient";
import { part as p_wheel } from "./wheel";
import { part as p_phone } from "./phone";
import { part as p_swipe } from "./swipe";
import { part as p_money } from "./money";
import { part as p_size } from "./size";
import { part as p_reactions } from "./reactions";
import { part as p_transfer } from "./transfer";
import { part as p_clock } from "./clock";
import { part as p_gift_card } from "./gift-card";
import { part as p_woodblock } from "./woodblock";
import { part as p_reword } from "./reword";
import { part as p_loop_disc } from "./loop-disc";
import { part as p_running_total } from "./running-total";
import { part as p_ensemble } from "./ensemble";
import { part as p_gallery_wall } from "./gallery-wall";
import { part as p_network } from "./network";
import { part as p_scatter } from "./scatter";
import { part as p_waterfall } from "./waterfall";
import { part as p_treemap } from "./treemap";
import { part as p_trend_table } from "./trend-table";
import { part as p_org_chart } from "./org-chart";
import { part as p_workflow } from "./workflow";
import { part as p_event_calendar } from "./event-calendar";
import { part as p_artifact } from "./artifact";
import { part as p_research } from "./research";
import { part as p_task_queue } from "./task-queue";
import { part as p_rewind } from "./rewind";
import { part as p_memory } from "./memory";
import { part as p_variations } from "./variations";
import { part as p_answer_compare } from "./answer-compare";
import { part as p_steer } from "./steer";
import { part as p_segmented } from "./segmented";
import { part as p_search } from "./search";
import { part as p_mention } from "./mention";
import { part as p_emoji } from "./emoji";
import { part as p_pad } from "./pad";
import { part as p_address } from "./address";
import { part as p_swatches } from "./swatches";
import { part as p_quantity } from "./quantity";
import { part as p_sampler } from "./sampler";
import { part as p_rubbing } from "./rubbing";
import { part as p_countdown } from "./countdown";
import { part as p_brass } from "./brass";
import { part as p_plate } from "./plate";
import { part as p_proof } from "./proof";
import { part as p_skim } from "./skim";
import { part as p_album } from "./album";
import { part as p_pull_to_refresh } from "./pull-to-refresh";
import { part as p_swipe_cards } from "./swipe-cards";
import { part as p_shortcuts } from "./shortcuts";
import { part as p_canvas } from "./canvas";
import { part as p_bottom_bar } from "./bottom-bar";
import { part as p_share_sheet } from "./share-sheet";
import { part as p_account_menu } from "./account-menu";
import { part as p_announcement_bar } from "./announcement-bar";
import { part as p_find_in_page } from "./find-in-page";
import { part as p_explain } from "./explain";
import { part as p_nested_menu } from "./nested-menu";
import { part as p_scroll_area } from "./scroll-area";
import { part as p_undo_bar } from "./undo-bar";
import { part as p_side_form } from "./side-form";
import { part as p_overview } from "./overview";
import { part as p_side_by_side } from "./side-by-side";

/**
 * Catalogue metadata for every part, grouped by job and in order. Server-safe (no React),
 * so pages, metadata and agents.md read from here. Generated from one spec; keep the order.
 */
export const partGroups = [
  { id: "showpieces", title: "Showpieces", parts: [p_folio, p_score, p_peel, p_folder, p_witness, p_hours, p_measure, p_prints, p_seats, p_gradient, p_pad, p_address, p_swatches] },
  { id: "ai", title: "AI", parts: [p_approval, p_run, p_answer, p_prompt, p_thinking, p_tool_call, p_code_stream, p_context, p_branches, p_voice, p_suggestions, p_artifact, p_research, p_task_queue, p_rewind, p_memory, p_variations, p_answer_compare, p_steer] },
  { id: "blocks", title: "Blocks and whole screens", parts: [p_inbox, p_dashboard, p_sign_in, p_notification_settings, p_hero_live, p_changelog, p_footer, p_pricing, p_team_members, p_calendar_app, p_questions, p_call_to_action, p_onboarding, p_features, p_not_found, p_chat_app, p_search_results, p_quotes, p_checkout, p_order_tracking, p_invoice, p_billing, p_file_library, p_booking, p_nights, p_replies, p_spending, p_subscriptions, p_keep_in_touch, p_meetings, p_home_energy, p_bookshelf] },
  { id: "actions", title: "Actions", parts: [p_button, p_split_button, p_copy, p_bin, p_stamp, p_confirm, p_theme_toggle, p_swipe, p_reactions] },
  { id: "feedback", title: "Feedback and status", parts: [p_toast, p_alert, p_progress, p_meter, p_skeleton, p_empty, p_live_pill, p_notifications, p_announcement_bar, p_undo_bar] },
  { id: "inputs", title: "Inputs", parts: [p_field, p_combobox, p_select, p_choice, p_checkbox, p_radio, p_switch, p_stepper, p_slider, p_dial, p_date, p_otp, p_rating, p_tags, p_inline_edit, p_composer, p_signature, p_file, p_upload, p_colour, p_time, p_curve, p_password, p_range, p_shortcut, p_crop, p_wheel, p_phone, p_money, p_size, p_transfer, p_segmented, p_search, p_mention, p_emoji, p_quantity] },
  { id: "navigation", title: "Navigation", parts: [p_tabs, p_breadcrumb, p_pagination, p_steps, p_tree, p_command, p_sidebar, p_dock, p_contents, p_radial_menu, p_workspace_switcher, p_swipe_list, p_tab_strip, p_mega_menu, p_pull_to_refresh, p_swipe_cards, p_bottom_bar, p_account_menu, p_find_in_page, p_nested_menu, p_overview] },
  { id: "overlays", title: "Menus and overlays", parts: [p_dropdown, p_context_menu, p_popover, p_hovercard, p_tooltip, p_dialog, p_drawer, p_lightbox, p_bottom_sheet, p_tour, p_consent, p_action_sheet, p_floating_toolbar, p_shortcuts, p_share_sheet, p_explain, p_side_form] },
  { id: "layout", title: "Layout and surfaces", parts: [p_card, p_accordion, p_resizable, p_carousel, p_sortable, p_window, p_canvas, p_scroll_area, p_side_by_side] },
  { id: "data", title: "Data display", parts: [p_table, p_filters, p_chart, p_stat, p_heatmap, p_timeline, p_compare, p_avatar, p_badge, p_kbd, p_kanban, p_uptime, p_gantt, p_log_viewer, p_trend_table, p_org_chart, p_workflow, p_event_calendar] },
  { id: "charts", title: "Charts", parts: [p_bar_chart, p_donut, p_flow, p_surface, p_network, p_scatter, p_waterfall, p_treemap] },
  { id: "media", title: "Pictures, sound and objects", parts: [p_turntable, p_picture, p_weather, p_loupe, p_music_box, p_globe, p_clock, p_gift_card, p_woodblock, p_loop_disc, p_ensemble, p_gallery_wall, p_sampler, p_rubbing, p_countdown, p_brass, p_plate, p_album] },
  { id: "text", title: "Words", parts: [p_highlighter, p_fitted, p_reword, p_running_total, p_proof, p_skim] },
] satisfies { id: string; title: string; parts: PartMeta[] }[];

export const partList: PartMeta[] = partGroups.flatMap((g) => g.parts);

export const groupOf: Record<string, string> = Object.fromEntries(
  partGroups.flatMap((g) => g.parts.map((p) => [p.id, g.title])),
);

/** Recently added parts, tagged "New" in the catalogue. */
export const newParts = new Set<string>([p_folio.id, p_score.id, p_peel.id, p_folder.id, p_witness.id, p_hours.id, p_measure.id, p_prints.id, p_dialog.id, p_badge.id, p_dial.id]);
