# Financial Configurator

A standalone, local-first financial scenario planner adapted from the source HTML in Downloads. Choose recurring and one-time expenses, adjust the savings rate, and compare required take-home income with the built-in income benchmarks.

## Run

Open `index.html` in a browser. It has no build step or runtime dependencies.

## Privacy

The planner runs entirely in your browser. It does not send inputs to a server or save them to browser storage. Fonts use the system defaults, so loading the page does not make requests to Google Fonts. The scenario labels and amounts are stored in this repository's source; keep this repository private.

## Calculation

- Required take-home for Year 1 = (12 × monthly expenses + one-time expenses) ÷ (1 − savings rate).
- Steady-state required take-home = (12 × monthly expenses) ÷ (1 − savings rate).

The estimates are scenario-planning inputs, not financial advice.
