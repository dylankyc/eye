#!/usr/bin/env python3
"""Open Eye with fictional coding sessions in an isolated temporary workspace."""

import argparse
from datetime import datetime, timedelta, timezone
import json
from pathlib import Path
import shutil
import subprocess
from tempfile import TemporaryDirectory


def write_session(root, project, session_id, started, turns):
    cwd = f"/demo/{project}"
    folder = root / "projects" / f"-demo-{project}"
    folder.mkdir(parents=True, exist_ok=True)
    records = []

    def record(kind, content, **message_fields):
        index = len(records)
        timestamp = started + timedelta(seconds=index * 2)
        records.append({
            "type": kind,
            "uuid": f"{session_id}-{index}",
            "parentUuid": records[-1]["uuid"] if records else None,
            "isSidechain": False,
            "timestamp": timestamp.isoformat().replace("+00:00", "Z"),
            "cwd": cwd,
            "sessionId": session_id,
            "gitBranch": "main",
            "message": {"role": kind, "content": content, **message_fields},
        })

    def assistant(content, stop_reason):
        record(
            "assistant",
            content,
            id=f"msg-{session_id}-{len(records)}",
            model="claude-sonnet-4-5",
            stop_reason=stop_reason,
            usage={
                "input_tokens": 740 + 117 * len(records),
                "output_tokens": 64 + 9 * len(records),
                "cache_read_input_tokens": 1_820,
            },
        )

    for prompt, tools, reply in turns:
        record("user", prompt)
        for name, inputs, output in tools:
            tool_id = f"tool-{session_id}-{len(records)}"
            assistant([{"type": "tool_use", "id": tool_id, "name": name, "input": inputs}], "tool_use")
            record("user", [{"type": "tool_result", "tool_use_id": tool_id, "content": output}])
        assistant([{"type": "text", "text": reply}], "end_turn")

    with (folder / f"{session_id}.jsonl").open("w", encoding="utf-8") as output:
        for entry in records:
            output.write(json.dumps(entry) + "\n")


def seed(root):
    now = datetime.now(timezone.utc).replace(microsecond=0)
    write_session(root, "moonlight-studio", "moonlight-bookings", now - timedelta(minutes=12), [
        (
            "Prevent double bookings in the studio calendar",
            [
                ("Read", {"file_path": "src/bookings.ts"},
                 "export function overlaps(a, b) {\n  return a.start <= b.end && b.start <= a.end;\n}"),
                ("Edit", {"file_path": "src/bookings.ts",
                          "old_string": "a.start <= b.end && b.start <= a.end",
                          "new_string": "a.start < b.end && b.start < a.end"},
                 "Updated the overlap check in src/bookings.ts."),
                ("Bash", {"command": "npm test -- bookings", "description": "Run the booking tests"},
                 "PASS bookings.test.ts\n  ✓ rejects overlapping reservations\n  ✓ allows back-to-back sessions\n\n2 tests passed"),
            ],
            "The calendar now rejects overlapping bookings and allows back-to-back sessions. The two booking tests pass.",
        ),
        (
            "Check what happens when a reservation is rescheduled",
            [
                ("Read", {"file_path": "src/reschedule.ts"},
                 "return findConflicts(nextSlot, { exclude: booking.id });"),
                ("Bash", {"command": "npm test -- reschedule", "description": "Run rescheduling tests"},
                 "PASS reschedule.test.ts\n3 tests passed"),
            ],
            "Rescheduling checks the new slot against other reservations and excludes the reservation being moved.",
        ),
    ])
    write_session(root, "moonlight-studio", "moonlight-reminders", now - timedelta(hours=2), [
        ("Review the appointment reminder copy",
         [("Read", {"file_path": "templates/reminder.txt"}, "Your studio session starts tomorrow.")],
         "The reminder now includes the studio name, arrival time, and a link to reschedule."),
    ])
    write_session(root, "field-notes", "field-notes-offline", now - timedelta(hours=5), [
        ("Make field notes available offline",
         [("Read", {"file_path": "src/notes.ts"}, "export const listNotes = () => fetch('/notes');")],
         "The notes list restores the last successful sync while offline."),
    ])
    write_session(root, "paper-trail", "paper-trail-export", now - timedelta(days=1), [
        ("Add a CSV export for monthly expenses",
         [("Bash", {"command": "npm test -- export", "description": "Run the export tests"}, "4 tests passed")],
         "Expense exports include the date, category, amount, and currency."),
    ])


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--eye", default="eye", help="Path to the Eye executable")
    parser.add_argument("--port", type=int, default=0, help="Choose a specific port (default: automatic)")
    parser.add_argument("--no-open", action="store_true")
    args = parser.parse_args()
    executable = shutil.which(args.eye)
    if executable is None:
        parser.error("Install Eye first or specify its executable with --eye.")

    with TemporaryDirectory(prefix="eye-demo-") as directory:
        root = Path(directory)
        claude = root / "claude"
        seed(claude)
        command = [
            str(Path(executable).resolve()), "serve", "--port", str(args.port), "--claude-home", str(claude),
            "--data-dir", str(root / "annotations"),
        ]
        for source in ("codex", "pi", "opencode", "antigravity", "antigravity-app", "antigravity-ide"):
            command.extend([f"--{source}-home", str(root / source)])
        if args.no_open:
            command.append("--no-open")
        with subprocess.Popen(command, cwd=root) as eye:
            try:
                return eye.wait()
            except KeyboardInterrupt:
                if eye.poll() is None:
                    eye.terminate()
                eye.wait()
                return 0


if __name__ == "__main__":
    raise SystemExit(main())
