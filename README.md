# Paraplui

A planner for PhD students and postdocs.

![The plan: articles on the left, and their tasks, deadlines and conferences on a timeline](docs/plan.png)

- See your articles, tasks, conferences, summer schools and grants on one timeline.
- Let Claude Code, Codex or Antigravity search for conferences and grants in your field, with dates and deadlines.
- Mark the ones you want to apply for, and their deadlines show up on the timeline.
- Create a page about your articles to send to your supervisor.
- On a Mac, show your deadlines in Calendar.

Conferences, summer schools and grants are in one list, with the ones you have chosen at the top:

![The list of applications, with deadlines and dates](docs/applications.png)

Click on an article to see its tasks, notes, journals and documents:

![An article with its tasks, co-authors and journals](docs/article.png)

The plan in the pictures is made up.

## What you need

- A Mac or a Windows computer. The Windows version is untested.
- Claude Code, Codex or Antigravity for the searches. Without one of them, you add everything yourself.

Paraplui has no account or login. It is in English and Swedish.

## Install

1. Download the zip file for Mac or Windows from [Releases](https://github.com/dfornis/Paraplui/releases).
2. Unpack it.
3. Open `Paraplui.app` on a Mac or `Paraplui.cmd` on Windows. Do not move it out of the folder.

The first time, you get a warning that the developer is unknown.

- **Mac:** open System Settings, go to Privacy & Security and click Open Anyway.
- **Windows:** click More info and then Run anyway.

## Get started

To see an example first, click "Open the example plan" in the app.

To make your own plan:

1. Open the Paraplui folder in Claude Code, Codex or Antigravity.
2. Write "Help me get started with the plan".
3. Answer the questions about your research and your articles. A few lines about each article are enough.

It adds your articles and searches for conferences and grants. The search can take a while.

## Is my research private?

Your plan is stored on your computer, in the folder `my-plan`. What you write to Claude Code, Codex or Antigravity, and the files they read, are sent to Anthropic, OpenAI or Google.

## Update

Download the new version and move the folder `my-plan` from the old version to the new one.

## Install with Git on a Mac

If you use Git, you can install from the terminal instead. You avoid the warning, and you can update without downloading a new zip file.

```sh
git clone https://github.com/dfornis/Paraplui.git
cd Paraplui
mac/build.sh
open Paraplui.app
```

To update, quit the app and run `git pull && mac/build.sh` in the same folder.

## Change the app

Open the folder in Claude Code, Codex or Antigravity and describe what you want to change.
