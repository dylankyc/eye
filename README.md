# eye

**Browse and search your coding sessions.** Eye supports Claude Code, Codex, Pi,
OpenCode, and Google Antigravity. Open the terminal viewer for your current
project or use the browser to browse sessions across projects.

- Read transcripts with prompts, replies, tool calls, and file edits.
- Follow active sessions and inspect subagents and background tasks.
- Search past conversations and organize sessions with stars, tags, and notes.
- Review context usage, token counts, and estimated costs.

![Eye product tour showing recent sessions, a transcript, the trace timeline, and session metrics](demo/product-tour.gif)

## Install

**macOS (Apple Silicon) and Linux (x86-64 and ARM64)**

```sh
curl -fsSL https://raw.githubusercontent.com/dylankyc/eye/main/install.sh | sh
```

**Windows (x86-64)**

Run in PowerShell.

```powershell
irm https://raw.githubusercontent.com/dylankyc/eye/main/install.ps1 | iex
```

You can also download the archive for your platform from
[GitHub Releases](https://github.com/dylankyc/eye/releases/latest). Extract it and
put `eye` (or `eye.exe` on Windows) on your PATH.

## Open your sessions

Open Eye in your browser.

```console
$ eye serve
```

Run `eye` from a project folder to open the terminal viewer.

![Quick start showing how to run eye serve, open a session, and search for a turn](demo/quick-start.gif)

## License

Free to download and use, in binary form. All rights reserved. See [LICENSE](LICENSE).
