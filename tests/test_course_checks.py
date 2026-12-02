import json, os, subprocess, sys, unittest
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
class CourseCheckTests(unittest.TestCase):
    def setUp(self): self.catalog=json.loads((ROOT/'curriculum/catalog.json').read_text(encoding='utf-8'))
    def test_every_module_has_assessment_and_project(self):
        self.assertEqual(len(self.catalog['courses']),4)
        for cid,c in self.catalog['courses'].items():
            self.assertEqual(len(c['modules']),len(self.catalog['guides'][cid]))
            for m in c['modules']:
                self.assertGreaterEqual(len(m['quizzes']),5)
                self.assertTrue(m['project']['deliverables'])
                self.assertEqual(sum(r['weight'] for r in m['project']['rubric']),100)
                for q in m['quizzes']: self.assertIn(q['correct'],range(len(q['options'])))
    def test_solutions_pass_but_starters_do_not(self):
        for m in self.catalog['courses']['python-core']['modules']:
            for i,ch in enumerate(m['challenges']):
                check=self.catalog['checks'][f"{m['id']}-{i}"]
                for name,expected in [('solution',True),('starterCode',False)]:
                    with self.subTest(module=m['id'],challenge=i,source=name):
                        r=subprocess.run([sys.executable,'-c',ch[name]+'\n'+check],capture_output=True,timeout=5,env={**os.environ,'PYTHONIOENCODING':'utf-8'})
                        self.assertEqual(r.returncode==0,expected,r.stderr.decode(errors='replace'))
    def test_applied_track_exercises(self):
        for cid,course in self.catalog['courses'].items():
            if cid=='python-core':continue
            for module in course['modules']:
                for exercise in module['challenges']:
                    for name,expected in [('solution',True),('starterCode',False)]:
                        with self.subTest(course=cid,module=module['id'],source=name):
                            command=['node','-e'] if cid=='fullstack-web' else [sys.executable,'-c']
                            result=subprocess.run(command+[exercise[name]+'\n'+exercise['checks']],capture_output=True,timeout=5)
                            self.assertEqual(result.returncode==0,expected,result.stderr.decode(errors='replace'))
