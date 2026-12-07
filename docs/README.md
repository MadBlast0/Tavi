# Documentation

Two kinds of document live here, and they are kept apart on purpose.

| | What it is | Where it lives |
|---|---|---|
| **The app as it is** | What the code does now, and where each thing lives | `docs/` — this folder, and [`architecture.md`](architecture.md), [`storage.md`](storage.md) and [`layout.md`](layout.md) |
| **The app as it is meant to become** | What is deferred, what was planned, and what has not been built | [`docs/plan/`](plan/) |

A document in `docs/` describes something that is true of the code you can
read today. A document in `docs/plan/` describes something that is not true
yet. The difference matters: a reader who finds a description of the current
app can rely on it, and a reader who finds a plan knows not to.

---

## The app as it is

| Document | What it covers |
|---|---|
| [`architecture.md`](architecture.md) | How the app is put together: the surfaces, the storage layer, the boundaries that were settled, and the table of gaps that were closed and the two that were found by auditing the work |
| [`storage.md`](storage.md) | Where every piece of data lives, on each platform, what it is worth, how long it is kept, and what removes it — and the design behind it |
| [`layout.md`](layout.md) | Every element that owns a height or a scrollbar: the window's floor, the height chain, what scrolls and what does not, the container a workspace will live in, and what changed |

The [README](../README.md) is the front door: what the app is, how to run it,
and what it does and does not do.

## The app as it is meant to become

| Document | What it covers |
|---|---|
| [`plan/later-on.md`](plan/later-on.md) | What is deferred, and why: the features that were deliberately left out, the things noticed while building, and the three that need a machine to check |
| [`plan/docking.md`](plan/docking.md) | Which layout engine the workspace is built on and why: the requirements, the three candidates, the decision, what it does not settle, and the smallest experiment that would prove it |
| [`plan/ui-ux-backlog.md`](plan/ui-ux-backlog.md) | Every remaining UI/UX item, compared against the reference app: workspace chrome, session surface, pane fidelity, rail, pages, settings, menus, cross-cutting quality, and the reference features that need a product decision |
| [`plan/Plan_master.md`](plan/Plan_master.md) | The master plan the app was built from |
