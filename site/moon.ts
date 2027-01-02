/** The parts on the home page: their styles come in one sheet with it. */
export const HOME_PARTS = ["weather", "globe", "trip", "model-picker", "turntable", "kanban", "notifications", "password", "time", "notification-settings", "range", "bar-chart", "flow", "signature", "inbox", "dashboard", "pricing", "changelog", "sign-in"];

/** Where a sheet is: a part's by its id, a group's as "group-charts", "home", "theming", or "all" of them. */
export const sheet = (name: string) => `/moon/${process.env.NEXT_PUBLIC_MOON}/${name}.css`;
