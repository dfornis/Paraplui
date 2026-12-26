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
./plan save 'JSON'
./plan save @FILE               # the same from a file, which is easiest on Windows
./plan backup
```

To restore a backup, run `./plan adopt PATH`. It fills an empty plan from a backup or from the folder of another plan, and never overwrites anything. If the plan is not empty, quit the app and move `my-plan` aside first. Ask the person before you do, and never delete it.

On Windows, write `.\plan` in PowerShell and `plan` in the command prompt, and give the JSON in a file.

## Save

- A new record has `kind` and `title`, and no ID or version. A change has the `id`, the current `version` and only the fields that change.
- Try it with `preview` before `save`. If the version is out of date, read the record again and compare. Run `backup` once before several changes.
- Dates are written YYYY-MM-DD. Leave unknown dates empty.
- What is chosen from a list is saved as the codes below, whatever language the app is shown in. Texts are written in the language of the person.

## Fields

| Kind | Fields |
| --- | --- |
| `article` | `title`, `stage` (`idea`, `in-progress`, `with-journal`, `accepted`, `published`), `status` (where it stands, in the person's own words), `description`, `notes`, `coauthors` (names, as text), `manuscript` (ID of a document), `journals` (a list with `name`, `status` as `considered`, `submitted`, `revision`, `accepted`, `published` or `rejected`, and if known `url` and `date`) |
| `conference`, `school`, `grant` | `title`, `status`, `description` (what it is, in one or two sentences), `url`, `opens` (when applications open), `due` (the deadline), `decision` (when the answer comes), `start`, `end`, `country`, `certainty`, `notes`, `related`, `series`, `paper` (the article they apply with, chosen by the person: do not fill it in unless they ask you to) |
| `task` | `title`, `status` (`suggested`, `todo`, `half-done`, `done`), `due`, `month` (true when only the month is known: `due` then becomes the last day of it), `waiting` (true when it lies with someone else, such as comments from a co-author. The app keeps the day it began in `since`), `notes`, `articles` |
| `resource` | `title`, `url`, or `root` and `path`, and `articles`. `root` is `home` (the home folder), `icloud` (iCloud Drive) or `general` (`my-plan/documents`). `path` is relative to it |

`articles` is a list of IDs of articles, and `related` of other records. The `status` of an application is `undecided`, `interested`, `to-apply`, `to-attend`, `applied`, `accepted`, `granted`, `rejected` or `declined`. `removed` is true for what has been removed. Nothing is ever deleted.

## Leave to the person

- New tasks from you are `suggested`, and new applications `undecided`. Never choose for the person.
- Steps on the way for an article, such as a complete draft or sending it to a journal, are tasks with a month. Add them when the person has told you their timetable, and never make one up.
- Do not change `shared`, `onpage`, `discuss`, `hidden`, `pinned`, `paper` or `position` unless they ask.
- A search result, a file name or a deadline does not prove that the person has applied, been accepted or taken part.
