#!/usr/bin/env python3
"""
Local development CORS & cookie proxy for testing CINE Web (localhost) against
https://iraq.starnetcloud.online.

NOTE: Android APK, Android TV APK, and iOS connect DIRECTLY to
https://iraq.starnetcloud.online and do NOT need this proxy or any hosted server.
Run this locally ONLY when testing in a desktop browser (`npm run web`):
    python scripts/dev_proxy.py
"""

from __future__ import annotations

import os
import re
import socket
import ssl
import urllib.error
import urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

UPSTREAM = os.environ.get("STARNET_UPSTREAM", "https://iraq.starnetcloud.online").rstrip("/")
PORT = int(os.environ.get("CINE_PROXY_PORT", "8787"))

HOP_BY_HOP = {
    "connection",
    "keep-alive",
    "proxy-authenticate",
    "proxy-authorization",
    "te",
    "trailers",
    "transfer-encoding",
    "upgrade",
    "content-encoding",
}

SSL_CTX = ssl.create_default_context()


def rewrite_set_cookie(raw_cookie: str) -> str:
    # Remove Secure and Domain attributes so http://localhost stores and sends the session cookie.
    cleaned = re.sub(r";\s*Secure\b", "", raw_cookie, flags=re.IGNORECASE)
    cleaned = re.sub(r";\s*Domain=[^;]+", "", cleaned, flags=re.IGNORECASE)
    cleaned = re.sub(r";\s*SameSite=[^;]+", "; SameSite=Lax", cleaned, flags=re.IGNORECASE)
    if "samesite=" not in cleaned.lower():
        cleaned += "; SameSite=Lax"
    return cleaned


class NoRedirectHandler(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


OPENER = urllib.request.build_opener(
    urllib.request.HTTPSHandler(context=SSL_CTX),
    NoRedirectHandler,
)


class ProxyHandler(BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"

    def log_message(self, fmt: str, *args) -> None:
        print(f"[cine-dev-proxy] {self.command} {self.path} -> {fmt % args}")

    def _cors_headers(self) -> dict[str, str]:
        origin = self.headers.get("Origin") or "http://localhost:8081"
        req_headers = self.headers.get(
            "Access-Control-Request-Headers",
            "Content-Type, Accept, Range, Cookie, Authorization",
        )
        return {
            "Access-Control-Allow-Origin": origin,
            "Access-Control-Allow-Credentials": "true",
            "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS, HEAD",
            "Access-Control-Allow-Headers": req_headers,
            "Access-Control-Expose-Headers": "Content-Length, Content-Range, Accept-Ranges, Content-Type",
            "Vary": "Origin",
        }

    def do_OPTIONS(self) -> None:
        self.send_response(204)
        for k, v in self._cors_headers().items():
            self.send_header(k, v)
        self.send_header("Content-Length", "0")
        self.end_headers()

    def do_GET(self) -> None:
        self._forward()

    def do_HEAD(self) -> None:
        self._forward()

    def do_POST(self) -> None:
        self._forward()

    def do_PUT(self) -> None:
        self._forward()

    def do_DELETE(self) -> None:
        self._forward()

    def _forward(self) -> None:
        target_url = f"{UPSTREAM}{self.path}"
        content_len = int(self.headers.get("Content-Length") or 0)
        body = self.rfile.read(content_len) if content_len > 0 else None

        incoming_ua = self.headers.get("User-Agent", "")
        ua = (
            incoming_ua
            if incoming_ua.startswith("Mozilla/")
            else "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"
        )
        forward_headers: dict[str, str] = {
            "User-Agent": ua,
            "Accept": self.headers.get("Accept", "*/*"),
            "Accept-Encoding": "identity",
        }
        for hdr in ("Content-Type", "Cookie", "Range", "If-Range", "If-None-Match", "If-Modified-Since"):
            val = self.headers.get(hdr)
            if val:
                forward_headers[hdr] = val

        req = urllib.request.Request(
            target_url,
            data=body,
            headers=forward_headers,
            method=self.command,
        )

        try:
            resp = OPENER.open(req, timeout=30)
            status = resp.status
            resp_headers = resp.headers
            stream = resp
        except urllib.error.HTTPError as err:
            status = err.code
            resp_headers = err.headers
            stream = err
        except Exception as exc:
            payload = f'{{"error": "Upstream unreachable: {exc}"}}'.encode("utf-8")
            self.send_response(502)
            for k, v in self._cors_headers().items():
                self.send_header(k, v)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(payload)))
            self.end_headers()
            if self.command != "HEAD":
                self.wfile.write(payload)
            return

        try:
            self.send_response(status)
            for k, v in self._cors_headers().items():
                self.send_header(k, v)

            sent_content_length = False
            for k, v in resp_headers.items():
                lk = k.lower()
                if lk in HOP_BY_HOP or lk.startswith("access-control-") or lk in (
                    "content-security-policy",
                    "x-frame-options",
                ):
                    continue
                if lk == "set-cookie":
                    self.send_header("Set-Cookie", rewrite_set_cookie(v))
                    continue
                if lk == "location" and v.startswith(UPSTREAM):
                    v = v[len(UPSTREAM):] or "/"
                if lk == "content-length":
                    sent_content_length = True
                self.send_header(k, v)

            if not sent_content_length:
                self.send_header("Connection", "close")
                self.close_connection = True

            self.end_headers()

            if self.command != "HEAD":
                while True:
                    chunk = stream.read(65536)
                    if not chunk:
                        break
                    self.wfile.write(chunk)
                    self.wfile.flush()
        except (BrokenPipeError, ConnectionResetError):
            pass
        finally:
            try:
                stream.close()
            except Exception:
                pass


class DualStackServer(ThreadingHTTPServer):
    address_family = socket.AF_INET6

    def server_bind(self) -> None:
        self.socket.setsockopt(socket.IPPROTO_IPV6, socket.IPV6_V6ONLY, 0)
        super().server_bind()


def main() -> None:
    try:
        server: ThreadingHTTPServer = DualStackServer(("::", PORT), ProxyHandler)
    except OSError:
        server = ThreadingHTTPServer(("0.0.0.0", PORT), ProxyHandler)
    print(f"CINE local dev proxy running on http://localhost:{PORT} -> {UPSTREAM}")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nStopping proxy.")
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
