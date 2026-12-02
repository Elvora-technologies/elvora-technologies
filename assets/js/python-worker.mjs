// Runs learner Python in a separate browser worker. A fresh worker is used for each run.
import { loadPyodide } from 'https://cdn.jsdelivr.net/pyodide/v314.0.8/full/pyodide.mjs';

self.onmessage = async ({ data }) => {
  try {
    const pyodide = await loadPyodide();
    pyodide.globals.set('learner_source', data.code);
    pyodide.globals.set('practice_assertions', data.assertions || '');
    const output = await pyodide.runPythonAsync(`
import contextlib, io
_output = io.StringIO()
with contextlib.redirect_stdout(_output), contextlib.redirect_stderr(_output):
    _namespace = {'__name__': '__main__'}
    exec(compile(learner_source, '<learner>', 'exec'), _namespace)
    if practice_assertions:
        exec(compile(practice_assertions, '<practice checks>', 'exec'), _namespace)
_output.getvalue()
`);
    self.postMessage({ ok: true, output: String(output || '(completed with no output)') });
  } catch (error) {
    self.postMessage({ ok: false, output: String(error.message || error) });
  }
};
