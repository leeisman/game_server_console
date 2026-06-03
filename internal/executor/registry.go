package executor

import (
	"game_service_console/internal/executor/dbcheck"
	"game_service_console/internal/executor/delay"
	"game_service_console/internal/executor/fakegrpcserver"
	"game_service_console/internal/executor/fakehttpserver"
	"game_service_console/internal/executor/group"
	"game_service_console/internal/executor/grpcunary"
	"game_service_console/internal/executor/httpreq"
	"game_service_console/internal/executor/include"
	"game_service_console/internal/executor/websocket"
	"game_service_console/internal/runner"
)

func NewRegistry() *runner.Registry {
	registry := runner.NewRegistry()
	registry.Register(delay.New())
	registry.Register(grpcunary.New())
	registry.Register(httpreq.New())
	registry.Register(dbcheck.New())
	registry.Register(include.New(registry))
	registry.Register(group.New(registry))
	registry.Register(websocket.New("websocket_connect"))
	registry.Register(websocket.New("websocket_send"))
	registry.Register(websocket.New("websocket_await"))
	registry.Register(websocket.New("websocket_close"))
	registry.Register(fakehttpserver.New("fake_http_start"))
	registry.Register(fakehttpserver.New("fake_http_stop"))
	registry.Register(fakegrpcserver.New("fake_grpc_start"))
	registry.Register(fakegrpcserver.New("fake_grpc_stop"))
	return registry
}
