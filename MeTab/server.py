
"""
MeTab Local Preview Server
Version: 2.1.0
"""

import json
import os
import secrets
import threading
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
from urllib.parse import urlparse


ROOT = Path(__file__).resolve().parent
HOST = "127.0.0.1"
PORT = 38473

PID_FILE = ROOT / ".metab_server.json"
LOG_FILE = ROOT / ".metab_server.log"

TOKEN = secrets.token_urlsafe(32)


class MeTabHandler(SimpleHTTPRequestHandler):

    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def log_message(self, format, *args):
        """写入日志文件，不显示命令窗口。"""

        with open(LOG_FILE, "a", encoding="utf-8") as log:
            log.write(
                f"{self.log_date_time_string()} "
                f"{format % args}\n"
            )

    def end_headers(self):
        """禁用浏览器缓存。"""

        self.send_header(
            "Cache-Control",
            "no-store, no-cache, must-revalidate, max-age=0"
        )
        self.send_header("Pragma", "no-cache")
        self.send_header("Expires", "0")

        super().end_headers()

    def do_GET(self):
        """处理健康检查请求。"""

        path = urlparse(self.path)

        if path.path == "/__metab_health__":
            body = json.dumps({
                "service": "MeTab",
                "version": "2.1.0",
                "pid": os.getpid(),
                "token": TOKEN,
                "port": PORT
            }, ensure_ascii=False).encode("utf-8")

            self.send_response(200)
            self.send_header(
                "Content-Type",
                "application/json; charset=utf-8"
            )
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
            return

        super().do_GET()

    def do_POST(self):
        """处理经过 Token 验证的关闭请求。"""

        if urlparse(self.path).path != "/__metab_shutdown__":
            self.send_error(404)
            return

        try:
            length = int(self.headers.get("Content-Length", "0"))

            if length <= 0 or length > 1024:
                self.send_error(413)
                return

            data = json.loads(
                self.rfile.read(length).decode("utf-8")
            )

        except (ValueError, UnicodeDecodeError, json.JSONDecodeError):
            self.send_error(400)
            return

        if not isinstance(data, dict):
            self.send_error(400)
            return

        if not secrets.compare_digest(
            str(data.get("token", "")), TOKEN
        ):
            self.send_error(403)
            return

        body = b"MeTab server shutting down."

        self.send_response(200)
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

        # 在独立线程关闭，避免请求线程死锁
        threading.Thread(
            target=self.server.shutdown,
            daemon=True
        ).start()


def main():
    server = ThreadingHTTPServer(
        (HOST, PORT),
        MeTabHandler
    )

    server.daemon_threads = True

    metadata = {
        "service": "MeTab",
        "version": "2.1.0",
        "pid": os.getpid(),
        "token": TOKEN,
        "port": PORT
    }

    try:
        # 原子写入服务器状态文件
        temp_file = PID_FILE.with_suffix(".tmp")

        temp_file.write_text(
            json.dumps(metadata, ensure_ascii=False, indent=2),
            encoding="utf-8"
        )

        os.replace(temp_file, PID_FILE)

        # 只有成功绑定端口后才输出启动信息
        print(
            f"MeTab server started: http://localhost:{PORT}/",
            flush=True
        )

        server.serve_forever()

    finally:
        server.server_close()

        # 只删除属于当前服务器的状态文件
        try:
            current = json.loads(
                PID_FILE.read_text(encoding="utf-8")
            )

            if current.get("token") == TOKEN:
                PID_FILE.unlink(missing_ok=True)

        except (OSError, ValueError):
            pass


if __name__ == "__main__":
    main()
