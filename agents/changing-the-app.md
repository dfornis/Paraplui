# Change the app

| Where | What |
| --- | --- |
| `web/` | The interface. `web/languages/` has a file for each language |
| `organizer/` | The server, the store, sharing and the command line. `system.py` has what differs between Mac and Windows, and `window.py` is the window on Windows |
| `agents/` | Instructions for work on the plan |
| `mac/` | The window and the calendar. `mac/build.sh` is needed only when something here changes |
| `release/` | `release/build.sh` makes the files to download, with Python included, in `dist/`. `.github/workflows/release.yml` does it on GitHub when a tag such as `v1.0.1` is pushed, and puts them under Releases |
| `preview/` | The preview on the web: the interface as it is, opened on the example plan, with a line that says so and a few rules for phones. `python3 preview/build.py` makes it in `dist/preview`, and `.github/workflows/preview.yml` puts it on the web when `web/` changes on `main` |
| `tests/` | Tests |

## Run it from the code

It needs Python 3.9 or later and no packages. `python3 -m organizer.server --open` opens it in the browser. On a Mac, `mac/build.sh` makes `Paraplui.app`, and needs Apple's command line tools (`xcode-select --install`).

## The plan of the person

- It lies in `my-plan/`, which Git ignores, or in the folder that `PHD_PLAN` names. Only `organizer/place.py` knows where.
- Always try changes on another plan: `PHD_PLAN=/tmp/try python3 -m organizer.server --port 8771 --open`.
- Put nothing personal in code, tests, examples or documentation. Make things up.
- If the meaning of a field changes, raise `LAYOUT` in `organizer/store.py` and add a function in `organizer/changes.py`. Older plans then follow at the next start, after a backup. Write a test with records in the old layout.

## The interface

- Two pages, Plan and Applications. An article, or General, opens in Plan in the place of the names, while the rest of the plan is dimmed (`besidePage` in `web/scene.js`). The names and the article are equally wide, so that nothing moves when one is opened: keep it so. On a phone an article opens in a window instead (`paperPage` in `web/paper.js`). Applications and documents open in a window everywhere. Plan and the page that is shared are drawn on the same surface by `web/plan.js`. Everything that is **Active** under Applications (`going` in `web/app.js`) is in Plan by itself, in one place: on the row of its article, or under Other applications. Nothing active may be missing from Plan unless the person has hidden it. Do not make them pick it a second time. Do not add pages or concepts that the person has not asked for.
- Four text sizes, set at the top of `web/style.css`: details, text, headings and the name of a window. Small text and dense rows, so that the whole plan can be seen at 100 percent zoom. What is seldom needed shows when a row is pointed at.
- `web/welcome.js` is the empty plan. It uses the same fields as the rest of the app. `web/example.js` is a made-up plan that lives in the window only and never reaches the server. When something new can be seen in Plan, let the example show it.
- `web/news.js` tells what was saved from the command line since the person last looked.
- What the LLM wants to change is kept in the record as `proposed: {field: {value, why}}` until the person answers. `web/news.js` draws it, and `store.py` drops a proposal when the field says the same.
- A task with `after` waits for an application, an article or a task. `sleeping` in `web/app.js` decides, and nothing is saved when it wakes.
- `web/scene.js` draws the landscape over the plan and the band of days under it, which stays in sight when the page is scrolled. What is decided on stands there on thin stalks by itself. Everything else, such as a task, only when the person has put it there, and what has been taken away stays away (`signs` in the record, `onHill` in the code). Every day is for itself, so the mark that is taken hold of decides if it is the deadline, the answer or the thing itself. It is dragged up from the timeline and out of the landscape in `web/lift.js`, and the same choice is in the window of an application and among the details of a task. Each name lies on a pale leaf (`blade`), cut after the text once it is drawn. They are ordered so that as few stalks as possible pass behind them. Paraplui is an overview and not a calendar: do not make it demand that tasks are done on their day.
- `plant` in `web/scene.js` draws how far an article has come: a seed, a sprout, a bud and a flower. What the person has written about it is not under the name, but in the article and when the plant is pointed at. The arrow beside it unfolds the row for a quick look, with every task on a line of its own, and the name opens the whole article.
- What is pointed at is lit wherever it stands in Plan. Everything that shows a record there carries its key in `data-of`, or `data-order` for a task.
- `scale` in `web/plan.js` gives the next six weeks more room for every day than the months after them. The shared page has every day alike.
- `web/game.js` is a small game in the landscape, where the umbrella is ridden over hills. The figure holds an umbrella whose pole is the line of today. A click on it draws the line up into the pole (`drawUpLine` in `web/scene.js`) and begins the ride, and afterwards the line runs down again. Friends are picked up along the way, and stand on the hill to the left of today afterwards. They are not saved anywhere, so whoever starts the app anew begins with one figure. It is drawn on a canvas that is put back after every render, stands still until it is pointed at, knows nothing of the plan, and can be hidden in the settings.
- `web/hook.js` lets the figure reach for a task that is done with the handle of the umbrella and fling it off the timeline. The task is saved and the plan drawn anew before it begins, so it is only a picture laid over the page. It is left out when the task is not in sight, when less motion is asked for and when the umbrella ride is hidden.
- `web/calendar.js` decides which dates go to Calendar, and `mac/Calendar.m` writes them, to a calendar of its own and never to another. Nothing is read back.
- What is removed or chosen can always be undone.
- Write every text as `tr('Text in English')`, with `{0}` for values and `count(n,'{0} task','{0} tasks')` for numbers, and add it to every file in `web/languages/`. Errors from the server are `Problem("Text {0}", value)` and are translated in the same files. Never save a translated word in the plan: save a code.

## The code

- Python 3.9 and plain JavaScript, with no packages and no build step.
- The interface and the command line share the validation in `organizer/store.py`. No SQL elsewhere.
- The server listens to 127.0.0.1 only. Keep the checks of host, origin and header. Open only documents that are in the plan, and never with shell commands built from text.
- Shared pages are made in `web/share.js` and saved as files by `organizer/share.py`. Nothing is sent or published. Tasks, notes, co-authors and applications that are only being considered are in them only when the person has ticked that under Share. They never contain proposed changes, notes on tasks, documents, rejections or hidden applications. A file is not encrypted. It lies in `my-plan/shared/`, and must work alone and without scripts.

## Tests

```sh
python3 -m unittest discover -s tests
node tests/order.js
node tests/views.js
node tests/languages.js
```
