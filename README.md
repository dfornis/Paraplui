<p align="center">
  <img src="docs/icon.png" width="112" alt="">
</p>

<h1 align="center">Paraplui</h1>

<p align="center">
  A planner for PhD students and postdocs.<br>
  Articles, tasks, conferences and grants on one timeline.
</p>

<p align="center">
  <a href="https://github.com/dfornis/Paraplui/releases/latest/download/Paraplui-mac-arm64.zip"><b>Download for Mac</b></a> · <a href="https://github.com/dfornis/Paraplui/releases/latest/download/Paraplui-windows.zip">Windows (beta)</a>
</p>

<p align="center">
  <img src="docs/plan.png" width="840" alt="The timeline in Paraplui, with articles, tasks, deadlines and conferences">
</p>

## Features

- One timeline for articles, tasks, deadlines, conferences, summer schools and grants
- Conference and grant search with Claude Code, Codex or Antigravity
- A page for each article, with tasks, notes, co-authors, journals and documents
- A read-only version to send to your supervisor
- Deadlines in Apple Calendar (optional)
- No account. Your plan is stored on your computer.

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

The app is not signed, so you get a warning the first time. On a Mac, go to System Settings → Privacy & Security and click **Open Anyway**. On Windows, click **More info** and then **Run anyway**.

To update, download the new version and move the folder `my-plan` to it. Your plan is saved there.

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
