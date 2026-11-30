# FADES — Fallacy Detection & Explanation System (web app)

**Live: [fades-llm.vercel.app](https://fades-llm.vercel.app)** · [Video demo](https://www.youtube.com/watch?v=Egt3-AmN9JY) · [Model & training repo](https://github.com/Dorian-T/LLM-FADES)

Paste an argument; a fine-tuned LLM tells you whether it contains a logical fallacy, which one,
quotes the exact evidence, explains why, and can rewrite the passage without the fallacy.

This repository is the front end. The model behind it is **Mistral 7B Instruct v0.2 fine-tuned
with LoRA** on a labelled fallacy dataset, built as a team for the *Theory and Practical
Applications of LLMs* course of the AI Master's at Université Claude Bernard Lyon 1 (January 2026).

## What the app does

- **Analyze** — `POST /analyze` returns every detected fallacy with its type, a confidence score,
  evidence quotes with character offsets, and a rationale. The offsets drive in-text highlighting:
  hovering a fallacy card highlights its span in the original text, and vice versa.
- **Rewrite** — `POST /rewrite` sends one flagged quote back to the model and shows a corrected
  version of the text next to the analysis (split layout).
- **Export** — the full analysis downloads as a PDF report (jsPDF).
- The draft and the last result persist across reloads.

React 19 · TypeScript · Vite · Sass. Deployed on Vercel.

## Model & API

| | |
|---|---|
| LoRA adapter (Mistral 7B Instruct v0.2) | [huggingface.co/maxime-antoine-dev/fades](https://huggingface.co/maxime-antoine-dev/fades) |
| Quantized GGUF (~4 GB, CPU-friendly) | [huggingface.co/maxime-antoine-dev/fades-mistral-v02-gguf](https://huggingface.co/maxime-antoine-dev/fades-mistral-v02-gguf) |
| Inference API used by this app | [Hugging Face Space `fades-api`](https://huggingface.co/spaces/maxime-antoine-dev/fades-api) |
| Training & evaluation notebooks, dataset | [Dorian-T/LLM-FADES](https://github.com/Dorian-T/LLM-FADES) |

The API runs on a free Hugging Face Space: the first request after a while wakes it up and can
take a minute.

## Run locally

```bash
npm ci
npm run dev
```

## Authors

Dorian TONNIS, Mustapha EL ABRIDI, Maxime ANTOINE — front end by Maxime ANTOINE.
