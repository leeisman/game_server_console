document.addEventListener('DOMContentLoaded', () => {
  const layout = document.getElementById('layout');
  const catalogToggle = document.getElementById('catalog-toggle');
  const treeContainer = document.getElementById('tree');
  const btnRun = document.getElementById('btn-run');
  const currentTestTitle = document.getElementById('current-test-title');
  const infoBar = document.getElementById('info-bar');
  const runStatus = document.getElementById('run-status');
  const runId = document.getElementById('run-id');
  const runTime = document.getElementById('run-time');
  const stepsList = document.getElementById('steps-list');
  const jsonOutput = document.getElementById('json-output');
  const requestOutput = document.getElementById('request-output');
  const testCaseJsonOutput = document.getElementById('testcase-json-output');

  let currentTestCaseId = null;
  let currentRunResult = null;
  let currentTestCase = null;

  // Initialize
  initializeCatalogToggle();
  fetchTestCases();

  btnRun.addEventListener('click', executeTestCase);

  function initializeCatalogToggle() {
    const collapsed = localStorage.getItem('catalogCollapsed') === 'true';
    setCatalogCollapsed(collapsed);
    catalogToggle.addEventListener('click', () => {
      setCatalogCollapsed(!layout.classList.contains('catalog-collapsed'));
    });
  }

  function setCatalogCollapsed(collapsed) {
    layout.classList.toggle('catalog-collapsed', collapsed);
    localStorage.setItem('catalogCollapsed', String(collapsed));
    catalogToggle.title = collapsed ? 'Expand catalog' : 'Collapse catalog';
    catalogToggle.setAttribute('aria-label', catalogToggle.title);
  }

  async function fetchTestCases() {
    try {
      const res = await fetch('/api/testcases');
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const cases = await res.json();
      renderTree(cases || []);
    } catch (err) {
      treeContainer.innerHTML = `<div class="empty-state">Error loading test cases: ${err.message}</div>`;
    }
  }

  function renderTree(cases) {
    treeContainer.innerHTML = '';
    if (cases.length === 0) {
      treeContainer.innerHTML = '<div class="empty-state">No test cases found.</div>';
      return;
    }

    // Build a simple tree structure based on source_path or module
    const tree = {};
    cases.forEach(tc => {
      // Use directory parts as path
      const parts = tc.source_path ? tc.source_path.split('/') : ['unknown'];
      if (parts.length > 0 && parts[parts.length - 1].endsWith('.json')) {
        parts.pop(); // remove filename
      }
      if (parts.length === 0 || (parts.length === 1 && parts[0] === '.')) {
        parts[0] = 'root';
      }
      
      let curr = tree;
      parts.forEach(p => {
        if (!curr[p]) curr[p] = { __cases: [] };
        curr = curr[p];
      });
      curr.__cases.push(tc);
    });

    // Render HTML
    function buildHtml(node, name) {
      const div = document.createElement('div');
      div.className = 'folder';
      
      const header = document.createElement('div');
      header.className = 'folder-header';
      header.innerHTML = `
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="folder-icon"><polyline points="9 18 15 12 9 6"></polyline></svg>
        ${name}
      `;
      header.onclick = () => div.classList.toggle('collapsed');
      div.appendChild(header);

      const childrenDiv = document.createElement('div');
      childrenDiv.className = 'folder-children';
      
      if (node.__cases) {
        node.__cases.forEach(tc => {
          const item = document.createElement('div');
          item.className = 'test-case-item';
          item.innerHTML = `<div class="tc-name">${tc.name}</div><div class="tc-id">${tc.id}</div>`;
          item.onclick = () => selectTestCase(tc.id, tc.name, item);
          childrenDiv.appendChild(item);
        });
      }

      Object.keys(node).forEach(k => {
        if (k !== '__cases') {
          childrenDiv.appendChild(buildHtml(node[k], k));
        }
      });

      div.appendChild(childrenDiv);
      return div;
    }

    Object.keys(tree).forEach(k => {
      treeContainer.appendChild(buildHtml(tree[k], k));
    });
  }

  function selectTestCase(id, name, element) {
    document.querySelectorAll('.test-case-item').forEach(el => el.classList.remove('active'));
    element.classList.add('active');
    
    currentTestCaseId = id;
    currentTestCase = null;
    currentTestTitle.textContent = name;
    btnRun.disabled = false;
    
    // Reset view
    infoBar.style.display = 'none';
    stepsList.innerHTML = '<div class="empty-state">Ready to execute. Click Execute Run.</div>';
    requestOutput.textContent = '// Select an execution step to inspect request data...';
    jsonOutput.textContent = '// Select an execution step to inspect response data...';
    testCaseJsonOutput.textContent = '// Loading selected test case JSON...';
    fetchTestCaseDefinition(id);
  }

  async function fetchTestCaseDefinition(id) {
    try {
      const res = await fetch(`/api/testcases/${encodeURIComponent(id)}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
      if (currentTestCaseId !== id) return;
      currentTestCase = data;
      showJson(data, testCaseJsonOutput);
    } catch (err) {
      if (currentTestCaseId !== id) return;
      testCaseJsonOutput.textContent = `// Failed to load test case JSON: ${err.message}`;
    }
  }

  async function executeTestCase() {
    if (!currentTestCaseId) return;

    btnRun.disabled = true;
    btnRun.innerHTML = `<span class="pulse"></span> Running...`;
    stepsList.innerHTML = '<div class="empty-state">Running test case...</div>';
    requestOutput.textContent = '// Waiting for execution steps...';
    jsonOutput.textContent = '// Waiting for response...';
    infoBar.style.display = 'none';

    try {
      const res = await fetch('/api/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: currentTestCaseId })
      });
      const data = await res.json();
      currentRunResult = data;
      renderResult(data);
    } catch (err) {
      stepsList.innerHTML = `<div class="empty-state" style="color:var(--neon-danger)">Execution failed: ${err.message}</div>`;
    } finally {
      btnRun.disabled = false;
      btnRun.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="icon"><polygon points="5 3 19 12 5 21 5 3"></polygon></svg> Execute Run`;
    }
  }

  function renderResult(result) {
    infoBar.style.display = 'flex';
    runId.textContent = result.test_case_id;
    runTime.textContent = result.elapsed_ms;

    runStatus.textContent = result.status;
    runStatus.className = 'badge ' + (result.status === 'passed' ? 'badge-success' : 'badge-danger');

    stepsList.innerHTML = '';
    if (!result.steps || result.steps.length === 0) {
      stepsList.innerHTML = '<div class="empty-state">No steps executed.</div>';
    } else {
      result.steps.forEach((step, idx) => {
        const div = document.createElement('div');
        div.className = `step-card ${step.status}`;
        div.innerHTML = `
          <div class="step-marker"></div>
          <div class="step-content">
            <div class="step-header">
              <span class="step-name">${step.name}</span>
              <span class="step-type">${step.type}</span>
            </div>
            <div class="step-time">${step.elapsed_ms} ms</div>
            ${step.error ? `<div style="color:var(--neon-danger);font-size:12px;margin-top:4px;">${step.error}</div>` : ''}
          </div>
        `;
        div.onclick = () => showStepDetails(idx, div);
        stepsList.appendChild(div);
      });
      const preferredIdx = result.steps.findIndex(step => step.status === 'failed');
      const selectedIdx = preferredIdx >= 0 ? preferredIdx : 0;
      showStepDetails(selectedIdx, stepsList.children[selectedIdx]);
    }
  }

  function showStepDetails(idx, element) {
    document.querySelectorAll('.step-card').forEach(el => el.classList.remove('active'));
    if (element) element.classList.add('active');
    
    const step = currentRunResult.steps[idx];
    if (step) {
      showJson(buildStepRequestData(step), requestOutput);
      showJson(buildStepResponseData(step), jsonOutput);
    }
  }

  function buildStepRequestData(step) {
    return compactObject({
      name: step.name,
      type: step.type,
      description: step.request?.description,
      action: parseMaybeJson(step.request?.action),
      asserts: step.request?.asserts,
      exports: formatExports(step.request?.exports),
      executor_request_summary: parseMaybeJson(step.request_summary),
      executor_raw_payload: parseMaybeJson(step.raw_payload)
    });
  }

  function formatExports(exports) {
    if (!Array.isArray(exports) || exports.length === 0) return exports;
    return exports.map(exp => compactObject({
      from: exp.path || exp.result,
      as: exp.as
    }));
  }

  function buildStepResponseData(step) {
    return compactObject({
      name: step.name,
      type: step.type,
      status: step.status,
      elapsed_ms: step.elapsed_ms,
      response_summary: parseMaybeJson(step.response_summary),
      error: step.error,
      values: step.values
    });
  }

  function compactObject(obj) {
    return Object.fromEntries(
      Object.entries(obj).filter(([, value]) => value !== undefined && value !== null && value !== '')
    );
  }

  function parseMaybeJson(value) {
    if (value === undefined || value === null || value === '') return value;
    if (typeof value !== 'string') return value;
    try {
      return JSON.parse(value);
    } catch {
      return value;
    }
  }

  function showJson(obj, target) {
    const jsonStr = JSON.stringify(obj, null, 2);
    // Syntax highlighting
    const highlighted = jsonStr.replace(/("(\\u[a-zA-Z0-9]{4}|\\[^u]|[^\\"])*"(\s*:)?|\b(true|false|null)\b|-?\d+(?:\.\d*)?(?:[eE][+\-]?\d+)?)/g, function (match) {
        let cls = 'json-number';
        if (/^"/.test(match)) {
            if (/:$/.test(match)) {
                cls = 'json-key';
            } else {
                cls = 'json-string';
            }
        } else if (/true|false/.test(match)) {
            cls = 'json-boolean';
        } else if (/null/.test(match)) {
            cls = 'json-null';
        }
        return '<span class="' + cls + '">' + match + '</span>';
    });
    target.innerHTML = highlighted;
  }
});
