from __future__ import annotations

import argparse
import json
import sqlite3
from datetime import datetime
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import unquote, urlparse


PROJECT_DIR = Path(__file__).resolve().parent
DB_PATH = PROJECT_DIR / "studenthub.db"

SEED_EVENTS = [
    {
        "id": "ai-workshop",
        "title": "AI Study Workshop",
        "category": "Technology",
        "date": "2026-05-03",
        "time": "14:00",
        "location": "Computer Lab B",
        "organizer": "Computer Science Club",
        "capacity": 80,
        "seats": 24,
        "image": "https://images.unsplash.com/photo-1517048676732-d65bc937f952?auto=format&fit=crop&w=1200&q=85",
        "description": "A practical workshop where students learn how artificial intelligence tools can support research, presentations, and project planning.",
    },
    {
        "id": "career-fair",
        "title": "Spring Career Fair",
        "category": "Career",
        "date": "2026-05-07",
        "time": "10:30",
        "location": "Main Hall",
        "organizer": "Career Center",
        "capacity": 240,
        "seats": 91,
        "image": "https://images.unsplash.com/photo-1551836022-d5d88e9218df?auto=format&fit=crop&w=1200&q=85",
        "description": "Meet company representatives, ask questions about internships, and learn how to prepare a stronger CV.",
    },
    {
        "id": "football-night",
        "title": "Campus Football Night",
        "category": "Sports",
        "date": "2026-05-11",
        "time": "18:00",
        "location": "University Stadium",
        "organizer": "Sports Union",
        "capacity": 120,
        "seats": 36,
        "image": "https://images.unsplash.com/photo-1522778119026-d647f0596c20?auto=format&fit=crop&w=1200&q=85",
        "description": "A friendly evening tournament for students from different departments. Teams can register together or join individually.",
    },
    {
        "id": "design-talk",
        "title": "Design Thinking Talk",
        "category": "Academic",
        "date": "2026-05-15",
        "time": "13:00",
        "location": "Innovation Room",
        "organizer": "Business Faculty",
        "capacity": 70,
        "seats": 18,
        "image": "https://images.unsplash.com/photo-1556761175-b413da4baf72?auto=format&fit=crop&w=1200&q=85",
        "description": "A guest lecture about solving real problems through research, prototyping, testing, and user feedback.",
    },
    {
        "id": "music-social",
        "title": "Open Mic Social",
        "category": "Social",
        "date": "2026-05-19",
        "time": "19:30",
        "location": "Student Cafe",
        "organizer": "Music Club",
        "capacity": 90,
        "seats": 40,
        "image": "https://images.unsplash.com/photo-1506157786151-b8491531f063?auto=format&fit=crop&w=1200&q=85",
        "description": "Students can perform music, poetry, comedy, or short stories in a relaxed evening event.",
    },
    {
        "id": "volunteer-meet",
        "title": "Volunteer Club Meeting",
        "category": "Club",
        "date": "2026-05-23",
        "time": "16:00",
        "location": "Room A204",
        "organizer": "Volunteer Club",
        "capacity": 50,
        "seats": 15,
        "image": "https://images.unsplash.com/photo-1559027615-cd4628902d4a?auto=format&fit=crop&w=1200&q=85",
        "description": "A planning meeting for students interested in community service projects and charity events.",
    },
]


def get_connection() -> sqlite3.Connection:
    connection = sqlite3.connect(DB_PATH)
    connection.row_factory = sqlite3.Row
    return connection


def init_db() -> None:
    with get_connection() as connection:
        connection.executescript(
            """
            CREATE TABLE IF NOT EXISTS events (
              id TEXT PRIMARY KEY,
              title TEXT NOT NULL,
              category TEXT NOT NULL,
              date TEXT NOT NULL,
              time TEXT NOT NULL,
              location TEXT NOT NULL,
              organizer TEXT NOT NULL,
              capacity INTEGER NOT NULL,
              seats INTEGER NOT NULL,
              image TEXT,
              description TEXT NOT NULL,
              created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
            );

            CREATE TABLE IF NOT EXISTS registrations (
              event_id TEXT PRIMARY KEY,
              created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
              FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS profile (
              id INTEGER PRIMARY KEY CHECK (id = 1),
              name TEXT NOT NULL DEFAULT ''
            );
            """
        )
        connection.execute("INSERT OR IGNORE INTO profile (id, name) VALUES (1, '')")
        for event in SEED_EVENTS:
            connection.execute(
                """
                INSERT OR IGNORE INTO events
                (id, title, category, date, time, location, organizer, capacity, seats, image, description)
                VALUES
                (:id, :title, :category, :date, :time, :location, :organizer, :capacity, :seats, :image, :description)
                """,
                event,
            )


def rows_to_dicts(rows: list[sqlite3.Row]) -> list[dict]:
    return [dict(row) for row in rows]


def list_events() -> list[dict]:
    with get_connection() as connection:
        rows = connection.execute(
            "SELECT * FROM events ORDER BY date ASC, time ASC, title ASC"
        ).fetchall()
    return rows_to_dicts(rows)


def find_event(event_id: str) -> dict | None:
    with get_connection() as connection:
        row = connection.execute("SELECT * FROM events WHERE id = ?", (event_id,)).fetchone()
    return dict(row) if row else None


def registered_events() -> list[dict]:
    with get_connection() as connection:
        rows = connection.execute(
            """
            SELECT events.*
            FROM registrations
            JOIN events ON events.id = registrations.event_id
            ORDER BY events.date ASC, events.time ASC, events.title ASC
            """
        ).fetchall()
    return rows_to_dicts(rows)


def validate_event(data: dict) -> dict:
    required_text_fields = ["title", "category", "date", "time", "location", "organizer", "description"]
    cleaned = {field: str(data.get(field, "")).strip() for field in required_text_fields}
    if any(not cleaned[field] for field in required_text_fields):
        raise ValueError("Please fill in all required fields before saving.")

    try:
        capacity = int(data.get("capacity", 0))
    except (TypeError, ValueError) as exc:
        raise ValueError("Capacity must be a number.") from exc

    if capacity < 5:
        raise ValueError("Capacity must be at least 5 students.")

    datetime.strptime(cleaned["date"], "%Y-%m-%d")
    datetime.strptime(cleaned["time"], "%H:%M")

    cleaned["capacity"] = capacity
    cleaned["seats"] = capacity
    cleaned["image"] = str(data.get("image", "")).strip()
    cleaned["id"] = f"custom-{datetime.now().strftime('%Y%m%d%H%M%S%f')}"
    return cleaned


def create_event(data: dict) -> dict:
    event = validate_event(data)
    with get_connection() as connection:
        connection.execute(
            """
            INSERT INTO events
            (id, title, category, date, time, location, organizer, capacity, seats, image, description)
            VALUES
            (:id, :title, :category, :date, :time, :location, :organizer, :capacity, :seats, :image, :description)
            """,
            event,
        )
    created = find_event(event["id"])
    if not created:
        raise ValueError("The event could not be saved.")
    return created


class StudentHubHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(PROJECT_DIR), **kwargs)

    def do_GET(self) -> None:
        path = urlparse(self.path).path

        if path == "/api/events":
            self.send_json({"events": list_events()})
            return

        if path.startswith("/api/events/"):
            event_id = unquote(path.rsplit("/", 1)[-1])
            event = find_event(event_id)
            if not event:
                self.send_json({"error": "Event not found."}, status=404)
                return
            self.send_json({"event": event})
            return

        if path == "/api/registrations":
            self.send_json({"events": registered_events()})
            return

        if path == "/api/profile":
            with get_connection() as connection:
                row = connection.execute("SELECT name FROM profile WHERE id = 1").fetchone()
            self.send_json({"name": row["name"] if row else ""})
            return

        super().do_GET()

    def do_POST(self) -> None:
        path = urlparse(self.path).path

        try:
            data = self.read_json()

            if path == "/api/events":
                self.send_json({"event": create_event(data)}, status=201)
                return

            if path == "/api/registrations":
                event_id = str(data.get("eventId", "")).strip()
                if not find_event(event_id):
                    self.send_json({"error": "Event not found."}, status=404)
                    return

                with get_connection() as connection:
                    exists = connection.execute(
                        "SELECT 1 FROM registrations WHERE event_id = ?", (event_id,)
                    ).fetchone()
                    if exists:
                        connection.execute("DELETE FROM registrations WHERE event_id = ?", (event_id,))
                        registered = False
                    else:
                        connection.execute("INSERT INTO registrations (event_id) VALUES (?)", (event_id,))
                        registered = True

                self.send_json({"registered": registered, "events": registered_events()})
                return

            if path == "/api/profile":
                name = str(data.get("name", "")).strip()[:80]
                with get_connection() as connection:
                    connection.execute("UPDATE profile SET name = ? WHERE id = 1", (name,))
                self.send_json({"name": name})
                return

            self.send_json({"error": "Endpoint not found."}, status=404)
        except ValueError as exc:
            self.send_json({"error": str(exc)}, status=400)
        except json.JSONDecodeError:
            self.send_json({"error": "Invalid JSON."}, status=400)

    def do_DELETE(self) -> None:
        path = urlparse(self.path).path

        if path == "/api/registrations":
            with get_connection() as connection:
                connection.execute("DELETE FROM registrations")
            self.send_json({"events": []})
            return

        self.send_json({"error": "Endpoint not found."}, status=404)

    def read_json(self) -> dict:
        length = int(self.headers.get("Content-Length", 0))
        if length == 0:
            return {}
        raw_body = self.rfile.read(length).decode("utf-8")
        return json.loads(raw_body)

    def send_json(self, data: dict, status: int = 200) -> None:
        body = json.dumps(data).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)


def main() -> None:
    parser = argparse.ArgumentParser(description="Run the Student Event Hub SQLite server.")
    parser.add_argument("--host", default="localhost")
    parser.add_argument("--port", type=int, default=8000)
    parser.add_argument("--init-db", action="store_true")
    args = parser.parse_args()

    init_db()
    if args.init_db:
        print(f"Database ready: {DB_PATH}")
        return

    server = ThreadingHTTPServer((args.host, args.port), StudentHubHandler)
    print(f"Student Event Hub running at http://{args.host}:{args.port}")
    print(f"SQLite database: {DB_PATH}")
    server.serve_forever()


if __name__ == "__main__":
    main()
