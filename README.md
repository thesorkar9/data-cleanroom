# Data Cleanroom

Data Cleanroom is a static web app for cleaning messy CSV files directly in the browser.

It is designed for a common real-world problem: you export a spreadsheet from a CRM, form tool, or vendor system, and the data is technically valid but still awkward to use.

This tool helps with the first pass of cleanup:

- trim whitespace
- remove blank rows
- deduplicate records
- standardize selected columns
- sort and inspect columns
- export cleaned CSV or JSON

Everything runs locally in the browser. Nothing is uploaded.

## Why This Repo Is Strong For A Portfolio

This project shows a different side of engineering than a CLI tool:

- product-oriented UX
- responsive frontend implementation
- client-side data parsing
- local-first persistence
- clean, reusable JavaScript state management
- a useful tool that can be deployed as a static site

## Features

- Drag-free file import through the browser file picker
- Paste raw CSV text directly into the app
- Dataset quality score with completeness and duplicate tracking
- Column profiling with type hints, fill rate, and unique counts
- One-click cleanup actions
- Inline column renaming
- Searchable preview table with pagination
- Export as CSV or JSON
- Session persistence with `localStorage`

## Quick Start

Open `index.html` in a browser.

If you want a local server:

```bash
python -m http.server 8000
```

Then open `http://localhost:8000`.

## Controls

- `Load Sample Data`: boot the app with a realistic messy CRM export
- `Import CSV`: choose a local `.csv` file
- `Paste CSV`: paste data from a spreadsheet or export
- `Smart Clean`: trim, remove blank rows, and deduplicate by full row
- `Normalize Selected`: title-case the currently selected column
- `Lowercase Selected`: lowercase emails, tags, or other text fields
- `Sort Selected`: toggle ascending and descending sort for the active column
- `Reset Dataset`: restore the original imported data

## Export

- `Export CSV` downloads the cleaned table as a CSV file
- `Export JSON` downloads the same data as JSON objects

## Deploy

This repo is static and works well with GitHub Pages.

## Roadmap

- column-specific filtering rules
- undo stack with checkpoints
- merge columns and split columns
- saved transformation recipes
