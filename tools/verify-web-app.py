#!/usr/bin/env python3
"""Launch a JVM or native command, drive the page twice and verify teardown."""
import argparse
import os
import re
import signal
import socket
import subprocess
import tempfile
import time
from pathlib import Path


def verify(log_path, command, browser_check, shutdown_marker="Guice Context shutdown completed"):
    env = dict(os.environ, HTTP_HOST="127.0.0.1", HTTP_PORT="0", HTTP_ENABLED="true", HTTPS_ENABLED="false")
    with tempfile.TemporaryDirectory() as scratch, log_path.open("w") as log:
        process = subprocess.Popen(command, cwd=scratch, env=env, stdout=log, stderr=subprocess.STDOUT,
                                   start_new_session=True)
        try:
            deadline = time.monotonic() + 45
            while time.monotonic() < deadline and process.poll() is None:
                match = re.search(r"started successfully on port (\d+)", log_path.read_text())
                if match:
                    port = int(match[1])
                    break
                time.sleep(0.1)
            else:
                raise RuntimeError(f"Listener failed to start. See {log_path}")
            subprocess.run(["node", browser_check, f"http://127.0.0.1:{port}"],
                           timeout=45, check=True)
        finally:
            if process.poll() is None:
                os.killpg(process.pid, signal.SIGTERM)
            try:
                process.wait(timeout=15)
            except subprocess.TimeoutExpired:
                os.killpg(process.pid, signal.SIGKILL)
                process.wait()
                raise
        deadline = time.monotonic() + 10
        while time.monotonic() < deadline:
            with socket.socket() as probe:
                probe.settimeout(1)
                closed = probe.connect_ex(("127.0.0.1", port)) != 0
            if closed and shutdown_marker in log_path.read_text():
                break
            time.sleep(0.1)
        else:
            raise RuntimeError(f"Listener or application shutdown incomplete on {port}. See {log_path}")
    print(f"Process exited and loopback listener on {port} closed.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--shutdown-marker", default="Guice Context shutdown completed")
    parser.add_argument("browser_check", type=Path)
    parser.add_argument("log_path", type=Path)
    parser.add_argument("command", nargs=argparse.REMAINDER)
    args = parser.parse_args()
    verify(args.log_path.resolve(), args.command, args.browser_check.resolve(), args.shutdown_marker)
