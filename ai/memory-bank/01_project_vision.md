# Project Vision

## 專案定位

- **是什麼**：一個本地 Web UI 測試控制台，用來管理與執行遊戲服務的 API、WebSocket 與跨服務 test case。
- **為誰服務**：專為開發、測試與架構分析使用，非對外正式產品。
- **核心價值**：統一測試介面、資料驅動測試 (Data-Driven Testing)、外部結果與內部狀態的雙層驗證，以及測試即文件（Documentation as Code）。

## 核心目標

- 取代散落的 Postman 與零碎腳本，用 Web UI 統一管理 test case。
- 落實「資料驅動測試 (Data-Driven Testing)」：Go 程式負責提供 runner、executor、catalog 與 run store；常見測試步驟、交互說明與檢查方式由 JSON 描述。只有新增測試入口或 executor 類型時，才需要擴充 Go 程式碼。
- 以本地 JSON 描述測試流程，讓 test case 成為可執行的 API 規格與交互說明。
- 每次執行後，自動留下 gRPC 回應、WebSocket 訊息、DB 檢查結果與耗時，作為除錯、比對與架構分析依據。

## 驗證觀念

驗證分成兩種：

- **外部結果檢查（black-box check）**：確認使用者或後台真的看得到的結果，例如 API 回應、WebSocket 推播。

- **內部狀態檢查（white-box check）**：輔助確認服務內部是否真的產生副作用，例如 DB 檢查或其他內部狀態檢查。

內部狀態檢查是除錯手段，不是正式使用者路徑，也不應取代外部結果檢查。

## 文件驅動方向

Memory bank 只描述穩定的大方向。

具體服務、API、test case schema、DB schema、UI layout、runner 流程等細節，留到後續 `docs/design` 或 spec 展開。

Spec 一開始可以維持單一檔案；內容變大、模組邊界穩定後再拆分。
