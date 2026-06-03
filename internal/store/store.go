package store

import "game_service_console/internal/runner"

type Store interface {
	Save(run runner.RunResult)
	List() []runner.RunResult
}
