import html,json,sqlite3
from pathlib import Path
root=Path(__file__).resolve().parents[1]
path=root/'curriculum/catalog.json';data=json.loads(path.read_text(encoding='utf-8'))
lessons=[
('Start with a small program','Python executes statements in order. A name refers to a value; assignment binds the name, while an expression computes a result. Begin in a local Python shell or the practice editor. Use clear names and inspect intermediate values before building a larger function.',
 'hours = 3\nrate = 12.5\ntotal = hours * rate\nprint(f"Total: {total:.2f}")',
 'Predict the output before running: total is 37.5 and formatting displays 37.50. Change hours to 4 and explain why the stored value and its display are different concerns.',
 'A numeric string such as "3" is not an integer. Convert external input deliberately and handle conversion failures.'),
('Trace decisions and repetition','An if statement selects a branch using a Boolean condition. A loop repeats a block while iterating over values or while a condition stays true. Trace the state after each iteration before adding break or continue.',
 'total = 0\nfor value in [2, 4, 6]:\n    if value > 2:\n        total += value\nprint(total)',
 'The first value is skipped; then total becomes 4 and finally 10. Replace the condition with value >= 2 and predict the new result.',
 'A while loop needs a path that changes its condition or exits. Test an empty collection and the boundary value of each comparison.'),
('Choose a collection for the question','Lists keep ordered sequences. Dictionaries map keys to values, sets represent unique membership, and tuples are immutable sequences. Choose the structure based on the operations you need rather than using a list for everything.',
 'visits = ["home", "docs", "home"]\ncounts = {}\nfor page in visits:\n    counts[page] = counts.get(page, 0) + 1\nprint(counts["home"])',
 'The dictionary records two visits to home. Add a missing page lookup with get and decide what default makes sense for your application.',
 'Assigning b = a does not copy a mutable collection. Mutating b may also change what you observe through a.'),
('Write functions with clear contracts','A function names a reusable operation. Its parameters describe the inputs; its return value describes the output. Prefer returning a value over printing inside business logic so the function can be tested and reused.',
 'def discounted_price(price, percent):\n    if not 0 <= percent <= 100:\n        raise ValueError("percent out of range")\n    return price * (1 - percent / 100)\n\nprint(discounted_price(80, 25))',
 'The result is 60.0. Test zero discount, full discount and an invalid percentage. Describe the expected exception as part of the contract.',
 'Avoid mutable default arguments for data that should be fresh on every call. Use None and create the collection inside the function.'),
('Model behavior, not just fields','A class groups state with operations that preserve its rules. An instance has its own state. Start with a small object and explicit methods; prefer composition when one object uses another rather than inheriting only to reuse a few lines.',
 'class Counter:\n    def __init__(self):\n        self.value = 0\n    def increment(self):\n        self.value += 1\n\na = Counter()\nb = Counter()\na.increment()\nprint(a.value, b.value)',
 'The output is 1 0 because each constructor initializes a separate instance attribute. Explain how a shared class-level list would behave differently.',
 'Validate state transitions inside methods. A caller should not be able to put an account or inventory item into an impossible state by using a public operation.'),
('Treat files and external data as boundaries','Use a context manager to close a file even when processing fails. Parse serialized data into normal Python values, then validate the fields and types your application needs. An exception is information about a failed operation, not a reason to suppress every error.',
 'import json\nraw = \'{"name": "Ada", "active": true}\'\nprofile = json.loads(raw)\nif not isinstance(profile.get("name"), str):\n    raise ValueError("name is required")\nprint(profile["name"])',
 'The JSON Boolean becomes a Python Boolean and the name prints as Ada. Try malformed JSON, a missing name and a name with the wrong type.',
 'Catch specific exceptions where you can recover or add useful context. Do not silently convert every failure into a success result.'),
('Understand lazy iteration','An iterator produces values one at a time. A generator function uses yield to pause and resume, which is useful when processing a stream without collecting everything in memory. Start by tracing a small sequence before using generators in pipelines.',
 'def even_values(limit):\n    for value in range(limit):\n        if value % 2 == 0:\n            yield value\n\nprint(list(even_values(6)))',
 'The generator produces 0, 2 and 4. Iterate over the same generator object twice and explain why the second traversal is empty.',
 'Lazy work can fail when consumed rather than when the generator is created. Put validation and exception handling at the appropriate boundary.'),
('Connect a small service end to end','A service accepts input, validates it, applies business rules and stores or returns a result. Keep those responsibilities separate. Use parameterized database queries, return explicit errors and write tests for the full request path.',
 'import sqlite3\nwith sqlite3.connect(":memory:") as db:\n    db.execute("CREATE TABLE items (name TEXT)")\n    db.execute("INSERT INTO items VALUES (?)", ("Notebook",))\n    print(db.execute("SELECT name FROM items").fetchone()[0])',
 'The parameter is data, not SQL syntax. Extend the example with a unique identifier and a lookup that handles a missing row.',
 'Authentication identifies the caller; authorization decides what that caller may do. Enforce both on the server even when the UI hides an action.')]
for m,(title,explanation,example,trace,pitfall) in zip(data['courses']['python-core']['modules'],lessons):
    if 'data-foundation="true"' in m['theoryHtml']:continue
    m['theoryHtml']='<section class="theory-block" data-foundation="true"><h3 class="theory-heading">'+html.escape(title)+'</h3><p class="theory-p">'+html.escape(explanation)+'</p><pre class="challenge-spec-details">'+html.escape(example)+'</pre><p class="theory-p"><strong>Trace it:</strong> '+html.escape(trace)+'</p><div class="lesson-callout"><strong>Watch for this</strong><p>'+html.escape(pitfall)+'</p></div></section>'+m['theoryHtml']
path.write_text(json.dumps(data,ensure_ascii=False,indent=2),encoding='utf-8')
db=root/'data/elvora.sqlite3'
if db.exists():
    with sqlite3.connect(db) as c:
        row=c.execute("SELECT payload FROM settings WHERE key='catalog'").fetchone()
        if row:
            live=json.loads(row[0])
            for cid,course in data['courses'].items():
                if live['courses'][cid].get('version')==2:live['courses'][cid]=course
            c.execute("UPDATE settings SET payload=? WHERE key='catalog'",(json.dumps(live),))
print('Added original beginner-to-project Python foundations.')
