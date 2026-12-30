<p align="center">
  <img src="docs/icon.png" width="112" alt="">
</p>

<h1 align="center">Paraplui</h1>

<p align="center">
  A planner for PhD students and postdocs.<br>
  Articles, tasks, conferences and grants on one timeline. <br>
  Live demo <a href="https://dfornis.github.io/Paraplui/"><b>here.</b></a>
</p>

<p align="center">
  <a href="https://github.com/dfornis/Paraplui/releases/latest/download/Paraplui-mac-arm64.zip"><b>Download for Mac</b></a> · <a href="https://github.com/dfornis/Paraplui/releases/latest/download/Paraplui-windows.zip">Windows (beta)</a>
</p>

<p align="center">
  <img src="docs/plan.png" width="840" alt="The timeline in Paraplui, with articles, tasks, deadlines and conferences">
</p>

## Why I made it
I developed Paraplui to help  keep track of the conferences and grants that are relevant to my articles and research. Instead of keeping grants in my long term-memory, i.e., browser tabs and disparate calendar events, Paraplui collects all of them in one place, with dates for deadlines, responses and attendance.

It also helps with finding conferences, summer schools and grants relevant to your research, with custom agent instructions. You provide as much information as you are comfortable with and an LLM agent of your choice finds events and updates Paraplui directly. 

## How it works

Everything is organized around your articles. Each article has a row on the timeline with its tasks, deadlines and journals. When you decide to apply for a conference or a grant, you choose which article you are applying with, and the dates are added to that row.

Tasks that are not  related to an article, such as teaching or a mid-term review, can be listed below the articles.

## Features

- One timeline for articles, tasks, deadlines, conferences, summer schools and grants
- Conference and grant search with Claude Code, Codex or Antigravity
- Conditional tasks that can wait until an application is accepted, such as booking a trip
- A page for each article, with tasks, notes, co-authors, journals and documents
- A read-only exported version of all your plans or individual articles to send to your supervisor or collaborators
- Sync with Apple Calendar (optional)
- No account. Your plan is stored offline on your computer.

<table>
  <tr>
    <td width="50%"><img src="docs/applications.png" alt="The list of conferences, summer schools and grants"></td>
    <td width="50%"><img src="docs/article.png" alt="An article with its tasks, co-authors and journals"></td>
  </tr>
  <tr>
    <td align="center">Conferences and grants</td>
    <td align="center">An article</td>
  </tr>
</table>

## Installation

1. Download Paraplui for [Mac](https://github.com/dfornis/Paraplui/releases/latest/download/Paraplui-mac-arm64.zip) (macOS 12 or later) or [Windows](https://github.com/dfornis/Paraplui/releases/latest/download/Paraplui-windows.zip) and unpack it.
2. Open `Paraplui.app` (Mac) or `Paraplui.cmd` (Windows). Leave it in the folder, since it needs the other files.

### The first time you open it

The app is not signed with a paid developer account, so the computer blocks it until you allow it. You only do this once for each version you download.

**Mac**

1. Open `Paraplui.app`. A warning says that it was not opened. Click **Done**, not **Move to Trash**.
2. Open **System Settings** and click **Privacy & Security** in the sidebar.
3. Scroll down to **Security**. Next to the message about Paraplui, click **Open Anyway**.
4. Confirm with **Open Anyway** and your password or Touch ID.

The button is there for about an hour after you tried to open the app. If it is missing, open the app again.

**Windows**

1. Open `Paraplui.cmd`. If a blue warning appears, click **More info**.
2. Click **Run anyway**.

### Without the warning on a Mac

An app that is built on your own Mac is not blocked. Ask Claude Code or Codex to install Paraplui from this page, or run this in the terminal:

```sh
git clone https://github.com/dfornis/Paraplui.git
cd Paraplui
mac/build.sh
open Paraplui.app
```

### Update

If you use the zip file, download the new version and move the folder `my-plan` to it. Your plan is saved there.

If you built the app yourself, quit it and run `git pull && mac/build.sh` in its folder.

## Usage

Click **Open the example plan** in the app to look around.

To set up your own plan, open the Paraplui folder in Claude Code, Codex or Antigravity and write:

```
Help me get started with the plan
```

It asks about your research, adds your articles and searches for conferences and grants. You can also add everything yourself in the app.

## Privacy

Paraplui does not send your plan anywhere. If you use Claude Code, Codex or Antigravity, what you write and the files it reads are sent to Anthropic, OpenAI or Google.

## Development

Python 3.9 or later and plain JavaScript, with no dependencies.

```sh
git clone https://github.com/dfornis/Paraplui.git
cd Paraplui
python3 -m organizer.server --open   # run in the browser
mac/build.sh                         # build Paraplui.app
python3 -m unittest discover -s tests
```

More in [agents/changing-the-app.md](agents/changing-the-app.md).

## License

[MIT](LICENSE)
