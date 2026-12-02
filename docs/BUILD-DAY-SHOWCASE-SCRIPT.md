# Relok8 build-day showcase

## The one-line story

Today I turned Relok8's messaging experience into a secure bilingual system with a self-hosted translation service, then upgraded Onlo from a basic chatbot into a faster, evidence-first housing copilot.

## What changed today

- 14 production commits
- 37 files changed
- 1,953 lines added and 148 removed
- Two-way Polish and English translation
- A free-tier Northflank translation container
- A safer, grounded Onlo agent with scoped memory and read-only tools
- Faster replies, clean text, and an accessible typewriter effect
- 240 application tests passing
- Vercel, Convex, and Northflank deployed successfully

## The complete technical map

```mermaid
flowchart TB
    U[Relok8 user] --> UI[React and TypeScript UI on Vercel]
    UI --> AUTH[Clerk authentication and signup protection]
    UI --> CX[Convex backend]

    subgraph P1[1. Identity and trust]
      AUTH --> CSP[Content Security Policy updated for Clerk Protect]
      ID[Account A and Account B test] --> MAP[Verified participant and sender mapping]
      MAP --> CX
    end

    subgraph P2[2. Live translation]
      CX --> DETECT[Local source-language detection]
      DETECT --> ROUTE{Target language}
      ROUTE -->|Polish to English| PLEN[Opus-MT pl-en]
      ROUTE -->|English to Polish| ENPL[Opus-MT en-pl]
      PLEN --> API[Private FastAPI translation service]
      ENPL --> API
      API --> CACHE[Convex translation cache]
      CACHE --> UI
    end

    subgraph P3[3. Free container deployment]
      GH[GitHub main branch] --> BUILD[Multi-stage Docker build]
      BUILD --> INT8[CTranslate2 int8 models]
      INT8 --> NF[Northflank 512 MB service]
      NF --> API
      HEALTH[healthz: pl-en and en-pl] --> NF
      TOKEN[Bearer-token protection] --> API
    end

    subgraph P4[4. Onlo evidence-first copilot]
      CX --> SESSION[Scope-specific sessions]
      SESSION --> INTENT[Deterministic intent router]
      INTENT --> TOOLS[Allowlisted read-only tools]
      TOOLS --> FACTS[Verified listing and application facts]
      TOOLS --> RAG[Curated bilingual knowledge retrieval]
      FACTS --> MODEL[Fast Gemini generation]
      RAG --> MODEL
      MODEL --> VALIDATE[Citation and confidence validation]
      VALIDATE --> CLEAN[Clean plain-text output]
      CLEAN --> TYPE[Adaptive typewriter presentation]
      TYPE --> UI
    end

    subgraph P5[5. Reliability loop]
      ERR[HTTP 422 and timeout logs] --> DEBUG[Root-cause analysis]
      DEBUG --> MODEL2[Replace bad English-to-Polish model]
      DEBUG --> SHORT[Fix short Polish detection: Tak, Nie, Czesc]
      MODEL2 --> VERSION[Versioned cache invalidation]
      SHORT --> VERSION
      VERSION --> TEST[Unit, security, evaluation, build and health tests]
      TEST --> GH
    end
```

## Five-to-seven-minute presentation script

### Opening — 20 seconds

**Say:**

"Today I worked on Relok8, a housing platform for rooms and lease takeovers in Poland. My goal was to make communication work naturally between Polish and English speakers, while also making our AI housing assistant, Onlo, faster, safer, and more useful. What looked like a translation feature became a full production architecture project across the frontend, backend, AI service, authentication, caching, testing, and deployment."

**Show:** The Relok8 messages page with one account in Polish and another in English.

### Part 1 — Verify identity and messaging — 35 seconds

**Say:**

"I started by testing the real two-account messaging flow. I used Account A and Account B to confirm that the same conversation appeared correctly for both participants and that each message was attached to the right sender. This exposed how important participant identity is: a message can be stored correctly but still appear under the wrong conversation if the UI resolves the sender from the wrong profile record. I verified the account mapping before building translation on top of it."

**Show:** The Account A and Account B conversation lists and the matching test messages.

### Part 2 — Secure the account boundary — 30 seconds

**Say:**

"I updated Clerk and enabled the resources required for Clerk Protect in the site's Content Security Policy. This keeps signup protection working without weakening the rest of the browser security policy. Authentication stays in Clerk, while Convex uses the authenticated identity to protect private messages and AI requests."

**Technical points:** Clerk, CSP, authenticated Convex actions, per-user access checks.

### Part 3 — Build two-way translation — 70 seconds

**Say:**

"For live translation, I chose Helsinki-NLP Opus-MT instead of sending private messages to another general-purpose AI model. I built a dedicated FastAPI service with two explicit routes: Polish to English and English to Polish. The service only accepts those approved language pairs. It runs pinned translation models converted to CTranslate2 int8 format, which makes inference lighter and more predictable. The original message is never overwritten; the translated version is stored separately, and users can still reveal the original."

"The browser never contacts the model directly. The browser talks to Convex, Convex detects the source language, calls the private translation API with a bearer token, and caches the result using a hash of the source text and target language. That protects the service from becoming an open public translation proxy and avoids paying the compute cost repeatedly."

**Show:** A Polish message, the English translation, and the Original control.

### Part 4 — Make it run on a free Docker host — 60 seconds

**Say:**

"The difficult part was fitting two machine-translation models into Northflank's free container limits. I created a multi-stage Docker build. The builder downloads and converts the models, but the final runtime leaves out PyTorch and Transformers. At runtime, the service keeps only one translation direction in memory at a time and processes inference sequentially. That allowed it to run in a 512-megabyte container."

"I also fixed the repository-root build context, the Dockerfile path, port handling, health checks, and environment variables. The root URL returning Not Found was not a failure—the actual service contract is the health endpoint and the protected translation endpoint. The health endpoint now reports both language pairs."

**Technical points:** Docker multi-stage build, CTranslate2, int8 quantization, single active model, one worker, health check, bearer token, Northflank CI/CD.

### Part 5 — Debug the real production failures — 70 seconds

**Say:**

"Once the service was live, production logs showed HTTP 422 responses and timeouts. I traced the full request path from Convex to Northflank. One English-to-Polish model produced pathological repeated output, so I replaced it with a pinned dedicated model and added repetition and length guards. I then changed the cache version so earlier bad translations could not survive after the model fix."

"Later I found a second issue in the opposite direction. Very short Polish messages such as Tak, Nie, and Czesc were sometimes detected as Czech, Afrikaans, or Romanian. The old fallback treated them as English, skipped translation, and cached the original Polish as if it were English. I added bilingual token scoring, target-aware fallback routing, and another cache namespace change. Now ambiguous text requested in English is routed through Polish-to-English instead of being silently skipped."

**Show:** Convex logs before the fix, then successful Polish-to-English examples.

### Part 6 — Upgrade Onlo into an evidence-first copilot — 90 seconds

**Say:**

"After translation was stable, I upgraded Onlo in eight areas."

1. "Scoped sessions separate general, listing, application, and conversation context."
2. "A deterministic intent router chooses what kind of help the user needs."
3. "Onlo can only use an allowlist of read-only tools."
4. "Listing facts are redacted and structured before reaching the model."
5. "Bilingual retrieval supplies curated housing knowledge and sources."
6. "A validator checks citations and labels answers verified, partial, or unverified."
7. "Deterministic code handles costs, dates, contradictions, and handover checklists."
8. "Operational runs record latency, tools, sources, and validation status without copying private message text into logs."

"Onlo can draft a reply, but the user still reviews and sends it. It cannot approve applications, confirm landlord consent, verify identity, or initiate payments. The model explains; deterministic code and the user remain in control."

**Show:** Onlo answering a listing question with source chips and a suggested next action.

### Part 7 — Make Onlo feel fast and polished — 45 seconds

**Say:**

"I then improved the experience. Common rental questions use a fast lexical retrieval path instead of waiting for embeddings. The model uses minimal reasoning, concise output limits, and a bounded timeout. On the server, I clean markdown, emoji, decorative characters, invisible control characters, and inline citation markers before display. In the interface, replies appear with a short adaptive typewriter effect, so they feel live without slowing the real response. The animation finishes within 1.8 seconds and respects reduced-motion accessibility settings."

**Show:** A clean Onlo response typing into the chat.

### Closing — 25 seconds

**Say:**

"The final system is more than a translation button. It is a secure bilingual messaging pipeline, a resource-efficient self-hosted AI service, and an evidence-first assistant with clear safety boundaries. I finished with 240 passing application tests, successful Vercel and Northflank deployments, and live health checks for both translation directions. The biggest lesson was that production AI quality depends just as much on routing, caching, validation, observability, and deployment as it does on the model itself."

## 60-second version

"Today I upgraded Relok8 into a genuinely bilingual housing platform. I built a private Polish-English translation API with FastAPI, Helsinki-NLP Opus-MT, and CTranslate2. I converted the models to int8, used a multi-stage Docker build, and made both directions fit inside a 512-megabyte Northflank container. Convex handles language detection, authentication, rate limits, protected API calls, and versioned caching, while the original message always stays available."

"I debugged production HTTP 422 errors, replaced a model that produced repeated text, and fixed a subtle detection bug where short Polish words like Tak or Nie were misclassified and cached without translation."

"I also rebuilt Onlo as an evidence-first housing copilot with scoped sessions, deterministic intent routing, allowlisted tools, curated retrieval, verified sources, citation checks, confidence labels, privacy-safe observability, and human confirmation boundaries. Finally, I sped up the response path, cleaned the model output, and added an accessible typewriter effect. The result is live on Vercel, Convex, and Northflank with 240 passing tests."

## Social post copy

### LinkedIn / build-in-public post

I shipped a major bilingual and AI upgrade for Relok8 today.

What started as "translate messages between Polish and English" became a full production engineering project:

- Built a private FastAPI translation service using Helsinki-NLP Opus-MT
- Converted and pinned both language models with CTranslate2 int8
- Fit the service into a 512 MB Northflank container using a multi-stage Docker build and one-model-at-a-time loading
- Added authenticated Convex routing, rate limits, local language detection, and versioned caching
- Replaced a model that produced repetitive output and added decoding safeguards
- Fixed short Polish messages such as "Tak", "Nie", and "Czesc" being misclassified
- Upgraded Onlo into an evidence-first copilot with scoped sessions, read-only tools, retrieval, citations, confidence checks, and privacy-safe traces
- Added faster retrieval, clean plain-text responses, and an accessible typewriter effect

Final result: two-way Polish-English messaging, both translation models healthy, Vercel and Northflank deployed, and 240 application tests passing.

My biggest takeaway: production AI is not only about choosing a model. Routing, caching, validation, permissions, observability, and deployment are what make the model dependable.

#BuildInPublic #AIEngineering #TypeScript #React #Convex #FastAPI #Docker #MachineLearning #ProductEngineering

## Demo order

1. Open Account A and send a short Polish message.
2. Open Account B in English and show the translation.
3. Reveal the original message.
4. Send `Tak`, `Nie`, and `Czesc` to show the short-text fix.
5. Open the Northflank health endpoint and show both model pairs.
6. Ask Onlo a factual listing question.
7. Point out the clean typewriter response and source chips.
8. Ask about total monthly cost or a handover checklist to show deterministic tools.
9. End on the architecture diagram.

## Technical questions people may ask

**Why not translate in the browser?**

The model is too large for a normal browser bundle, and exposing the model API directly would remove authentication and rate-limit protection.

**Why use Convex between the UI and translation service?**

Convex already knows the signed-in user and the records they may access. It can validate access, detect language, call the private service, and cache results centrally.

**Why CTranslate2 int8?**

It lowers runtime memory and removes the need to ship a full PyTorch stack in the production container.

**Why load one language pair at a time?**

The free container has limited memory. Only keeping the active model loaded allows both directions to be supported without exceeding the limit.

**How are bad translations handled?**

The service limits decoding length, blocks repeated or oversized output, times out requests, and returns the original message safely when translation is unavailable.

**How did caching cause a bug?**

When a short Polish message was misdetected, the original was cached as its English result. Versioning the cache key invalidated those stale entries after the detection fix.

**What makes Onlo evidence-first?**

It receives a small set of verified facts and curated sources, uses allowlisted tools, and has its citations checked before the answer is shown.

**Can Onlo take actions by itself?**

No. It can explain and draft. The user confirms important actions, and it cannot approve applications, verify ownership, or initiate payments.

## Accuracy note

The numbers in this script are taken from the production Git history for 28 November 2026: 14 commits, 37 changed files, 1,953 additions, and 148 deletions. The account-to-account verification was a product test rather than a separate code commit.
