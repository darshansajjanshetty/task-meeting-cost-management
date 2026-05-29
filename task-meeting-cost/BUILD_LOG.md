# Build Log — Meeting Cost Calculator

Decisions made (documented):

- What counts as "too expensive": total meeting cost >= $1000.
- "Maybe": total cost between $500 and $999.99; "Worth it": < $500.
- Part-time person handling: treat `hourlyRate` as their effective rate; no separate FTE logic.
- Currency & timezone: assume USD; ignore timezone for cost calculations.
- Agenda judgment: simple keyword heuristic. Positive keywords (decision, approve, critical, deadline) make meetings more valuable. Negative keywords (status update, demo, sync) make meetings less valuable.
- Recommendation algorithm: compute totalCost = sum(hourlyRate \* minutes/60). Then map to levels, then adjust by agenda keywords as described.
- Persistence: saved to MongoDB with fields: agenda, minutes, participants, totalCost, recommendation, timestamps.

Notes:

- Thresholds chosen for demo purposes. In a real product these should be configurable.
- UI is intentionally minimal and single-page.
