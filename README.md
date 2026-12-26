# ScholarFlow

<p align="center">
  <img src="build/icon.png" width="96" alt="ScholarFlow Icon" />
</p>

**ScholarFlow** is a cross-platform desktop companion (macOS & Windows) for context-aware academic lecture transcription, real-time multilingual translation, and post-class review.

## Features

- **Isolated Multi-Course Workspaces**: Manage separate course projects (e.g., Calculus, Physics, Environmental Economics), each with its own language pair, interdisciplinary terminology tags, accumulated glossary, and multi-lecture sessions.
- **Bidirectional Language Switching**: Instant any-to-any source/target language switching with one-click swap (FR, EN, ZH, DE, JA, ES, KO, and auto-detect).
- **Interdisciplinary Terminology Taxonomy**: 6 faculties × 34 university discipline packs with custom discipline tags and AI-assisted interdisciplinary term expansion.
- **Post-Class Slide Reconciliation**: Listen without slides during class, then upload professor PDFs afterward to reconcile misheard technical terms, align slide page numbers, and review before/after diffs.
- **Scholar Notebook**: Grounded Q&A with `[Slide / Timestamp]` citations, interactive active-recall flashcards, auto-graded exam quizzes, Cornell notes with Markdown export, and single-lecture or full-course combined review.
- **Native Audio Capture**: System audio loopback (`ScreenCaptureKit` on macOS, `WASAPI Loopback` on Windows), far-field microphone filtering, and dual-track capture.
- **Fast-Slow Dual-Stream Translation**: Low-latency streaming draft followed by context-aware academic refinement, exam-point alerts, and minimalist always-on-top floating HUD mode.
- **Flexible Provider Routing**: Supports local `whisper.cpp` (Apple Metal), Cloudflare Worker gateway mode, or direct OpenAI-compatible endpoints.

## Development

```bash
# Install dependencies
npm install

# Run in development mode
npm run dev

# Build and start locally
npm start

# Typecheck
npm run typecheck
```

## Packaging

```bash
# macOS (Apple Silicon .app & .dmg)
npm run pack:mac

# Windows x64 portable (.zip)
npm run pack:win

# Windows x64 installer (.exe & .zip)
npm run pack:win:nsis
```

See [ARCHITECTURE.md](ARCHITECTURE.md) for the technical architecture overview.
