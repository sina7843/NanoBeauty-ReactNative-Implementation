# Renders

One PNG per board. Each image is a contact sheet: the **top row is light mode, the bottom row dark mode**; each column is one state, labelled above it (`default`, then each tweak option, then a few combined states such as `state=offline+prepay=unbooked`).

`full-height/` shows the scrolling screens (STF-01, STF-27, STF-32, STF-46, WAL-01, WAL-06) tall enough to see everything below the fold.

The renders come from a local harness that mounts the real design-system bundle, not from the design canvas. The `.dc.html` boards in `../boards/` are the source of truth; open `../MANIFEST.md` for what each state means.
