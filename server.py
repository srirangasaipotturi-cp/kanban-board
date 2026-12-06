"""Lightweight JSON-backed backend and static file server for TaskFlow Kanban Board."""

from __future__ import annotations

import json
import socket
import threading
import uuid
from http import HTTPStatus
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from typing import Any
from urllib.parse import urlparse

BASE_DIR = Path(__file__).resolve().parent
DATA_FILE = BASE_DIR / "tasks.json"
VALID_PRIORITIES = {"low", "medium", "high"}
VALID_STATUSES = {"todo", "in-progress", "done"}

DEFAULT_TASKS = [
    {
        "id": "task-1",
        "title": "Complete project documentation",
        "priority": "high",
        "dueDate": "2026-12-10",
        "status": "todo",
    },
    {
        "id": "task-2",
        "title": "Design homepage layout",
        "priority": "medium",
        "dueDate": "2026-12-12",
        "status": "todo",
    },
    {
        "id": "task-3",
        "title": "Research competitors",
        "priority": "low",
        "dueDate": "2026-12-15",
        "status": "todo",
    },
    {
        "id": "task-4",
        "title": "Build navigation bar",
        "priority": "high",
        "dueDate": "2026-12-08",
        "status": "in-progress",
    },
    {
        "id": "task-5",
        "title": "Create responsive components",
        "priority": "medium",
        "dueDate": "2026-12-14",
        "status": "in-progress",
    },
    {
        "id": "task-6",
        "title": "Set up project repository",
        "priority": "low",
        "dueDate": "2026-12-03",
        "status": "done",
    },
]

_DATA_LOCK = threading.Lock()


def ensure_data_file() -> None:
    """Create tasks.json with initial sample tasks if it does not exist."""
    if not DATA_FILE.exists():
        DATA_FILE.write_text(json.dumps(DEFAULT_TASKS, indent=2), encoding="utf-8")


def read_tasks() -> list[dict[str, Any]]:
    """Read all tasks safely from tasks.json."""
    with _DATA_LOCK:
        ensure_data_file()
        try:
            data = json.loads(DATA_FILE.read_text(encoding="utf-8"))
            return data if isinstance(data, list) else []
        except json.JSONDecodeError:
            return []


def write_tasks(tasks: list[dict[str, Any]]) -> None:
    """Persist tasks safely to tasks.json."""
    with _DATA_LOCK:
        DATA_FILE.write_text(json.dumps(tasks, indent=2), encoding="utf-8")


class DualStackServer(ThreadingHTTPServer):
    """HTTP server that listens on both IPv6 (::) and IPv4 (0.0.0.0) when supported."""

    address_family = socket.AF_INET6

    def server_bind(self) -> None:
        self.socket.setsockopt(socket.IPPROTO_IPV6, socket.IPV6_V6ONLY, 0)
        super().server_bind()


class KanbanHandler(SimpleHTTPRequestHandler):
    """Serves static frontend assets and /api/tasks JSON REST endpoints."""

    def __init__(self, *args: Any, **kwargs: Any) -> None:
        super().__init__(*args, directory=str(BASE_DIR), **kwargs)

    def end_headers(self) -> None:
        if self.path.startswith("/api/"):
            self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def _send_json(self, status: int, payload: Any) -> None:
        body = json.dumps(payload).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def _read_json_body(self) -> dict[str, Any] | None:
        try:
            content_length = int(self.headers.get("Content-Length", "0"))
        except ValueError:
            return None
        if content_length <= 0 or content_length > 65536:
            return None
        raw = self.rfile.read(content_length)
        try:
            data = json.loads(raw.decode("utf-8"))
            return data if isinstance(data, dict) else None
        except (UnicodeDecodeError, json.JSONDecodeError):
            return None

    def do_GET(self) -> None:
        path = urlparse(self.path).path
        if path == "/api/health":
            self._send_json(HTTPStatus.OK, {"status": "ok"})
            return
        if path == "/api/tasks":
            self._send_json(HTTPStatus.OK, {"tasks": read_tasks()})
            return
        if path == "/tasks.json":
            self._send_json(HTTPStatus.FORBIDDEN, {"error": "Direct access disabled"})
            return
        super().do_GET()

    def do_POST(self) -> None:
        path = urlparse(self.path).path
        if path != "/api/tasks":
            self._send_json(HTTPStatus.NOT_FOUND, {"error": "Endpoint not found"})
            return

        payload = self._read_json_body()
        if payload is None:
            self._send_json(HTTPStatus.BAD_REQUEST, {"error": "Invalid JSON body"})
            return

        title = str(payload.get("title", "")).strip()
        if not title or len(title) > 160:
            self._send_json(
                HTTPStatus.BAD_REQUEST,
                {"error": "Task title is required (1-160 characters)."},
            )
            return

        priority = str(payload.get("priority", "medium")).lower()
        if priority not in VALID_PRIORITIES:
            priority = "medium"

        status = str(payload.get("status", "todo")).lower()
        if status not in VALID_STATUSES:
            status = "todo"

        due_date = str(payload.get("dueDate", "")).strip()[:20]

        new_task = {
            "id": f"task-{uuid.uuid4().hex[:8]}",
            "title": title,
            "priority": priority,
            "dueDate": due_date,
            "status": status,
        }

        tasks = read_tasks()
        tasks.append(new_task)
        write_tasks(tasks)
        self._send_json(HTTPStatus.CREATED, {"task": new_task})

    def do_PATCH(self) -> None:
        path = urlparse(self.path).path
        if not path.startswith("/api/tasks/"):
            self._send_json(HTTPStatus.NOT_FOUND, {"error": "Endpoint not found"})
            return

        task_id = path.removeprefix("/api/tasks/").strip("/")
        payload = self._read_json_body()
        if not task_id or payload is None:
            self._send_json(HTTPStatus.BAD_REQUEST, {"error": "Invalid request"})
            return

        tasks = read_tasks()
        updated_task = None
        for task in tasks:
            if task.get("id") == task_id:
                if "title" in payload:
                    title = str(payload["title"]).strip()
                    if not title or len(title) > 160:
                        self._send_json(
                            HTTPStatus.BAD_REQUEST,
                            {"error": "Task title must be 1-160 characters."},
                        )
                        return
                    task["title"] = title
                if "priority" in payload:
                    priority = str(payload["priority"]).lower()
                    if priority in VALID_PRIORITIES:
                        task["priority"] = priority
                if "status" in payload:
                    status = str(payload["status"]).lower()
                    if status in VALID_STATUSES:
                        task["status"] = status
                if "dueDate" in payload:
                    task["dueDate"] = str(payload["dueDate"]).strip()[:20]
                updated_task = task
                break

        if updated_task is None:
            self._send_json(HTTPStatus.NOT_FOUND, {"error": "Task not found"})
            return

        write_tasks(tasks)
        self._send_json(HTTPStatus.OK, {"task": updated_task})

    def do_DELETE(self) -> None:
        path = urlparse(self.path).path
        if not path.startswith("/api/tasks/"):
            self._send_json(HTTPStatus.NOT_FOUND, {"error": "Endpoint not found"})
            return

        task_id = path.removeprefix("/api/tasks/").strip("/")
        tasks = read_tasks()
        remaining = [t for t in tasks if t.get("id") != task_id]
        if len(remaining) == len(tasks):
            self._send_json(HTTPStatus.NOT_FOUND, {"error": "Task not found"})
            return

        write_tasks(remaining)
        self._send_json(HTTPStatus.OK, {"deleted": task_id})


def run(port: int = 8080) -> None:
    """Start the TaskFlow Kanban Board server."""
    ensure_data_file()
    try:
        server = DualStackServer(("::", port), KanbanHandler)
    except OSError:
        server = ThreadingHTTPServer(("0.0.0.0", port), KanbanHandler)

    print(f"TaskFlow Kanban server running at http://localhost:{port}")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nShutting down server...")
        server.server_close()


if __name__ == "__main__":
    run(8080)
