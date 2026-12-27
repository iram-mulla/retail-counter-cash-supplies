# Phase 8N Initial Git State and Count Reconciliation

Date: 2026-12-25
Snapshot (before any Phase 8N edit): `C:\Users\IRAM\AppData\Local\Temp\opencode\phase8n-initial-status.txt` (`git status --porcelain=v1`)
Branch: `continue/mobile-phases-2-7`; HEAD `a9758b1`; upstream `origin/continue/mobile-phases-2-7` (`+0 -0`)

## Exact counts at Phase 8N start
| Metric | Count | Command / definition |
|---|---:|---|
| Staged modified files | 0 | `git status --porcelain=v1` XY first char `M` |
| Staged new files | 0 | XY first char `A` |
| Staged deleted files | 0 | XY first char `D` |
| Unstaged modified tracked files | 74 | XY ` M` |
| Unstaged deleted tracked files | 0 | XY ` D` |
| Untracked non-ignored path entries | 73 | XY `??` (git status collapses untracked directories) |
| Untracked non-ignored individual files | 123 | `git ls-files --others --exclude-standard` (after Phase 8M added 4 reports) |
| Total unique non-ignored changed paths (status entries) | 147 | 74 + 73; `git status --porcelain=v1` line count |
| Tracked repository files | 177 | `git ls-files` |
| Ignored local status entries (porcelain) | 15 | `git status --porcelain=v1 --ignored` `!!` entries |
| Ignored non-node_modules status entries | 11 | filtered from above (env/build/release/data dirs) |

## Explanation of Phase 8M discrepancy
Phase 8M reported 74 tracked modified, 119 untracked, and 143 total (74 + 119 = 193, inconsistent).
- `C:\Users\IRAM\AppData\Local\Temp\opencode\phase8m-initial-status.txt` contains **143** lines: 74 ` M` + **69** `??` path entries.
- **119** was the `git ls-files --others --exclude-standard` individual *file* count at that time, not `git status` path entries. Git status collapses untracked directories (e.g. `frontend/app/api/`, `mobile/.expo-export-check/`) into one `??` path each; Phase 8M mixed that file count with the status-entry total.
- Phase 8M created 4 new report files (`PHASE_8M_*.md`), increasing untracked path entries from 69 -> 73 and total status entries from 143 -> 147 (and individual untracked files from 119 -> 123). Phase 8N created 7 new report files (the 6 deliverables plus this reconciliation), leaving 80 untracked path entries, 154 total status entries, and 130 individual untracked files; tracked files remain 177 and staged entries remain 0.
- No files were staged, committed, deleted, or modified to make counts match.

## Safety statement
All Phase 1–8M work preserved. No branch switch, staging, commit, push, destructive Git, deployment, or production change occurred.
