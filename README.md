# game_service_console

Local Web UI test console for managing and running game service API, WebSocket, and cross-service test cases.

The project is spec-driven:

- `ai/memory-bank/` defines the stable direction.
- `docs/design/` defines module specs before implementation.
- `testcases/` stores JSON test cases.

## Run

```bash
make serve
```

Then open:

```text
http://127.0.0.1:7788
```

The first MVP includes:

- Web UI
- test case catalog
- runner orchestrator
- executor registry
- `delay` executor
- sample JSON test case

gRPC unary, WebSocket, and DB check executors are scaffolded and will be implemented from their specs.
