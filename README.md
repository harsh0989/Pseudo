# Pseudo

Write the plan before the code. Pseudo is a practice workspace for coding interviews: write your approach, code it, then get a review of plan versus execution. Hints on request, never full solutions.

## Run
    docker compose up -d                      # Postgres for session history
    cd server && npm install && npm run dev   # API on :8787
    cd web && npm install && npm run dev      # app on :5173

Paste your own Anthropic API key in the app header. It is sent per request and never stored. Without the database everything still works, except history and notes.

## Local model
    PROVIDER=local MODEL=<model-name> npm run dev   # any OpenAI-compatible server (Ollama, llama.cpp, vLLM)

## Privacy and terms
- The problem statement is pasted by you, used for the review request, and never stored. History keeps only your plan, code, review and notes.
- Not affiliated with LeetCode. You are responsible for following the terms of any site you practice on.
