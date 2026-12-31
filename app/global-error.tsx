"use client";

/** When even the frame of the site broke. Nothing of the site can be counted on here, so it brings its own few styles. */
export default function Broken({ reset }: { reset: () => void }) {
  return (
    <html lang="en">
      <body style={{ margin: 0, minHeight: "100svh", display: "grid", placeItems: "center", background: "#fafafb", color: "#0c0d10", font: "16px/25px Inter, system-ui, sans-serif" }}>
        <title>This page broke · Moonlit UI</title>
        <main style={{ width: "min(100% - 48px, 460px)" }}>
          <h1 style={{ margin: 0, fontSize: 30, lineHeight: 1.1, letterSpacing: "-0.03em" }}>This page broke, and it’s our fault.</h1>
          <p style={{ margin: "14px 0 26px", color: "#5c606b" }}>Trying again often helps.</p>
          <button type="button" onClick={reset} style={{ height: 40, padding: "0 18px", border: 0, borderRadius: 10, background: "#0c0d10", color: "#fff", font: "inherit", fontSize: 14, fontWeight: 500, cursor: "pointer" }}>
            Try again
          </button>
          <a href="/" style={{ marginLeft: 18, color: "inherit", fontSize: 14 }}>
            Front page
          </a>
        </main>
      </body>
    </html>
  );
}
