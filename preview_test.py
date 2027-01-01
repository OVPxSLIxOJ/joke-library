import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch
import previews as p


class TestPreview(unittest.TestCase):
    def test_mobile_pages_only_for_current_issue_within_budget(self):
        with tempfile.TemporaryDirectory() as tmp:
            root=Path(tmp)
            key='b'*64
            item=dict(preview=key,pages=1)
            source=root/'cache'/key
            source.mkdir(parents=True)
            (source/'1.jpg').write_bytes(b'\xff\xd8\xffabc\xff\xd9')
            with patch.object(p.subprocess,'run',side_effect=AssertionError):
                self.assertEqual(p.mobile([item],root/'site',root/'cache',1),0)
                self.assertNotIn('mobile',item)
                self.assertEqual(p.mobile([item],root/'site',root/'cache',20),8)
                self.assertTrue(item['mobile'])
                self.assertTrue((root/'site'/key/'small'/'1.jpg').exists())

    def test_alternate_downloads(self):
        import hashlib, zipfile
        with tempfile.TemporaryDirectory() as tmp:
            root=Path(tmp)
            site=root/'site'
            site.mkdir()
            blob=b'%PDF-1.7 original'
            key=hashlib.sha256(blob).hexdigest()
            d=dict(id='github-11',format='PDF',url=p.PREFIX+'x/a.pdf',size=len(blob),digest='sha256:'+key)
            item=dict(id=d['id'],format='PDF',title='../bad.exe',url=d['url'],size=d['size'])
            with patch.object(p,'download',side_effect=lambda doc,f:f.write_bytes(blob)) as load:
                p.alternates([item],[d],site,root/'cache',0)
                load.assert_not_called()
                self.assertNotIn('alternate',item)
                p.alternates([item],[d],site,root/'cache',10000)
                self.assertEqual(item['alternate'],key)
                with zipfile.ZipFile(site/'downloads'/(key+'.zip')) as z:
                    self.assertEqual(z.namelist(),['document.pdf'])
                    self.assertEqual(z.read('document.pdf'),blob)
                p.alternates([], [d], site,root/'cache',10000)
                self.assertEqual(load.call_count,1)

    def test_cache_and_visibility(self):
        with tempfile.TemporaryDirectory() as tmp:
            root=Path(tmp)
            site=root/'site'
            cache=root/'cache'
            site.mkdir()
            digest='a'*64
            doc=dict(id='github-42',format='PDF')
            manifest=[dict(id=doc['id'],digest='sha256:'+digest,size=15)]
            folder=cache/digest
            folder.mkdir(parents=True)
            (folder/'1.jpg').write_bytes(b'\xff\xd8\xffabc\xff\xd9')
            (folder/'count').write_text('1')
            old=cache/('b'*64)
            old.mkdir()
            with patch.object(p,'render',side_effect=AssertionError):
                p.publish([doc],manifest,site,cache)
            self.assertEqual(doc['pages'],1)
            self.assertTrue((site/'preview'/digest/'1.jpg').exists())
            self.assertFalse((site/'preview'/old.name).exists())
            self.assertFalse(old.exists())

    def test_only_verified_pdf(self):
        self.assertFalse(p.valid(dict(id='../../escape',size=5,digest='sha256:'+'f'*64)))
        self.assertFalse(p.valid(dict(id='github-2',size=5,digest=None)))
        with self.assertRaises(ValueError):
            p.download(dict(url='https://example.org/not-a-release.pdf',size=5),None)
