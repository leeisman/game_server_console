# Active Context

## 當前唯一目標

所有 spec 已完成 review 與對齊，準備進入 `/build` 階段實作待完成功能。

## 已完成

- `docs/design/01_catalog_spec.md`：Test case schema 字典，已清理多餘欄位，補齊 `config.timeout_ms` 說明
- `docs/design/02_grpc_unary_executor_spec.md`：gRPC Unary executor，使用 Server Reflection
- `docs/design/03_websocket_executor_spec.md`：WebSocket 四種 step type，補齊 ResponseSummary 說明
- `docs/design/04_db_check_executor_spec.md`：DB Check，`rows_affected` 修正為 `row_count`
- `docs/design/05_http_executor_spec.md`：HTTP executor，補齊 `status_code` 進 ResponseSummary
- `docs/design/06_web_ui_spec.md`：Web UI layout 與 API contract
- `docs/design/07_include_executor_spec.md`：Include executor，JSON test case 與 YAML config 兩種模式

## 待實作

- `include` executor：YAML config 載入模式（目前只支援 JSON test case）
- `include` executor：循環 include 偵測
- gRPC executor：非 OK status 允許 assert 而不直接 fail step
- HTTP executor：per-step timeout 設定
- Run Store：SQLite 持久化（目前 in-memory）

## 參考規格書

- `docs/design/` 下所有 spec 均為最新狀態
