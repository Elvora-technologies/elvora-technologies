"""HTTP and markup regression tests for public marketing routes."""
import contextlib
from html.parser import HTMLParser
import io
import json
import os
from pathlib import Path
import tempfile
import threading
import unittest
from http.server import ThreadingHTTPServer
from urllib.error import HTTPError
from urllib.request import Request, urlopen
import xml.etree.ElementTree as ET
from unittest.mock import patch

import public_seo
import server


class PageParser(HTMLParser):
    def __init__(self, content):
        super().__init__()
        self.canonicals, self.links, self.descriptions, self.h1, self.graphs = [], [], [], 0, []
        self.title = ''
        self.in_title = False
        self.in_graph = False
        self.feed(content)

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == 'link' and attrs.get('rel') == 'canonical':
            self.canonicals.append(attrs.get('href'))
        if tag == 'a':
            self.links.append(attrs.get('href'))
        if tag == 'meta' and attrs.get('name') == 'description':
            self.descriptions.append(attrs.get('content'))
        if tag == 'h1':
            self.h1 += 1
        if tag == 'title':
            self.in_title = True
        if tag == 'script' and attrs.get('type') == 'application/ld+json':
            self.in_graph = True

    def handle_endtag(self, tag):
        if tag == 'title':
            self.in_title = False
        if tag == 'script':
            self.in_graph = False

    def handle_data(self, data):
        if self.in_title:
            self.title += data
        if self.in_graph:
            self.graphs.append(json.loads(data))


class SeoHttpTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.temp = tempfile.TemporaryDirectory()
        cls.patch = patch.multiple(server, DATA_DIR=Path(cls.temp.name), DB_PATH=Path(cls.temp.name)/'seo.sqlite3', DATABASE_URL='')
        cls.patch.start()
        cls.env = patch.dict(os.environ, {'ELVORA_ADMIN_PASSWORD': 'test-only-password-123', 'ELVORA_PUBLIC_ORIGIN': public_seo.DEFAULT_ORIGIN})
        cls.env.start()
        with contextlib.redirect_stdout(io.StringIO()):
            server.init_db()
        cls.http = ThreadingHTTPServer(('127.0.0.1', 0), server.Handler)
        cls.thread = threading.Thread(target=cls.http.serve_forever, daemon=True)
        cls.thread.start()
        cls.base = f'http://127.0.0.1:{cls.http.server_port}'

    @classmethod
    def tearDownClass(cls):
        cls.http.shutdown(); cls.http.server_close(); cls.thread.join()
        cls.env.stop(); cls.patch.stop(); cls.temp.cleanup()

    def get(self, path, method='GET'):
        try:
            r = urlopen(Request(self.base + path, method=method))
        except HTTPError as e:
            r = e
        with r:
            return r.status, r.headers, r.read()

    def test_sitemap_and_robots(self):
        status, headers, body = self.get('/sitemap.xml')
        self.assertEqual(status, 200)
        self.assertIn('application/xml', headers['Content-Type'])
        urls = [e.text for e in ET.fromstring(body).iter('{http://www.sitemaps.org/schemas/sitemap/0.9}loc')]
        self.assertEqual(urls, [public_seo.DEFAULT_ORIGIN + p for p in public_seo.PUBLIC_PATHS])
        self.assertEqual(len(urls), len(set(urls)))
        robots = self.get('/robots.txt')[2].decode()
        self.assertIn('Sitemap: ' + public_seo.DEFAULT_ORIGIN + '/sitemap.xml', robots)
        for path in public_seo.PRIVATE_PATHS:
            self.assertIn('Disallow: ' + path, robots)
            self.assertNotIn(public_seo.DEFAULT_ORIGIN + path, urls)

    def test_every_public_route_is_canonical_and_discoverable(self):
        titles = set()
        link_origins = set()
        for path in public_seo.PUBLIC_PATHS:
            status, headers, body = self.get(path)
            self.assertEqual(status, 200, path)
            pars = PageParser(body.decode())
            self.assertEqual(pars.canonicals, [public_seo.DEFAULT_ORIGIN + path], path)
            self.assertEqual(len(pars.descriptions), 1, path)
            self.assertEqual(pars.h1, 1, path)
            self.assertNotIn(pars.title, titles)
            titles.add(pars.title)
            if path == '/':
                link_origins.update(pars.links)
            if path in public_seo.PAGES:
                self.assertEqual(len(pars.graphs), 1, path)
                schema = pars.graphs[0]['@graph']
                self.assertTrue(any(x['@type'] == 'BreadcrumbList' for x in schema))
                self.assertEqual(any(x['@type'] == 'Service' for x in schema), path.startswith('/services/'))
                self.assertIn('/#contact', pars.links)
            code, head_headers, head_body = self.get(path, 'HEAD')
            self.assertEqual(code, 200)
            self.assertEqual(head_body, b'')
            self.assertEqual(head_headers['Content-Length'], headers['Content-Length'])
        self.assertTrue(set(public_seo.PAGES).issubset(link_origins))

    def test_brand_titles_and_project_guidance(self):
        titles = set()
        for path in public_seo.PAGES:
            html = self.get(path)[2].decode()
            pars = PageParser(html)
            self.assertGreaterEqual(len(pars.title), 30, path)
            self.assertLessEqual(len(pars.title), 60, path)
            self.assertEqual(pars.title.count(public_seo.NAME), 1, path)
            self.assertNotIn(pars.title, titles)
            titles.add(pars.title)
            self.assertIn('id="planning"', html)
            org = next(x for x in pars.graphs[0]['@graph'] if x['@type'] == 'Organization')
            self.assertEqual(org['name'], public_seo.NAME)
            self.assertEqual(org['url'], public_seo.DEFAULT_ORIGIN + '/')
            self.assertEqual(org['sameAs'], [public_seo.GITHUB_URL])
        self.assertIn(public_seo.GITHUB_URL, PageParser(self.get('/about')[2].decode()).links)
        homepage = self.get('/')[2].decode()
        self.assertIn('Elvora Technologies builds custom software', homepage)

    def test_alias_and_protected_routes(self):
        self.assertEqual(PageParser(self.get('/index.html')[2].decode()).canonicals, [public_seo.DEFAULT_ORIGIN + '/'])
        self.assertEqual(self.get('/services/ai-development/')[0], 200)  # follows permanent redirect
        self.assertEqual(self.get('/services/not-a-service')[0], 404)
        for path in ('/server.py', '/public_seo.py', '/curriculum/catalog.json'):
            self.assertEqual(self.get(path)[0], 404)
            self.assertEqual(self.get(path, 'HEAD')[0], 404)
        self.assertEqual(self.get('/api/health')[0], 200)
        self.assertEqual(self.get('/api/staff')[0], 401)

    def test_configured_origin_is_used_not_host_header(self):
        self.assertEqual(public_seo.normalize_origin('https://example.com/'), 'https://example.com')
        self.assertEqual(public_seo.normalize_origin('https://example.com/unsafe'), public_seo.DEFAULT_ORIGIN)
        self.assertIn('https://example.com/services/ai-development', public_seo.sitemap('https://example.com'))


if __name__ == '__main__':
    unittest.main()
