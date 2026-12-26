# ScholarFlow Technical Architecture

## Overview

ScholarFlow is an Electron + React + TypeScript desktop application designed for low-latency, context-aware multilingual lecture interpretation, post-class slide reconciliation, and grounded academic review.

```mermaid
flowchart TB
    subgraph Client["Desktop Client (Electron + React + TypeScript)"]
        UI["Multi-Course Studio / Scholar Notebook / Floating HUD"]
        Store["Course Project & Lecture Session Store"]
        PDF["Local PDF & Text Parser (pdfjs-dist)"]
        Audio["Web Audio Front-End (Loopback / Mic Filter / Energy VAD)"]
    end

    subgraph Pipeline["Interpretation & Review Pipeline"]
        Context["Discipline Taxonomy & Course Terminology Context"]
        ASR["ASR Adapter (Local whisper.cpp / Gateway / OpenAI-compatible)"]
        Fast["Fast Streaming Draft (SSE)"]
        Slow["Context-Aware Refiner (Slide Alignment & Structured Output)"]
        Reconcile["Post-Class Slide Reconciliation & Notebook Agent"]
    end

    Store --> Context
    PDF --> Context
    PDF --> Reconcile
    Audio -->|"16kHz Mono PCM WAV Chunks"| ASR
    Context -->|"Hotword Prompt"| ASR
    Context --> Fast
    Context --> Slow
    ASR --> Fast
    Fast --> UI
    ASR --> Slow
    Slow --> UI
    Slow --> Reconcile
    Reconcile --> UI
```

## Project Structure

```text
├── electron/
│   ├── main.ts                     # Main process, window modes, media loopback handlers
│   ├── preload.ts                  # Context-isolated IPC bridge
│   └── localEngine.ts              # Optional local whisper-server lifecycle manager
├── gateway/
│   ├── src/index.ts                # Optional Cloudflare Worker proxy & invite-code gateway
│   └── wrangler.toml               # Worker deployment configuration
├── src/
│   ├── types/academic.ts           # Core TypeScript domain types
│   ├── data/disciplinePacks.ts     # 6-faculty, 34-discipline multilingual terminology taxonomy
│   ├── services/
│   │   ├── courseProjectStore.ts   # Isolated multi-course project & lecture session store
│   │   ├── pdfParser.ts            # Local PDF/TXT parsing and Unicode term extraction
│   │   ├── audioCapture.ts         # Dual-track audio capture, filtering, VAD, WAV encoder
│   │   ├── llmRouter.ts            # OpenAI-compatible streaming, gateway & ASR client
│   │   ├── interpretationEngine.ts # Dual-stream orchestration & seminar speaking assistant
│   │   ├── reconcileEngine.ts      # Post-class transcript-to-slide reconciliation engine
│   │   ├── notebookAgent.ts        # Grounded Q&A, flashcards, and exam quiz generator
│   │   └── demoSession.ts          # Built-in offline demonstration script
│   ├── components/                 # React UI components (Studio, Notebook, Drawer, HUD)
│   └── styles/global.css           # Application styling
├── scripts/                        # Icon generation and launcher utilities
└── .github/workflows/release.yml   # Cross-platform build workflow (macOS & Windows)
```
