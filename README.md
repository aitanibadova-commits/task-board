# ✅ Task Board

A minimal kanban board that lives entirely in your browser. No account, no server.

**Live:** https://aitanibadova-commits.github.io/task-board/

![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?logo=javascript&logoColor=black)
![No dependencies](https://img.shields.io/badge/dependencies-0-brightgreen)

## Features

- Three columns: **To do → In progress → Done**
- Drag and drop between columns and to reorder (plus ‹ › buttons for touch screens)
- Priorities (low / medium / high) with colored markers
- Due dates; overdue tasks are highlighted
- Click a title to edit it in place
- Instant search
- Export and import as JSON
- Saved automatically in `localStorage`
- Dark mode follows the system

## Run locally

```bash
python3 -m http.server 8000
# open http://localhost:8000
```

## Structure

```
index.html   markup and the card template
style.css    layout, themes
app.js       state, rendering, drag and drop, import/export
```

State is a single array of tasks:

```json
{ "id": "lx2k9a1b3c", "title": "Write README", "priority": "high", "status": "doing", "due": "2026-12-15" }
```

Every change updates the array, saves it and re-renders the board, so the UI always matches the data.

## License

MIT
