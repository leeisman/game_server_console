package catalog

import (
	"encoding/json"
	"fmt"
	"os"
	"path/filepath"
	"sort"
	"strings"

	"game_service_console/internal/testcase"
)

type Catalog struct {
	root string
}

func New(root string) *Catalog {
	return &Catalog{root: root}
}

func (c *Catalog) List() ([]testcase.TestCase, error) {
	var cases []testcase.TestCase
	err := filepath.WalkDir(c.root, func(path string, entry os.DirEntry, err error) error {
		if err != nil {
			return err
		}
		if entry.IsDir() || !strings.HasSuffix(entry.Name(), ".json") {
			return nil
		}
		tc, err := c.load(path)
		if err != nil {
			return fmt.Errorf("%s: %w", path, err)
		}
		cases = append(cases, tc)
		return nil
	})
	if err != nil {
		if os.IsNotExist(err) {
			return nil, nil
		}
		return nil, err
	}
	sort.Slice(cases, func(i, j int) bool {
		return cases[i].ID < cases[j].ID
	})
	return cases, nil
}

func (c *Catalog) Get(id string) (testcase.TestCase, error) {
	cases, err := c.List()
	if err != nil {
		return testcase.TestCase{}, err
	}
	for _, tc := range cases {
		if tc.ID == id {
			return tc, nil
		}
	}
	return testcase.TestCase{}, fmt.Errorf("test case not found: %s", id)
}

func (c *Catalog) load(path string) (testcase.TestCase, error) {
	data, err := os.ReadFile(path)
	if err != nil {
		return testcase.TestCase{}, err
	}
	var tc testcase.TestCase
	if err := json.Unmarshal(data, &tc); err != nil {
		return testcase.TestCase{}, err
	}
	if tc.ID == "" {
		return testcase.TestCase{}, fmt.Errorf("missing id")
	}
	if len(tc.Steps) == 0 {
		return testcase.TestCase{}, fmt.Errorf("missing steps")
	}
	category, err := categoryFor(c.root, path)
	if err != nil {
		return testcase.TestCase{}, err
	}
	tc.Category = category
	tc.SourcePath = path
	return tc, nil
}

func categoryFor(root, path string) (string, error) {
	rel, err := filepath.Rel(root, filepath.Dir(path))
	if err != nil {
		return "", err
	}
	if rel == "." {
		return "uncategorized", nil
	}
	return filepath.ToSlash(rel), nil
}
