# Project Overview — Pushkara Mitra

**Tagline:** Every Pilgrim. Every Language. One Assistant.

## Problem Statement

Godavari Pushkaralu draws millions of pilgrims from across India speaking Telugu, Hindi, Tamil, Kannada, Marathi, Odia, English, and other regional languages. During high-footfall festival periods, pilgrims frequently struggle to find trustworthy, timely answers about:

- Ghat locations and access routes
- Public transportation and parking zones
- Drinking water, sanitation (toilets), food stalls, and medical aid
- Emergency contacts and helpdesk locations

Language barriers, fragmented information sources, and overloaded volunteers make it difficult for visitors—especially elderly or non-local pilgrims—to get reliable guidance quickly.

## Objective

Build **Pushkara Mitra**, a multilingual, voice-enabled pilgrim assistance platform that delivers verified information in the pilgrim's preferred language, with graceful fallback to a human helpdesk whenever verified information is unavailable.

## Core Principles

1. **Zero Hallucination on Factual Event Data:** Never fabricate official 2027 schedules, ghat capacities, routes, or emergency numbers.
2. **Clear Demo Labeling:** All sample entries used during hackathon development are explicitly marked `DEMO DATA`.
3. **Human Helpdesk Escalation:** Unmatched or uncertain queries trigger a structured escalation offer to create a helpdesk ticket.
4. **Resilient Modular Architecture:** External AI, speech, database, WhatsApp, and telephony services run with safe local/mock fallbacks when API keys are unconfigured.

## Target Capabilities

- Multilingual text chat & voice Q&A
- Language selection (and future auto-detection)
- Verified FAQ retrieval engine
- Emergency directory page (awaiting official 2027 verified contacts)
- Helpdesk ticket creation & admin management dashboard
- Optional WhatsApp Sandbox and IVR/telephony integration
