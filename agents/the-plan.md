# Read and change the plan

The command `./plan` is in the folder of the app and works from any folder. All answers are JSON.

```sh
./plan where                    # where the plan is, and how much it holds
./plan list --kind article      # also conference, school, grant, task and resource
./plan list --search WORD
./plan show ID
./plan documents ID             # the whole paths to the manuscript and documents of an article
./plan history ID
./plan changes --since YYYY-MM-DD   # what the person and you have added and changed
./plan preview 'JSON'           # tries a change without saving
./plan propose 'JSON'           # suggests another value for what is there, for the person to approve
./plan save 'JSON'
./plan save @FILE               # the same from a file, which is easiest on Windows
./plan backup
```

To restore a backup, run `./plan adopt PATH`. It fills an empty plan from a backup or from the folder of another plan, and never overwrites anything. If the plan is not empty, quit the app and move `my-plan` aside first. Ask the person before you do, and never delete it.

On Windows, write `.\plan` in PowerShell and `plan` in the command prompt, and give the JSON in a file.

## Save

- A new record has `kind` and `title`, and no ID or version. A change has the `id`, the current `version` and only the fields that change.
- Try it with `preview` before `save`. If the version is out of date, read the record again and compare. Run `backup` once before several changes.
- **Propose what replaces something.** `save` is for new records, empty fields and exactly what the person has asked for. Everything else that is there already, dates and your own texts too, is changed with `propose`: the `id`, the `version`, the fields with their new values, and `why` in one sentence, such as where you saw it. The app shows it before and after, and the person approves or says no to each. Nothing changes before that.
- Give the whole new text of a field, with everything in it that should stay. Make one proposal for each reason, since `why` is shown with every field in it. A new proposal for a field replaces the last one.
- If the command answers that the person has said no already, leave it. Use `--force` only when something new speaks for it.
- Dates are written YYYY-MM-DD. Leave unknown dates empty.
- What is chosen from a list is saved as the codes below, whatever language the app is shown in. Texts are written in the language of the person.

## Fields

| Kind | Fields |
| --- | --- |
| `article` | `title`, `stage` (`idea`, `in-progress`, `with-journal`, `accepted`, `published`), `status` (where it stands, in the person's own words), `description`, `notes`, `coauthors` (names, as text), `manuscript` (ID of a document), `journals` (a list with `name`, `status` as `considered`, `submitted`, `revision`, `accepted`, `published` or `rejected`, and if known `url` and `date`) |
| `conference`, `school`, `grant` | `title`, `status`, `description` (what it is, in one or two sentences), `url`, `opens` (when applications open), `due` (the deadline), `decision` (when the answer comes), `start`, `end`, `country`, `certainty`, `notes`, `related`, `series`, `paper` (the article they apply with, chosen by the person: do not fill it in unless they ask you to) |
| `task` | `title`, `status` (`todo`, `half-done`, `done`), `due`, `month` (true when only the month is known: `due` then becomes the last day of it), `waiting` (true when it lies with someone else, such as comments from a co-author. The app keeps the day it began in `since`), `deadline` (true for a date that someone else has set or that cannot be moved, drawn like the deadline of an application), `notes`, `articles`, `after` and `outcome` (a task for later, see below) |
| `resource` | `title`, `url`, or `root` and `path`, and `articles`. `root` is `home` (the home folder), `icloud` (iCloud Drive) or `general` (`my-plan/documents`). `path` is relative to it |

`articles` is a list of IDs of articles, and `related` of other records. The `status` of an application is `undecided`, `interested`, `to-apply`, `to-attend`, `applied`, `accepted`, `granted`, `rejected` or `declined`. `removed` is true for what has been removed. Nothing is ever deleted.

## Tasks for later

A task that only makes sense if something else happens has `after`: the ID of an application, an article or another task. It is kept out of Plan until then, and turns up by itself.

- For an application, `outcome` is `yes` (accepted, granted or will attend) or `no` (rejected). "Book the train if I get in" has `yes`, and "send it to the next conference if I do not" has `no`. Put the application in `related` too, so that the task is shown with it.
- For an article it waits until the article is accepted, and for a task until it is done. Leave `outcome` out.
- Add one only when the person asks for it. A date is given only if it is known. If a call says what follows, such as a full paper after an accepted abstract, write it in the `notes` of the call.

## Leave to the person

- New applications from you are `undecided`. Never choose for the person.
- Come up with no tasks on your own, and do not fill in steps that seem likely. A task that the person has told you about or asked for word for word is `todo`. If they ask you to find what is left to do, tell them what you find, and save only what they choose. Look first if there is a task that says nearly the same, and then add none.
- Steps on the way for an article, such as a complete draft or sending it to a journal, are tasks with a month. Add them when the person has told you their timetable, and never make one up.
- Do not change `shared`, `onpage`, `discuss`, `hidden`, `pinned`, `signs`, `paper` or `position` unless they ask. `signs` tells which days stand in the landscape over the plan, such as `{"decision": true, "due": false}`. The days are `due`, `decision` and `start`. Without it the deadline and the days of what they have decided to apply for are there.
- A search result, a file name or a deadline does not prove that the person has applied, been accepted or taken part.
