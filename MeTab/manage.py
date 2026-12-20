
"""
MeTab Local Server Manager
Version: 2.1.0
"""

import json
import os
import subprocess
import sys
import time
import urllib.request
import urllib.error
import webbrowser
from pathlib import Path


ROOT = Path(__file__).resolve().parent
SERVER = ROOT / "server.py"

HOST = "127.0.0.1"
PORT = 38473

HEALTH_URL = f"http://{HOST}:{PORT}/__metab_health__"
SITE_URL = f"http://localhost:{PORT}/"

PID_FILE = ROOT / ".metab_server.json"
LOG_FILE = ROOT / ".metab_server.log"


def check_server():
    """检查端口服务，并验证是否为 MeTab。"""

    try:
        with urllib.request.urlopen(
            HEALTH_URL, timeout=2
        ) as response:
            data = json.loads(response.read().decode("utf-8"))

        if data.get("service") == "MeTab" and data.get("token"):
            return data

        return None

    except (OSError, ValueError, urllib.error.URLError):
        return None


def port_is_occupied():
    """判断端口是否已经有服务监听。"""

    import socket

    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as sock:
        return sock.connect_ex((HOST, PORT)) == 0


def start_server():
    """独立启动服务器，不依赖管理窗口。"""

    if not SERVER.is_file():
        print("[ERROR] 找不到 server.py")
        return False

    creation_flags = 0

    if os.name == "nt":
        creation_flags = (
            subprocess.CREATE_NEW_PROCESS_GROUP
            | subprocess.DETACHED_PROCESS
            | subprocess.CREATE_NO_WINDOW
        )

    with open(LOG_FILE, "a", encoding="utf-8") as log:
        subprocess.Popen(
            [sys.executable, "-u", str(SERVER)],
            cwd=str(ROOT),
            stdin=subprocess.DEVNULL,
            stdout=log,
            stderr=subprocess.STDOUT,
            creationflags=creation_flags
        )

    # 等待服务器就绪
    for _ in range(15):
        time.sleep(1)

        data = check_server()

        if data:
            return True

    return False


def stop_server(data):
    """通过身份令牌安全关闭服务器。"""

    request = urllib.request.Request(
        f"http://{HOST}:{PORT}/__metab_shutdown__",
        data=json.dumps({
            "token": data["token"]
        }).encode("utf-8"),
        headers={
            "Content-Type": "application/json"
        },
        method="POST"
    )

    try:
        with urllib.request.urlopen(
            request, timeout=3
        ) as response:
            return response.status == 200
    except OSError:
        return False


def main():
    print("=" * 44)
    print("          MeTab 本地预览")
    print("=" * 44)
    print()

    data = check_server()

    if data:
        print("[INFO] 已识别正在运行的 MeTab 服务器。")

    elif port_is_occupied():
        print(f"[ERROR] {PORT} 端口被其他服务占用。")
        print("[INFO] 为避免误关闭其他程序，本程序不会操作该进程。")
        input("\n按回车退出...")
        return

    else:
        print("[INFO] 正在启动 MeTab 服务器...")

        if not start_server():
            print("[ERROR] 服务器启动失败。")
            print(f"[INFO] 请检查日志：{LOG_FILE}")
            input("\n按回车退出...")
            return

        data = check_server()

        if not data:
            print("[ERROR] 无法验证服务器身份。")
            input("\n按回车退出...")
            return

        print("[SUCCESS] 服务器启动成功。")

    print()
    print(f"[URL] {SITE_URL}")
    print()
    print("服务器将在后台持续运行。")
    print("关闭本窗口不会关闭服务器。")
    print()
    print("输入 STOP：关闭服务器")
    print("输入 EXIT：仅关闭管理窗口")
    print("=" * 44)

    webbrowser.open(SITE_URL)

    while True:
        command = input("\n请输入指令：").strip().upper()

        if command == "STOP":
            print()
            print("即将关闭 MeTab 本地服务器。")
            confirm = input("确认关闭？请输入 YES：").strip().upper()

            if confirm != "YES":
                print("[CANCEL] 已取消，服务器继续运行。")
                continue

            # 关闭前再次验证身份
            current = check_server()

            if not current or current["token"] != data["token"]:
                print("[ERROR] 服务器身份验证失败，未执行关闭。")
                break

            if stop_server(data):
                print("[SUCCESS] 关闭指令已发送。")

                for _ in range(5):
                    time.sleep(1)
                    if not check_server():
                        break

                if not check_server():
                    print("[SUCCESS] MeTab 服务器已关闭。")
                else:
                    print("[WARNING] 服务器尚未确认停止。")
            else:
                print("[ERROR] 关闭请求失败。")

            break

        elif command == "EXIT":
            print("[INFO] 管理窗口已退出，服务器继续运行。")
            break

        else:
            print("[INFO] 无效指令，服务器保持运行。")


if __name__ == "__main__":
    try:
        main()
    except KeyboardInterrupt:
        print("\n[INFO] 管理窗口退出，服务器不会受到影响。")
