# Observational Memory

Record compact, atomic facts from user decisions or execution, with dates and evidence pointers when useful. Keep observations independently meaningful; distinguish explicit user decisions from proposed implementation details and external dependencies. Process interaction history in approximately 10,000-token chunks. When the observation pool approaches 15,000 tokens, consolidate older observations by topic into human-readable Markdown while retaining evidence pointers. Do not use recursive summaries as the sole durable record.
