# 🧠 Business Decision Copilot

An end-to-end AI-powered Business Decision Copilot integrating Data Ingestion, ML Predictive Modeling, Explainable AI (SHAP), LLM Reasoning (Gemini / Anthropic / OpenAI), and a Rule-based Decision Engine with continuous Feedback Loops.

---

## 🏗️ Architecture (Pattern B)

```
                    ┌──────────────────────────────────┐
                    │       1. DATA INGESTION          │
                    │  CSV | SQL | API | Streaming     │
                    └──────────────┬───────────────────┘
                                   ↓
                    ┌──────────────────────────────────┐
                    │       2. DATA PIPELINE           │
                    │   Clean → Transform → Validate   │
                    └──────────────┬───────────────────┘
                                   ↓
               ┌───────────────────┴──────────────────┐
               ↓                                       ↓
┌──────────────────────────────┐     ┌─────────────────────────────────┐
│         3. ANALYTICS         │     │     4. EXTERNAL CONTEXT (RAG)   │
│     Profit • KPI • ROI       │     │     Policies • Market • News    │
└──────────────┬───────────────┘     └─────────────────┬───────────────┘
               └───────────────┬───────────────────────┘
                               ↓
                ┌──────────────────────────────┐
                │        5. PREDICTION         │
                │  Prophet • XGBoost • LSTM    │
                └──────────────┬───────────────┘
                               ↓
                ┌──────────────────────────────┐
                │      6. EXPLAINABILITY       │
                │     SHAP • LIME • DiCE       │
                └──────────────┬───────────────┘
                               ↓
                ┌──────────────────────────────┐
                │     7. AI COPILOT (LLM)      │
                │ Ask • What-If • Multi-Agent  │
                └──────────────┬───────────────┘
                               ↓
                ┌──────────────────────────────┐
                │      8. DECISION ENGINE      │
                │  Scoring • Rules • Ranking   │
                └──────────────┬───────────────┘
                               ↓
                ┌──────────────────────────────┐
                │      9. ACTION / OUTPUT      │
                │  Reports • Alerts • Webhooks │
                └──────────────┬───────────────┘
                               ↓
                ┌──────────────────────────────┐
                │    10. FEEDBACK LOOP ↺       │
                │  Track Outcomes • Retraining │
                └──────────────────────────────┘
```

---

## 📁 Project Structure

```
project/
├── backend/
│   ├── app/
│   │   ├── api/
│   │   │   └── v1/
│   │   │       ├── endpoints/
│   │   │       │   ├── ingestion.py       # API endpoints for file/stream upload
│   │   │       │   ├── analytics.py       # KPI, ROI, metrics endpoints
│   │   │       │   ├── prediction.py      # Forecasting & ML inference endpoints
│   │   │       │   ├── explainability.py  # SHAP & feature importance endpoints
│   │   │       │   ├── copilot.py         # AI Copilot chat & what-if simulator
│   │   │       │   ├── decision.py        # Decision ranking & recommendations
│   │   │       │   └── feedback.py        # Outcome logging & drift monitoring
│   │   │       └── api.py                 # Central v1 router
│   │   ├── core/
│   │   │   ├── config.py                  # Environment settings & configs
│   │   │   └── logger.py                  # Structured logging
│   │   ├── modules/
│   │   │   ├── ingestion/                 # Layer 1: Data Ingestion
│   │   │   │   ├── file_loader.py
│   │   │   │   ├── db_connector.py
│   │   │   │   └── api_fetcher.py
│   │   │   ├── pipeline/                  # Layer 2: Data Pipeline & Cleaning
│   │   │   │   ├── cleaner.py
│   │   │   │   ├── transformer.py
│   │   │   │   └── validator.py
│   │   │   ├── analytics/                 # Layer 3: Analytics Engine
│   │   │   │   ├── kpi_calculator.py
│   │   │   │   ├── profit_margin.py
│   │   │   │   └── variance_analyzer.py
│   │   │   ├── rag_context/               # Layer 4: External Context & RAG
│   │   │   │   ├── document_loader.py
│   │   │   │   ├── vector_store.py
│   │   │   │   └── market_news.py
│   │   │   ├── prediction/                # Layer 5: ML Models
│   │   │   │   ├── forecaster_prophet.py
│   │   │   │   ├── forecaster_xgboost.py
│   │   │   │   ├── anomaly_detector.py
│   │   │   │   └── model_trainer.py
│   │   │   ├── explainability/            # Layer 6: Explainable AI
│   │   │   │   ├── shap_explainer.py
│   │   │   │   └── nlg_narrative.py
│   │   │   ├── copilot/                   # Layer 7: AI Copilot
│   │   │   │   ├── agent.py
│   │   │   │   ├── prompts.py
│   │   │   │   ├── what_if_simulator.py
│   │   │   │   └── tools.py
│   │   │   ├── decision_engine/           # Layer 8: Decision Engine
│   │   │   │   ├── scoring_matrix.py
│   │   │   │   ├── rule_evaluator.py
│   │   │   │   └── ranker.py
│   │   │   ├── action_output/             # Layer 9: Action & Output
│   │   │   │   ├── report_generator.py
│   │   │   │   ├── alert_dispatcher.py
│   │   │   │   └── webhook_emitter.py
│   │   │   └── feedback_loop/             # Layer 10: Feedback Loop
│   │   │       ├── outcome_tracker.py
│   │   │       ├── drift_monitor.py
│   │   │       └── retrain_trigger.py
│   │   ├── schemas/
│   │   │   ├── copilot.py
│   │   │   ├── decision.py
│   │   │   ├── analytics.py
│   │   │   └── prediction.py
│   │   └── main.py                        # FastAPI entrypoint
│   ├── data/
│   │   ├── raw/
│   │   ├── processed/
│   │   └── models/
│   ├── tests/
│   ├── requirements.txt
│   └── Dockerfile
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── analytics/                 # KPI stats cards, trend graphs
│   │   │   ├── copilot/                   # Chat UI, prompt suggestions, what-if sliders
│   │   │   ├── decisions/                 # Option comparisons, decision cards
│   │   │   ├── explainability/            # SHAP charts, factor drivers
│   │   │   ├── ingestion/                 # File drag & drop, data upload modal
│   │   │   └── layout/                    # Header, Navigation sidebar
│   │   ├── pages/
│   │   │   ├── Dashboard.jsx
│   │   │   ├── CopilotPage.jsx
│   │   │   ├── ScenarioSimulator.jsx
│   │   │   └── DecisionsArchive.jsx
│   │   ├── services/
│   │   │   └── api.js                     # REST API client
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── package.json
│   └── vite.config.js
├── .env.example
└── docker-compose.yml
```
