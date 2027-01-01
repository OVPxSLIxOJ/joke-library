import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch
import previews as p


class TestPreview(unittest.TestCase):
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
