# ATLAS — Advanced Threat Location & Alert System

[![CI](https://github.com/kathiravanagit/ATLAS/actions/workflows/ci.yml/badge.svg)](https://github.com/kathiravanagit/ATLAS/actions/workflows/ci.yml)
[![Frontend](https://img.shields.io/badge/frontend-React%20%2B%20TypeScript-2563eb)](./frontend)
[![Backend](https://img.shields.io/badge/backend-FastAPI-059669)](./backend)

## Smart India Hackathon 2026 — Problem Statement 26184

![ATLAS system architecture: data to ML, geospatial ranking, SHAP, alerts, blockchain evidence, and dashboard](assets/atlas-architecture.png)

### Product tour

The console is organised around the complete investigation loop:

| Surface | What to look for |
| --- | --- |
| Dashboard | model status, ranked locations, notification count, and explicit unavailable/simulated metric labels |
| Ranked ATM map | city switching, time/risk filters, red high-risk zones, and the weighted heatmap |
| Explanation panel | exact selected-ATM inputs; ensemble SHAP when empirical background is available, otherwise clearly labelled global importance |
| Alert flow | high-risk predictions become reviewable alerts; acknowledgement is recorded |
| Blockchain evidence | hash-chain integrity, PoW status, Merkle proof, and validation state |
| Heatmap | intensity is weighted by risk score; critical zones are outlined in red |

The screenshots are current prototype captures using synthetic data; the demo video is an earlier capture. Neither is a real operational record. The console distinguishes API-connected synthetic records from operational data and does not surface unsupported metrics (no probability scores, no measured lead time).

### Prototype Interface

The ATLAS investigation console brings prediction, geospatial intelligence, alert triage, and account-network analysis into one workflow.

| Investigation dashboard | Predicted cash-out locations |
| --- | --- |
| ![ATLAS investigation dashboard](assets/atlas-homepage.png) | ![ATLAS predicted cash-out locations map](assets/atlas-riskmap.png) |

| Investigation alerts and review queue | System health and database status |
| --- | --- |
| ![ATLAS investigation alerts and review queue](assets/atlas-alerts.png) | ![ATLAS system health and database status](assets/atlas-health.png) |

| Linked account analysis detail |
| --- |
| ![ATLAS linked account analysis](assets/atlas-linked-account-analysis-detail.png) |

### Notification Channels

High-risk alerts leave the console on three prototype channels — SMTP email, SMS through a TextBee device gateway, and a signed HTTP webhook for a partner system. All carry the case, the risk band, the predicted location, and the span of cash-out records on file; the uncalibrated model score is never presented as a probability. The webhook is signed so the receiver can prove the alert came from this build (`X-ATLAS-Signature` over `<timestamp>.<body>`, no unsigned fallback). Delivery is a demo integration, not a government SMS or email service.

| Email alert | SMS alert |
| --- | --- |
| <img src="assets/email-sample.png" alt="ATLAS high-risk email alert for case CC-2026-0125" width="520"> | <img src="assets/sms-sample.jpg" alt="ATLAS high-risk SMS alert for case CC-2026-0125" width="220"> |

### Demo Video

Explore the ATLAS investigation workflow, from risk intelligence and map-based predictions to alert triage and linked-account analysis.

<p align="center">
  <a href="https://youtu.be/U8lLSBxaIck" title="Watch the ATLAS demo video on YouTube">
    <img src="assets/demo-video-thumbnail.jpg" alt="ATLAS cover — demo video" width="860">
  </a>
</p>

<p align="center">
  <a href="https://youtu.be/U8lLSBxaIck"><strong>▶ Watch the ATLAS Demo Video</strong></a>
  &nbsp;·&nbsp;
  <a href="https://youtu.be/U8lLSBxaIck">YouTube</a>
</p>

### What This Is

ATLAS is an ML-assisted cybercrime investigation prototype. It ranks synthetic ATM candidates, describes the cash-out records already on file, and supports alert triage, human review, and tamper-evident evidence handling. Its binary cash-out classifier is not a validated next-ATM or future-time predictor.

### Honest Scope

**What is implemented in this prototype:**

- Shared validated signing-key configuration, JWT rotation, bcrypt, role/action, department and district checks, CSRF, runtime AES-256-GCM field encryption, and safe static-file containment
- Fund-block **request** flow: `POST /api/cases/{id}/block-request` records one tokenised account on a case, writes a `Block Requested` audit entry, and publishes `alert.blocked` over the same signed webhook as alerts (HMAC, durable retry, dead-letter). It is a request for human review at the bank — no bank action is claimed; the response reads "Block request recorded for human review; no bank action has been taken." The case UI picks the token deterministically from `GET /api/cases/{id}/mule-accounts` (first token in ascending order; no free-text account entry) and `backend/bank_listener.py` is the local receiver used to prove the signed delivery in the demo. Known limit: a 2xx from the bank counts as delivered even with a rejected body — a refusal must return non-2xx; this is documented and pinned by test.
- Cross-complaint campaign query (`GET /api/campaigns?min_cases=2`): destination accounts appearing in multiple cases, grouped in Python after decryption (accounts are encrypted at rest) and scoped to cases visible to the caller. It is a query, not a model. On the synthetic fixtures the token pool is small (modulo 97), so most groups are token reuse rather than evidence of a discovered ring — the UI and API label say so.
- National aggregation (`GET /api/i4c/summary`): counts by district only (cases/alerts, no case detail). District-scoped accounts are denied (403); only national accounts see the roll-up.
- Outcome capture at resolve: the field-outcome flow records `was_cashout_in_predicted_zone`, `block_successful`, and `actual_location` for the validation plan (NULL = unknown).
- Local cryptographic evidence ledger with tamper-evident verification (not an independent government blockchain)
- Full-stack application with backend, frontend, migration, and browser regression tests; see validation below
- Complete baseline migrations and PostgreSQL/PostGIS integration path with an explicit SQLite demo/test mode
- Eight synthetic cities and 64 ATM fixtures, backend-independent `/demo` navigation, and an authenticated API-backed `/real` console
- Exact ATM prediction snapshots, model identity checks, and clear errors instead of neutral scores when models are unavailable

### Model status (synthetic)

Retrained 2026-10-10 (`rf-xgb-synthetic-v6-20261010`) on group-holdout
synthetic data (n=200000; recall 36.2, precision 90.8, F1 51.7, ROC 0.6776,
PR-AUC 0.386). See `backend/model/validation_report.json`,
`backend/model/metadata.json`, and the UI Model Card page.

Reported holdout figures are **simulator classification metrics only**
(not real-world cash-out location accuracy). Synthetic ATM retrieval over
14 holdout city-slices: Hit@1 7/14, Hit@3 11/14, Hit@5 11/14
(`synthetic_hit_at_k` in `validation_report.json` — small-n, synthetic only).
Future-window coverage remains unavailable without observed outcomes
and authorised data. `docs/LEAD_TIME_MEASUREMENT.md` records the Phase 2 result:
the first cash-out hour was not predictable from complaint-time features better
than a permutation of the same labels, so no lead time is reported.

The model is decision support — every high-risk case needs human review.

**What remains unvalidated or prototype-only:**

- Future-window coverage and geographic error (need observed future outcomes and authorised data)
- Real-data validation: the protocol, splits, metrics and go/no-go criteria are specified in [`docs/VALIDATION_PLAN.md`](docs/VALIDATION_PLAN.md) — a plan, not a result
- NLP complaint triage (statistical TF-IDF + Naive Bayes classifier trained on illustrative templates, not transformer-based)
- Mule network graph built live from case transaction records with Louvain communities (illustrative records; account-count synthesis only as fallback when no records exist)

**The honest pitch for judges:** "This is a security-focused investigation-console prototype. Its prediction workflow uses persisted, reproducible synthetic transaction fixtures. It has not been validated on real data, connected to a government system, or deployed to production."

**Scope of "100%":** with fully synthetic but end-to-end data, ATLAS implements 100% of the deliverable modules (ranking engine, heatmap, LEA console with alerts + evidence, notifications). It does not claim 100% operational national impact, which requires authorised real data and official channels.

**Ranker (A2.1, serving):** candidate ordering uses a dedicated pointwise ranker (`backend/model/ranker.pkl`, 9 ATM-varying features; row-score fallback when the artifact is absent). Synthetic Hit@K on the holdout candidate lists (429 cases, `ranker_report.json`): Hit@1 69.23%, Hit@3 90.68%, Hit@5 95.80%, mean rank 1.68, MRR 0.807 — this is a synthetic retrieval signal, not classification accuracy and not real-world accuracy. The row ensemble keeps case risk/alerts and the F1 story; its own candidate Hit@K (~33.1% Hit@3) and the 14-city-slice Hit@K are separate, weaker, and not interchangeable with it.

**Is the ranker better than "check the nearest ATM"?** Yes at the top of the list, barely further down. Same 429 holdout cases (`baselines` in `ranker_report.json`, reproduce with `python train_ranker.py validate`):

| Method | Hit@1 | Hit@3 | Hit@5 |
| --- | --- | --- | --- |
| A2.1 ranker | 69.2% | 90.7% | 95.8% |
| Nearest ATM to victim | 57.8% | 85.3% | 95.3% |
| Highest crime density | 18.0% | 49.7% | 68.3% |
| Most past cash-outs | 16.8% | 45.9% | 60.6% |

The generator places victims near the ATM used, so distance carries most of the signal here. Whether it does in real cases is unknown. Row-classifier accuracy (97.1%) is not a headline either: only 4.2% of holdout rows are cash-outs, so always answering "no" scores 95.8%.

**Victim location:** `POST /api/complaints` takes `victim_lat`/`victim_lng`, and the ranking measures from that point. It is encrypted at rest and never returned. A point over 60 km from every ATM in the district is refused. Beyond about 3 km from any ATM the ranker is outside its training range, so ATMs are ordered by distance and the response says so (`location_basis`). Cases filed without a location, including the seeded demo cases, use the synthetic anchor below.

**Serving alignment (`docs/SERVING_ALIGNMENT.md`):** the ranker only reaches candidates inside the region it was trained on, so the synthetic complaint is anchored where training placed it — 0.4–1.6 km from a deterministic registry ATM, with the suspect 0.5–4.0 km from the victim — and ATM type, crime density and withdrawal frequency come from the registry rather than case-id hashes. Before that, a city-centre victim put every ATM in one city outside the ranker's ~3 km positive region, every candidate scored 0.0 and the risk surface collapsed to a single flat band. The row score itself was in band; it is the candidate ordering that needed the alignment.

**Ranker sensitivity (`docs/PERTURBATION_REPORT.md`, `backend/perturb_ranker.py`):** both frozen paths re-scored on the same 429 holdout cases with one input altered per row. The serving ranker is unmoved by case-level inputs (reported hour, amount, mule count — identical for every candidate, so Δ Hit@3 = 0.000), and loses Hit@3 when the inputs it actually uses degrade: −3.0 points for a 1 km complaint-coordinate error, −7.2 points with registry crime density missing (2 SE of the baseline is 2.8 points). The ensemble fallback does let case-level inputs reorder its candidates (−5.1 points from two extra mule accounts), which is the failure the dedicated ranker avoids. Synthetic only; none of this is a calibration or probability statement.

**Generator assumption sweep (`docs/ASSUMPTION_SWEEP.md`, `backend/assumption_sweep.py`):** the complement of the sweep above — instead of altering one input, one *data-generating* assumption is broken and the world is regenerated (36 worlds × 200k rows, the same 429 holdout ring IDs, three seeds per assumption, nothing retrained). Every broken assumption stays inside the spread of unmodified draws: ranker band ±0.037 with the largest move +0.021 (1 km registry jitter), ensemble band ±0.032 with the largest +0.029 (evening-hour coupling removed). Independent unmodified draws already move 65–89 of 429 ranker cases between hit and miss, so this bounds sensitivity to these five mechanisms rather than showing the ranking is assumption-free. A no-argument regeneration still reproduces the shipped baseline (Hit@3 0.9068). Synthetic only.

**Judge one-liner:** the A2.1 ranker orders each case's candidates at serving time, the row ensemble drives case risk and alerts, and both are synthetic-only — no real-world probability is claimed anywhere.

**Presentation (Part B):** the console ranks first and shows percentages never. Each candidate carries rank + area (Priority ≤3, Watch 4–10, Background ≥11; proportional bands for short lists) + a display-only list-normalized score. Raw model scores stay stored for thresholds but are never presented as probabilities; every score surface carries the uncalibrated-on-synthetic tooltip.

---

## Why blockchain?

The evidence ledger is not used to make a prediction. It provides a tamper-evident handoff after a prediction or review action: the payload is hashed, linked to the previous block, and mined with the prototype proof-of-work flow. Investigators can inspect the chain and validate linkage from **Evidence → Blockchain Evidence Ledger**. This makes the audit claim visible without implying that a prototype in-process ledger is a production government blockchain.

## Model comparison and explainability

The evaluation pipeline establishes group-disjoint city/time exclusions **before fitting**, records row/group IDs and dataset/artifact hashes, and refuses to score train-inclusive slices as holdouts. The current artifacts (`rf-xgb-synthetic-v6-20261010`, retrained 2026-10-10) carry this provenance in `backend/model/metadata.json` and `backend/model/validation_report.json`; older legacy performance, baseline-superiority, and Top-K claims stay withdrawn — not replaced with invented values.

`/api/model/shap/{case_id}?atm_id=<id>` explains the exact saved candidate inputs and verifies model identity. Ensemble Kernel SHAP uses empirical training rows and an actual expected value; without a valid background, the panel shows global feature importance explicitly **not** local attribution. All explanations are decision support, not causal evidence.

## Security Architecture

| Layer | Implementation |
| ------- | --------------- |
| **Encryption at Rest** | AES-256-GCM bind/result encryption for sensitive ORM fields and sealed evidence previews; legacy plaintext reads supported, no automatic backfill |
| **Authentication** | JWT HS256 — access tokens (1h) + refresh tokens (7d) with rotation & revocation |
| **Password Hashing** | bcrypt; PBKDF2 is used for encryption-key derivation, not password storage |
| **CSRF Protection** | Token-based on all state-changing endpoints |
| **Rate Limiting** | Selected SlowAPI route limits, per-IP auth limits, WebSocket concurrency caps; demo mode relaxes controls |
| **Network Security** | CSP/security headers and explicit CORS; TLS requires configured certificate/key or an authorised reverse proxy |
| **Request Logging** | Method, path, status code, response time with color-coded severity |

> **Demo posture (not production hardening).** `DEMO_MODE` deliberately relaxes several controls — signing-secret and encryption-key guards, authentication rate limits, the cookie `Secure` default, auto-registration, and demo seeding — and it exposes `/docs` plus the demo-credential endpoint. Alert dispatch is **not** governed by `DEMO_MODE`; it is controlled separately by the `ALERTS_*` settings. The bundled demo configuration is a convenience for evaluation, not a hardened production posture.

---

## Tech Stack

### Frontend

React 18 · TypeScript 5.6 (strict) · Vite 8 · Tailwind CSS 4 · daisyUI 5 · Recharts · Leaflet · d3-force · React Router 7

### Backend setup

Python 3.13 · FastAPI 0.115 · SQLAlchemy 2.0 · PostgreSQL 16 + optional PostGIS / SQLite test fallback · PyJWT · bcrypt

### AI/ML

scikit-learn 1.6.1 (RandomForest) · XGBoost 3.4.1 · SHAP 0.48 · NetworkX 3.3 (Louvain) · pandas 2.2.3 · NumPy 2.5.2. Anomaly/drift surfaces use explicitly labelled heuristics, not validated IsolationForest/PSI monitoring.

---

## Getting Started

### Prerequisites

- Standard CPython 3.13 x64 (fresh-environment validation used 3.13.15)
- Node.js 22.12+ (CI uses Node 22)
- (Optional) PostgreSQL 16 with PostGIS for integration testing; SQLite is used explicitly for local demo/test runs

### Backend

```bash
cd backend
pip install -r requirements.txt
cp ../.env.example .env    # then generate real secrets (see key comment in .env); never deploy the template values
# Local API demonstration (Git Bash/POSIX): dedicated database, synthetic records
DEMO_MODE=true DATABASE_URL=sqlite:///./atlas-demo.db python start.py

# Apply the full migration chain and optional demo seed without starting a server
DEMO_MODE=true DATABASE_URL=sqlite:///./atlas-clean-demo.db python start.py --setup-only

# Non-demo: configure DATABASE_URL and three distinct secure secrets first
# Applies migrations, does not seed demo users, and honors paired TLS settings
python start.py
```

### Frontend setup

```bash
cd frontend
npm ci
npm run dev
```

Open **<http://localhost:5173/demo>** for the backend-independent synthetic console (no login required). Backend-only tools are disabled there; acknowledgement/resolution are local session changes. Map tiles/fonts may still require internet.

Use **<http://localhost:5173/login>** for the authenticated API-backed `/real` console. Demo quick-login buttons are enabled only with `VITE_DEMO_MODE=1` and a backend in `DEMO_MODE=true`. `/real` does not imply real-world data.

### Seed Database (Optional)

```bash
cd backend
python seed.py
```

---

## Demo Credentials

| Role | Email | Password |
| ------ | ------- | ---------- |
| Admin | <admin@atlas.gov> | admin123 |
| Inspector | <inspector@atlas.gov> | inspector123 |
| Inspector (Puducherry) | <inspector.puducherry@atlas.gov> | inspector123 |
| Analyst | <analyst@atlas.gov> | analyst123 |
| Bank Officer | <bank@atlas.gov> | bank123 |

> These public credentials are seeded only in backend demo mode. Stored passwords use bcrypt in both modes. Never expose a demo backend to real investigation data. The Puducherry inspector is the only district-scoped demo account; the others carry no district and are national, which is what the four-city demo needs.

### Operational safety

- `/demo` uses bundled city fixtures without API/WebSocket calls; backend-only workflows are visibly disabled.
- Use `/real` only after backend/database checks succeed. Initial loading and failures never display bundled demo predictions.
- Case selection fetches case predictions; changing city restores city overview. All API data in this repository remains synthetic.
- An account with a district sees and acts on that district only. Cross-district case requests answer 404 rather than confirming the case exists; complaint filing outside the account's district is a 403, and a replayed `external_ref` is re-authorized instead of returning another district's case.
- Every candidate prediction saves its exact input vector, model output, version, and fingerprint. Missing models return a controlled 503.
- Field outcomes are recorded for human-reviewed evaluation; predictions are not automated enforcement decisions.
- An authorised future deployment would require PostgreSQL and `alembic upgrade head` before startup; this repository does not provide a production deployment.

---

## API Reference

### Authentication

| Method | Endpoint | Description |
| -------- | ---------- | ------------- |
| POST | `/api/auth/login` | Login (returns JWT pair) |
| POST | `/api/auth/register` | Register (pending approval) |
| POST | `/api/auth/refresh` | Refresh token (revokes old) |
| GET | `/api/auth/me` | Current user profile |
| POST | `/api/auth/change-password` | Change password |

### Predictions & Analytics

| Method | Endpoint | Description |
| -------- | ---------- | ------------- |
| GET | `/api/dashboard` | Dashboard statistics |
| GET | `/api/predictions/{case_id}` | Prediction for case |
| GET | `/api/cities/{city}/predictions` | City-specific predictions |
| GET | `/api/model/card` | Model metadata |
| GET | `/api/model/metrics` | Precision / recall / F1 |
| GET | `/api/model/drift` | Explicitly labelled heuristic/synthetic diagnostics, not validated PSI |
| GET | `/api/model/shap/{case_id}?atm_id=<id>` | Exact selected-candidate explanation with actual base value or labelled global-importance fallback |
| GET | `/api/model/mule-network` | Mule network graph |
| POST | `/api/model/detect-anomaly` | Anomaly detection |

### Case Management

| Method | Endpoint | Description |
| -------- | ---------- | ------------- |
| GET | `/api/cases` | List cases (PII decrypted for authorized roles). Optional `crime_type` and `district` filters, both case-insensitive exact match |
| POST | `/api/complaints` | File an NCRP-shaped complaint: creates the case, anchors synthetic cash-out records to `incident_at`, and returns its ranked prediction. Optional `victim_lat`/`victim_lng` set where distances are measured from. `external_ref` is the replay key (`201` create, `200` replay, `409` mismatch, `422` unknown district) |
| GET | `/api/alerts` | Active alerts |
| POST | `/api/alerts` | Create alert |
| GET | `/api/review/queue` | Pending review items |
| POST | `/api/review/{case_id}` | Approve / override / dismiss |

### Evidence, Blockchain & Audit

| Method | Endpoint | Description |
| -------- | ---------- | ------------- |
| POST | `/api/evidence/anchor` | Anchor evidence to hash chain + auto-mine PoW block |
| GET | `/api/evidence/chain` | Full evidence chain |
| GET | `/api/evidence/proof/{block_id}` | Merkle proof |
| GET | `/api/evidence/verify/{block_id}` | Verify evidence integrity |
| GET | `/api/evidence/export-pdf/{case_id}` | Case Diary PDF, integrity statement (Sec. 63 BSA format) |
| GET | `/api/blockchain/status` | Primary node + network status |
| GET | `/api/blockchain/chain` | Blockchain blocks + validation |
| GET | `/api/blockchain/validate` | Full chain PoW/linkage validation |
| POST | `/api/blockchain/mine` | Mine pending transactions |
| POST | `/api/blockchain/consensus` | Longest-chain multi-node consensus |
| GET | `/api/audit` | Audit trail |

### NLP & Spatial

| Method | Endpoint | Description |
| -------- | ---------- | ------------- |
| POST | `/api/nlp/triage` | Complaint text classification |
| GET | `/api/cities` | List supported cities |
| POST | `/api/model/spatial/nearby` | Nearby ATM lookup |

### Real-Time

| Protocol | Endpoint | Description |
|----------|----------|-------------|
| WS | `/ws/alerts?ticket=<ticket>` | Live alert stream (ticket auth) |

---

## Project Structure

```text
sih-prototype/
├── backend/
│   ├── main.py              # FastAPI app — 56+ documented endpoints
│   ├── auth.py              # JWT, RBAC, CSRF, rate limiting
│   ├── encryption.py        # AES-256-GCM encryption
│   ├── ml_engine.py         # RF+XGBoost ensemble, SHAP, drift
│   ├── evidence_chain.py    # SHA-256 hash chain + Merkle tree
│   ├── blockchain.py        # PoW blockchain: mining, multi-node consensus
│   ├── spatial.py           # PostGIS / haversine fallback
│   ├── models_db.py         # SQLAlchemy models, including synthetic transaction_records
│   ├── alembic/              # Frozen baseline + migrations (0000–0010)
│   ├── seed.py              # Database seeder
│   ├── city_data.py         # 8 cities, 64 ATMs
│   └── tests/               # pytest suite (run the command below for the current count)
├── frontend/
│   ├── src/
│   │   ├── pages/           # 8 route pages
│   │   ├── components/      # 26+ components (incl. BlockchainPanel)
│   │   ├── hooks/           # Data fetching, WebSocket
│   │   └── lib/             # Auth, utilities
│   └── e2e/                 # Playwright end-to-end tests
├── backend/model/           # Synthetic model artifacts, metadata, and validation status
└── .env.example
```

---

## Further documentation

[`PROJECT_DOCUMENTATION.md`](PROJECT_DOCUMENTATION.md) covers the implemented architecture, the evaluation protocol and its limitations, setup and configuration, the single connected demo investigation, and prepared answers for judges. [`SECURITY.md`](SECURITY.md) states the prototype's security scope and how to report an issue.

---

## Testing

```bash
# Backend
cd backend && python -m pytest tests/ -v

# Frontend unit tests
cd frontend && npm test -- --run

# Frontend (TypeScript strict)
cd frontend && npx tsc --noEmit

# Backend-independent browser regression
cd frontend && npx playwright test e2e/local-safety.spec.ts

# Isolated real-handler integration (Git Bash; uses installed Python dependencies)
# Run from frontend; the Python bridge owns a temporary DB and never sends notifications
ATLAS_REAL_BACKEND_E2E=1 ATLAS_TEST_PYTHON=../.venv/Scripts/python.exe npx playwright test e2e/real-backend.spec.ts

# Remaining legacy browser tests require a separately running synthetic backend
npx playwright test
```

> **Backend test environment.** The suite expects dispatch credentials to be absent so provider calls fail soft instead of reaching the network: leave `TEXTBEE_API_KEY` and the `SMTP_*` variables unset or empty. Do **not** disable dispatch with `ALERTS_SMS_ENABLED=false` / `ALERTS_EMAIL_ENABLED=false` — five tests assert the queued-dispatch contract and fail.

---

## Environment Variables

Configure `backend/.env` (git-ignored). Outside explicit demo/test mode, access and refresh signing keys must each have at least 32 characters and must differ; the encryption key must be a non-default 64-character hex key. `JWT_SECRET_KEY` is an alias for `SECRET_KEY`; if both are set they must agree. Do not rotate the encryption key without a planned data migration.

```env
DATABASE_URL=postgresql://postgres:password@host:5432/atlas
SECRET_KEY=<256-bit hex>
REFRESH_SECRET_KEY=<256-bit hex>
ENCRYPTION_KEY=<256-bit hex>
ALLOWED_ORIGINS=http://localhost:5173,http://localhost:3000

# Optional — TLS
SSL_CERTFILE=
SSL_KEYFILE=

# Optional — SMS (TextBee device gateway; prototype demo channel, not a government SMS system)
SMS_PROVIDER=textbee
TEXTBEE_API_KEY=
TEXTBEE_DEVICE_ID=
INVESTIGATOR_PHONE_NUMBER=+91XXXXXXXXXX

# Optional — Email (SMTP; prototype notification path)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=
SMTP_PASSWORD=
SMTP_FROM=
INVESTIGATOR_EMAIL=

# Optional — signed outbound webhook (HMAC-SHA256 over "<timestamp>.<body>")
# Both values are required; with either missing, nothing is queued and nothing
# is sent unsigned. The secret must be at least 32 characters outside demo/test.
ALERT_WEBHOOK_URL=
ALERT_WEBHOOK_SECRET=
```

HIGH-risk predictions (risk_score > 70) raise a dashboard alert, a WebSocket toast, and — once per open case+ATM — a TextBee SMS plus an SMTP email built from the prediction fields. Repeat predictions dispatch nothing new until acknowledged/resolved, and per-kind cooldown (45 min) plus daily caps (2 SMS / 2 email, env-configurable) fail soft to dashboard-only. An officer can also trigger one manual dispatch per open alert via the **Notify officer** button (`POST /api/alerts/{id}/notify`, same guards). Kill-switches `ALERTS_SMS_ENABLED` / `ALERTS_EMAIL_ENABLED` reduce the console to dashboard toasts. When `ALERT_WEBHOOK_URL` and `ALERT_WEBHOOK_SECRET` are both set, the same alerts also go to that URL as a signed webhook (`X-ATLAS-Timestamp` + `X-ATLAS-Signature: sha256=<hex>` over the exact body bytes), retried by the durable queue and dead-lettered after three attempts; it has its own kill-switch (`ALERTS_WEBHOOK_ENABLED`) and daily cap (500), and no cooldown because a machine has no phone to spam. Test and CI backends always run with both switches off (plus empty provider keys) so verification never spends quota or spams the investigator number — live dispatch is verified only through deliberate single manual notifies. TextBee is a prototype device gateway and SMTP email a prototype path; production would use authorised LEA/bank/I4C channels, and India production SMS would require DLT plus an approved gateway where applicable. Synthetic data only; decision support, not automated enforcement.

---

## Model Limitations (read before citing accuracy)

Retrained 2026-10-10 (`rf-xgb-synthetic-v6-20261010`, 200k grouped-synthetic rows): group holdout precision 90.8 / recall 36.2 / F1 51.7 / ROC-AUC 0.68 / PR-AUC 0.39; time and location holdouts score similarly (see `model/validation_report.json`). Synthetic ATM retrieval over 14 holdout city-slices (rank slice ATMs by mean model score; truth = slice ATM with most actual cash-outs): Hit@1 7/14, Hit@3 11/14, Hit@5 11/14 — small-n and synthetic only, not real-world next-ATM accuracy. Per-case retrieval baseline (A1, 431 holdout ring-cases × 15 candidates with planted truth): Hit@1 109/431 (25.3%), Hit@3 175/431 (40.6%), Hit@5 218/431 (50.6%), mean rank 6.89, MRR 0.39 — above random (6.7/20/33%) but weak; A2 adds per-ATM features to move it. A2 outcome (honest mixed result): row F1 48.7 → 51.7 and PR-AUC 0.36 → 0.386 improved, but per-case Hit@3 moved 40.6% → 33.1% (429 cases). Same-world ablation proves the features help (+8pp Hit@3 vs zeroed: 25.2% → 33.1%): the drop is world-hardening, not feature harm — the cash-out feedback loop made hard-negative neighbours hotter, and the velocity-dominated model (velocity importance 0.51; new features ~0.015) cannot separate hot neighbours. Retrieval stays geometry-dominated; reported openly, still synthetic-only. High precision at the cost of recall is deliberate (avoid alert fatigue on a minority class). The model is **decision support, not an enforcement decision** — every flagged case requires human review, and none of this validates against real data.

The revised generator keeps fraud-ring geography consistent, saves group IDs, and uses the same observable evening-window feature as serving. Its target is a synthetic cash-out event, **not automatically fraudulent cash-out**. Group-disjoint evaluation still measures simulator classification, not real-world location/time effectiveness.

Serving retrieval is handled by the separate **A2.1 pointwise ranker** (`backend/model/ranker.pkl`, 9 ATM-varying features) in front of the row ensemble: synthetic holdout Hit@1 69.23% / Hit@3 90.68% / Hit@5 95.80%, mean rank 1.68, MRR 0.807 (`ranker_report.json`, 429 holdout cases, 571 training cases). This is synthetic retrieval only and is reported separately from the row-ensemble candidate Hit@K and the 14-city-slice numbers above — the three are not interchangeable. The row ensemble still drives case risk and alerts.

To explicitly regenerate and retrain (these commands replace generated datasets/model artifacts; back up anything you want to retain):

```bash
cd backend
python generate_data.py
python train_model.py
python revalidate_model.py
```

Training saves empirical SHAP background and pre-fit split/artifact provenance. Revalidation refuses mismatched artifacts or datasets. Regeneration commands were run 2026-10-10 (data, weights, metadata, validation report all committed); library versions are recorded in metadata.

Actual next-ATM Hit@K, geographic error, and future-window coverage need case-grouped candidates, prediction-time cutoffs, and observed future outcomes. Authorised data, investigator feedback, and separate validation would be required before operational use.

---

## Local validation and remaining limits

- Full isolated backend suite: **299 passed, 2 skipped** (run `python -m pytest tests/` for the current total; fresh Windows CPython 3.13 installs from `backend/requirements.txt` pass the same suite).
- Fresh dependency installation, `pip check`, SHAP import, and bundled estimator loading passed. Windows/Linux wheel resolution passed; Linux runtime was not exercised locally.
- Frontend: **96 unit tests passed** (run `npm test` for the current total), lint and production build passed; **32 browser tests passed, 1 skipped** (Postgres integration skip), including an isolated real-FastAPI-handler investigation flow.
- Real-handler browser integration uses TestClient transport and a temporary database; it is not a deployed HTTP/WebSocket/TLS test. No SMS/email/webhook delivery occurred.
- Skips: Windows symlink privilege and unconfigured PostgreSQL/PostGIS integration. Existing XGBoost pickle-format warnings remain.
- No legacy-data encryption backfill, further retraining beyond the committed 2026-10-10 artifacts, production deployment, real-data validation, or distributed-concurrency guarantee is claimed. Blockchain nodes are local simulations.
- Package transitive dependencies are not fully locked. Re-run the documented checks in your submission environment.

## Data Disclaimer

This prototype uses **only reproducible synthetic demonstration data**. No real or unauthorised banking, financial, crime, or government data is used. Runtime prediction records are stored in `transaction_records` and queried by the prediction engine; they are synthetic fixtures, not operational records. The model and operational simulation have not been validated on real data. The `/real` route means the non-fallback application route, not a claim that its data is real.

---

## License

Security-focused prototype for Smart India Hackathon 2026. Built to demonstrate security controls and evidence-chain integrity; it is not a production deployment.
