# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Rules

Topic rules live in `.claude/rules/`. Files with `paths` frontmatter load only when working on matching files.

| File             | Applies to               | Topic                                    |
| ---------------- | ------------------------ | ---------------------------------------- |
| `code-format.md` | always                   | Prettier rules (`.prettierrc.json`)      |
| `frontend.md`    | `apps/web/**/*.{ts,tsx}` | MUI imports, custom icons, global state  |
| `validation.md`  | always                   | Zod conventions, frontend/backend schema |

## General

This repository still could get changes maintain by human developer, so please ensure adopt the coding quality. Best practise includes readability, maintainability, reusability. If there is changes could involve with these part, please flag up between changes and let us review together.
