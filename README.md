# Paraplui

A planner for PhD students that runs on your own computer: articles, tasks, conferences, summer schools and funding on one timeline. You tell an LLM in Codex, Claude Code or Antigravity what you are working on, and it looks for conferences and grants and fills in the plan. You decide what stays.

The interface is in English and Swedish. There is nothing to sign up for.

## Install

Download the file for your computer, unpack it and put the folder where it is going to stay. Everything the app needs is in it.

- **Mac:** open **Paraplui.app** in the folder. You can drag it to the Dock, but leave it in the folder, since it starts from there. The first time, macOS says that it cannot check who made the app. Open System Settings, Privacy & Security, scroll down and choose **Open Anyway**.
- **Windows:** open **Paraplui.cmd** in the folder. The first time, Windows may say that it protected your computer. Choose **More info** and **Run anyway**. The app opens in a window of Edge or Chrome without an address field. This version is new and has been tried less than the one for Mac.

The warnings come because the app is not signed with a paid developer account.

### From the code

It uses Python 3.9 or later, SQLite and plain HTML, CSS and JavaScript, and no other packages. On a Mac you need Apple's command line tools: `xcode-select --install`. Run `mac/build.sh` in the folder to make **Paraplui.app**. To run it in a browser instead: `python3 -m organizer.server --open`. Stop it with Ctrl+C.

`release/build.sh` makes the files to download, in `dist/`. It fetches Python from [python-build-standalone](https://github.com/astral-sh/python-build-standalone) and checks it before use.

## Suggested setup with an LLM

Do this in Codex, Claude Code, Antigravity or a similar program that reads `AGENTS.md`. Take one step at a time, or write steps 2 to 4 in the same message.

1. **Open the folder.** Open this folder as a project in Codex, Claude Code or Antigravity. It already has instructions for the plan. Choose a strong model with a high reasoning level.
2. **Describe your research.** Tell it your field, topics and methods, your university and country, when you expect to finish and what your funding covers. The more you tell it, the better the first search can match your interests with actual grants and conferences. It saves what you say, and you can add more later.
3. **Add abstracts or parts of manuscripts.** The point is to show the LLM what you are working on. Share only as much as you are comfortable with, but enough for it to understand the direction of your research. A few lines about each article will often do. Paste the text or put files in the folder my-plan/documents, say how far you have come, and ask it to add the articles.
4. **Search for conferences and grants.** Ask it to search for conferences, summer schools and grants that suit you and your research. It also looks up when applications open, close and are answered. This can take a while.
5. **Look through the plan.** See if the articles, tasks, conferences and grants look right. Change things yourself in the app, or tell the LLM what is wrong or missing.
6. **Make the app your own.** You can change Paraplui however you like. Ask the LLM to add, change or remove features to suit the way you work. Your own content is kept apart from the code and is not affected.

It asks about what is missing, and remembers what you tell it about yourself. Tasks from it are marked as suggestions until you keep them.

To see where this leads, choose **Open the example plan** on the start page. Everything in it is made up, and nothing you do there is saved.

**Later on**, ask it for a regular round, such as once a month. Under the cog, **Open in Claude** and **Open in Codex** start one in the right folder: you only have to press Enter. It checks if dates have moved, looks for new calls, asks how your applications went and, if you share a new draft, compares it with what was left to do. If the program can schedule tasks, you can ask it to do the round by itself every month. The program then has to be open and the computer awake. Plan then shows **New from the LLM**, with what was added and what a date was before, and you can answer **Will apply**, **Interested** or **No** right there. It can also sum up the year for your study plan or CV. **What the LLM has done** under the cog shows the last 30 days.

What it reads is sent to the company behind the program: OpenAI for Codex, Anthropic for Claude Code and Google for Antigravity. In the settings you can choose if they may use it to improve their models.

## Your plan stays yours

Everything personal is in the folder `my-plan`, which is made at the first start. Git ignores it, so it is neither uploaded nor touched when you update the app.

| In `my-plan` | |
| --- | --- |
| `plan.sqlite3` | The plan, with every earlier version of your texts |
| `about-me.md` | What you have told the LLM about yourself |
| `documents/` | A place for files, if you want them with the plan. Other files are linked where they are |
| `backups/`, `shared/` | Backups, and the files you have made to share |

**Do not send anyone a zip of the whole folder**, since your plan would come along. Send the link to the repository instead.

**Update:** quit the app, run `git pull` and open it again. Run `mac/build.sh` too if anything in `mac/` changed. If you have changed the app yourself, ask the LLM to do the update, so that your changes are kept. If you downloaded the app without Git, get the new version and move `my-plan` into its folder before you remove the old one. If a new version needs the plan in another form, it is converted at the next start, after a backup.

**Move or restore:** `./plan adopt PATH` fills an empty plan from a backup or from the folder of another plan. It never overwrites anything. Set `PHD_PLAN` to keep the plan in another folder.

**Back up:** the symbol at the top right makes a copy in `backups/` and checks that it can be read. Keep one on another disk as well. Your documents are not included.

## Use

- **Plan** is a timeline that you scroll sideways. The articles you have pinned to the top come first. The others lie under **More articles**. A conference, summer school or grant shows as soon as you choose **Will apply** or **Interested**: under **Other applications**, or on the row of an article once you have chosen one under **Applying with**. A press on **Other applications** folds them away. Tasks that belong to no article are under **General tasks**. What the symbols mean shows when you point at the plan. The cog in the menu decides what is visible, and the language.
- **An article** opens in a window over the plan, with its description, tasks, notes, co-authors, journals, manuscript and documents. Texts are saved as you write.
- **Tasks** can end with a date: "read the draft 28 Jan", "on Friday", "next week", "in two weeks", "tomorrow at 10", or only a month: "send to a journal in April". A month is drawn as a band, which suits the steps of an article. A task that begins with "Waiting for", or is marked so under its details, shows under the title of the article in Plan, after a week with the day it began. So does a journal that has the article. Enter, the tick or a click somewhere else saves it. Click the circle once when a task is half done and again when it is done, and right-click to untick it. Drag to change the order.
- **Applications** has a row for every conference, summer school and grant. Point at a row and choose **Will apply**, **Interested** or **No**. The first two move the row up to **Active**. The light band is the time when the application is open. "c." before a date means that this year's call has not been checked. Link a grant to the conference it can pay for, in the window of either, and their dates are shown together.
- **Calendar:** in the app for Mac you can tick under the cog what to show in Calendar: deadlines and answers, conferences you are going to, and what you have to do. A task is shown there when it has a day, such as 15 January, and not only a month. They go to a calendar of their own named Paraplui, which is updated while the app is open. Change things in Paraplui and not there. If you use iCloud, they reach your phone too. Untick everything and the calendar is removed.
- **Documents** can be anywhere in your home folder or in iCloud Drive. Nothing is moved or uploaded.
- Search everything with ⌘K. What you tick off, choose or remove can be undone for a few seconds, and earlier versions of a text can be brought back.

### Share with a supervisor

**Share** in the menu makes a page to read, of several articles or of one. The articles at the top of Plan are included until you choose others, and you can write what you want to discuss about each. You tick what to include: the description, journals, applications, co-authors, tasks and notes. Co-authors, tasks and notes are left out until you tick them. Suggestions, documents and rejections are never included. **Preview** shows it on your computer. **Create an HTML file** saves it as one file and shows it in its folder. It opens in any browser, so send it by email or put it in a shared folder. It is not encrypted: anyone who has the file can read it, and it does not change when the plan does.

## Change the app

Open the folder as a project in Codex, Claude Code or Antigravity and describe what you want to change. The rules are in `agents/changing-the-app.md`.

**Add a language:** copy `web/languages/sv.js`, translate the right-hand side, and add the file to `web/index.html`. `node tests/languages.js` tells what is missing.
