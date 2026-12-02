self.onmessage = ({ data }) => {
  const lines = [];
  const original = console.log;
  console.log = (...args) => lines.push(args.map(String).join(' '));
  try {
    new Function(data.code)();
    self.postMessage({ ok: true, output: lines.join('\n') || '(completed with no output)' });
  } catch (error) {
    self.postMessage({ ok: false, output: String(error.message || error) });
  } finally {
    console.log = original;
  }
};
