# Livebook — 3-Minute Pitch Plan
*Updated after full script & demo development*

---

## Structure

| Phase | Time | Format | Notes |
|---|---|---|---|
| Hook | 0:00–0:25 | Spoken | Concrete scenario (Sarah), not abstract problem |
| Demo video | 0:25–1:55 | Silent screen recording | 4 scenes, subtitled |
| Why we win | 2:00–2:45 | Spoken | Memory vs. search engine framing |
| Business reality | 2:45–2:55 | Spoken | One number, one sentence |
| Closing | 2:55–3:00 | Spoken | Single line, 1-sec pause before |

---

## Demo Video — 90 Seconds (4 Scenes)

| Scene | Duration | What to show | Judging criterion hit |
|---|---|---|---|
| 1 · Ingestion | 0–20 sec | Upload Word doc → AI extracts clause structure → lawyer corrects one field → approves | Technical Innovation |
| 2 · Business chat | 20–50 sec | "Do I need to escalate the penalty clause?" → full answer with clause ref, reason, action + source citation | All 4 criteria simultaneously |
| 3 · Evolve | 50–75 sec | Pattern card: "3 of 5 NDAs accepted 3%" → click Evidence → Accept → version increments v1.0→v1.1 | Technical Innovation + Business Case |
| 4 · Scale proof | 75–90 sec | Upload second playbook (different type) → same schema, no rebuild | Business Case + UX |

**Critical:** Scene 2 chat response must be fully readable on screen — clause reference, reason, escalation call. That's the money shot.

---

## Script

### Hook (0:00–0:25)
*Concrete human scenario. Not "Siemens negotiates hundreds of NDAs." That's what 10 other teams will say.*

> "Sarah is Head of Procurement at Siemens.
> She has a call in ten minutes.
> The counterparty just sent a revised NDA — penalty clause changed.
> She opens SharePoint. Finds the playbook. Scrolls. Ctrl+F. Reads.
> Seven minutes later — she still doesn't know if she needs to escalate.
>
> The answer was always in the playbook. It just wasn't reachable.
> **We built Livebook. The playbook that talks back.**"

---

### [Demo video plays — 0:25–1:55]
*Silent. Subtitles only. Let the product speak.*

---

### Why we win (2:00–2:45)
*One contrast, not a feature list.*

> "Every team here today made the playbook searchable.
> We made it self-aware.
>
> A searchable playbook answers questions.
> A self-aware playbook learns from the answers it gives.
>
> Every negotiation Siemens runs gets forwarded into Livebook.
> The system detects patterns. Proposes updates. The lawyer approves — or rejects.
> Nothing changes without a human sign-off.
>
> After one year: your playbook reflects how Siemens actually negotiates —
> not how someone thought you'd negotiate when the doc was last updated.
>
> That's the compounding advantage. That's what *living* actually means."

---

### Business reality (2:45–2:55)

> "Siemens Legal handles thousands of contracts per year.
> If Livebook cuts playbook lookup time from eight minutes to thirty seconds —
> that's hours recovered per lawyer, per week.
> And it scales to every contract type without rebuilding anything."

---

### Closing (2:55–3:00)
*1-second pause before this line. Say it slowly.*

> *"Most tools solve the negotiation.*
> *We solve the decay."*

---

## Win Strategy by Judging Criterion

| Criterion | % | How we win it |
|---|---|---|
| Pitch / Presentation / Teamwork | 30% | Sarah scenario lands in first 15 sec. Closing line is the only one in the room judges will remember. Demo is silent — no nervous talking over it. |
| Technical Innovation | 30% | Structured JSON schema visible in lawyer view. Confidence badges. Version-controlled playbook updates with audit trail. Legal Data Analytics API for case law. Show it works on a second playbook. |
| Business Case | 20% | "8 minutes → 30 seconds" is a concrete ROI claim. Evolve card shows "3 of 5 NDAs" — that's evidence-based, not gut feel. Scales to all contract types = massive addressable value. |
| UX / Usability | 20% | Two distinct interfaces (Lawyer vs. Business User) explicitly from the brief — most teams will miss this. Clean tab switch proves it in 2 seconds. |

---

## Red Lines for the Pitch

- **Never** say "AI-powered" without showing the mechanism. Show the clause JSON, show the confidence badge.
- **Never** describe the Evolve feature — show it. The pattern card is self-explanatory.
- **Never** let the demo segment exceed 95 seconds. Cut if needed.
- **Always** let the closing line land in silence.

---

## Production Files

| File | Purpose |
|---|---|
| `Livebook_Pitch_Script_Voiceover.md` | Full spoken script for AI voice recording (ElevenLabs) |
| `Livebook_Screen_Recording_Script.md` | Second-by-second UI actions for screen recording |
| `Livebook_Video_Editor_Sync_Guide.md` | Track layout + export settings for DaVinci/CapCut/Premiere |
