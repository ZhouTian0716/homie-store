# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Rules

Topic rules live in `.claude/rules/`. Files with `paths` frontmatter load only when working on matching files.

| File                | Applies to                                  | Topic                                             |
| ------------------- | ------------------------------------------- | ------------------------------------------------- |
| `formatting.md`     | always                                      | Prettier rules (`.prettierrc.json`)               |
| `validations.md`    | `/`                                         | Zod conventions, frontend/backend schema          |
