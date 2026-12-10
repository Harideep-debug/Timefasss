# CaseTrace: The Lost & Found Detective

An AI-powered campus Lost & Found coordination platform built with Next.js 14 (App Router, TypeScript), Tailwind CSS, Framer Motion, and a collaborative network of 4 specialized AI agents.

## Architecture & Multi-Agent System

- **Vision Clue Agent (`[VISION_AGENT]`)**: Analyzes item photos and descriptions (`gemini-2.5-flash` via `@google/genai` when `GEMINI_API_KEY` is configured, or the built-in deterministic heuristic engine) to extract colors, brand/model, distinguishing marks, and 2 non-obvious ownership verification questions.
- **Match Detective Agent (`[MATCH_AGENT]`)**: Scores Lost vs. Found pairs across 4 weighted signals: Visual & Attribute Similarity (40%), Campus Zone Proximity (25%), Timestamp Plausibility (20%), and Description Keyword Overlap (15%).
- **Interrogator Agent (`[INTERROGATOR_AGENT]`)**: Conducts interactive ownership verification inside the Case Dossier while keeping sensitive found-item photos protected behind a Privacy Blur Shield.
- **Handoff Coordinator Agent (`[HANDOFF_AGENT]`)**: Unblurs verified evidence, locks status to `VERIFIED_HANDOFF`, and issues a digital **Campus Recovery Pass** with a 6-digit handoff PIN and campus security desk pickup window.

## Getting Started

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **(Optional) Configure Gemini API**
   Copy `.env.example` to `.env.local` and set `GEMINI_API_KEY` for live multimodal Gemini 2.5 Flash analysis. Without an API key, CaseTrace automatically runs its deterministic + heuristic fallback engine so every feature works offline/on-stage.

3. **Run the development server**
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000).

4. **Build for production**
   ```bash
   npm run build
   ```
