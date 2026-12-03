"""Exercise one packaged gallery launcher and its two entitled browser components."""
import argparse
import json
import os
from pathlib import Path
import re
import selectors
import socket
import subprocess
import time

from playwright.sync_api import sync_playwright


def verify(command, settings):
    environment = dict(os.environ, HTTP_ENABLED="false", HTTPS_ENABLED="false")
    for line in settings.read_text(encoding="utf-8-sig").splitlines():
        variable, separator, value = line.partition("=")
        if separator and variable in ("WEB_AWESOME_PRO_KIT", "FONT_AWESOME_PRO_KIT"):
            if len(value) > 1 and value[0] == value[-1] and value[0] in ("'", '"'):
                value = value[1:-1]
            environment[variable] = value
    with subprocess.Popen(command, env=environment, stdout=subprocess.PIPE) as server:
        try:
            with selectors.DefaultSelector() as events:
                events.register(server.stdout, selectors.EVENT_READ)
                deadline = time.monotonic() + 35
                pending = b""
                while True:
                    remaining = deadline - time.monotonic()
                    if remaining <= 0 or not events.select(remaining):
                        raise RuntimeError("Gallery failed to start within 35 seconds")
                    chunk = os.read(server.stdout.fileno(), 8192)
                    if not chunk:
                        raise RuntimeError(f"Gallery exited before advertising its port (exit {server.wait()})")
                    lines = (pending + chunk).split(b"\n")
                    pending = lines.pop()
                    for line in lines:
                        match = re.fullmatch(rb"Gallery (http://localhost:(\d+))\r?", line)
                        if match:
                            url = match[1].decode("ascii")
                            port = int(match[2])
                            break
                    else:
                        continue
                    break
            with sync_playwright() as playwright, playwright.chromium.launch() as browser:
                page = browser.new_page()
                page.set_default_timeout(20000)
                if page.goto(url).status != 200:
                    raise RuntimeError("Gallery route failed")
                page.wait_for_function("""() => !!customElements.get('wa-combobox') &&
                    !!document.querySelector('#house')?.shadowRoot?.querySelector('svg path')""")
                if page.locator("#house").get_attribute("variant") != "light":
                    raise RuntimeError("Expected the light icon variant")
                picker = page.locator("#city")
                picker.click()
                picker.get_by_text("Durban", exact=True).click()
                page.wait_for_function("document.querySelector('#city').value === 'dur'")
                if page.request.get(url + "/missing").status != 404:
                    raise RuntimeError("Unknown route must return 404")
                result = {"chromium":browser.version, "icon":"house/light", "selectedCity":"dur"}
        finally:
            server.terminate()
            try:
                server.wait(timeout=10)
            except subprocess.TimeoutExpired:
                server.kill()
                server.wait()
                raise RuntimeError("Gallery failed to stop on SIGTERM")
    with socket.socket() as probe:
        if probe.connect_ex(("127.0.0.1", int(port))) == 0:
            raise RuntimeError("Gallery listener survived shutdown")
    return dict(result, listenerClosed=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--env-file", required=True, type=Path)
    parser.add_argument("command", nargs=argparse.REMAINDER)
    args = parser.parse_args()
    command = args.command[1:] if args.command[:1] == ["--"] else args.command
    if not command:
        parser.error("supply a JVM or native launch command after --")
    print(json.dumps(verify(command, args.env_file)))
