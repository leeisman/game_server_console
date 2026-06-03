package api

import (
	"context"
	"embed"
	"encoding/json"
	"io/fs"
	"net/http"
	"strings"
	"time"

	"game_service_console/internal/catalog"
	"game_service_console/internal/runner"
	"game_service_console/internal/store"
	"game_service_console/internal/testcase"
)

//go:embed all:web
var webFS embed.FS

type Server struct {
	catalog *catalog.Catalog
	runner  *runner.Runner
	store   store.Store
}

func New(catalog *catalog.Catalog, runner *runner.Runner, store store.Store) *Server {
	return &Server{catalog: catalog, runner: runner, store: store}
}

func (s *Server) Handler() http.Handler {
	mux := http.NewServeMux()
	
	// Serve embedded static files
	subFS, err := fs.Sub(webFS, "web")
	if err != nil {
		panic("failed to load web filesystem: " + err.Error())
	}
	mux.Handle("/", http.FileServer(http.FS(subFS)))

	// API Routes
	mux.HandleFunc("/api/testcases", s.handleTestCases)
	mux.HandleFunc("/api/testcases/", s.handleTestCase)
	mux.HandleFunc("/api/runs", s.handleRuns)
	mux.HandleFunc("/api/run", s.handleRun)
	return mux
}

func (s *Server) handleTestCases(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodGet {
		writeError(w, http.StatusMethodNotAllowed, "method not allowed")
		return
	}
	cases, err := s.catalog.List()
	if err != nil {
		writeError(w, http.StatusInternalServerError, err.Error())
		return
	}
	summaries := make([]testcase.Summary, 0, len(cases))
	for _, tc := range cases {
		summaries = append(summaries, tc.Summary())
	}
	writeJSON(w, summaries)
}

func (s *Server) handleTestCase(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodGet {
		writeError(w, http.StatusMethodNotAllowed, "method not allowed")
		return
	}
	id := strings.TrimPrefix(r.URL.Path, "/api/testcases/")
	if id == "" {
		writeError(w, http.StatusBadRequest, "missing test case id")
		return
	}
	tc, err := s.catalog.Get(id)
	if err != nil {
		writeError(w, http.StatusNotFound, err.Error())
		return
	}
	writeJSON(w, tc)
}

func (s *Server) handleRuns(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodGet {
		writeError(w, http.StatusMethodNotAllowed, "method not allowed")
		return
	}
	writeJSON(w, s.store.List())
}

func (s *Server) handleRun(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost {
		writeError(w, http.StatusMethodNotAllowed, "method not allowed")
		return
	}
	var req struct {
		ID string `json:"id"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		writeError(w, http.StatusBadRequest, err.Error())
		return
	}
	if req.ID == "" {
		writeError(w, http.StatusBadRequest, "missing test case id")
		return
	}
	tc, err := s.catalog.Get(req.ID)
	if err != nil {
		writeError(w, http.StatusNotFound, err.Error())
		return
	}
	timeout := timeoutFor(tc)
	ctx, cancel := context.WithTimeout(r.Context(), timeout)
	defer cancel()

	result := s.runner.Run(ctx, tc)
	s.store.Save(result)
	writeJSON(w, result)
}

func timeoutFor(tc testcase.TestCase) time.Duration {
	if tc.Config.TimeoutMS > 0 {
		return time.Duration(tc.Config.TimeoutMS) * time.Millisecond
	}
	return 30 * time.Second
}

func writeJSON(w http.ResponseWriter, v any) {
	w.Header().Set("Content-Type", "application/json")
	enc := json.NewEncoder(w)
	enc.SetIndent("", "  ")
	_ = enc.Encode(v)
}

func writeError(w http.ResponseWriter, status int, message string) {
	if message == "" {
		message = http.StatusText(status)
	}
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	writeJSON(w, map[string]string{"error": message})
}
