# LAN Access

- Only Nginx is published: `${PANEL_BIND}:${PANEL_PORT}` (default `0.0.0.0:8090`).
- Set `PANEL_BIND=127.0.0.1` to restrict the panel to the local machine.
- The frontend is built with `VITE_API_BASE_URL` empty → same-origin API calls, so the panel works from any host address without rebuilds.
- Start scripts detect and print the host LAN IP.
- Verified on macOS host: panel and API answered on `http://192.168.0.106:8090` (2026-11-21). Cross-device test from a second device is left to the operator.
- Security: mandatory auth, CORS not needed (same-origin), secrets never leave the backend. LAN exposure is NOT public-internet security — use firewall rules.
