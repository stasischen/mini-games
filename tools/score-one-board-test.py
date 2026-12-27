"""Check visibility changes against a disposable local ranking database."""
import importlib.util
import json
import os
import shutil
import tempfile
import time
from pathlib import Path

root = Path('coord/score-boards')
boards = json.loads((root / 'all.json').read_text())
changes = json.loads((root / 'one-board-a.json').read_text())
changes.update(json.loads((root / 'one-board-b.json').read_text()))
changes.update(json.loads((root / 'one-board-c.json').read_text()))
scooter = json.loads((root / 'scooter.json').read_text())
assert scooter == {'grandpa-scooter': boards['grandpa-scooter']}
changes['grandpa-scooter'] = dict(public='main', hidden=[])
api = Path(os.getenv('SCORE_API_DIR', Path.home() / 'Dev/ops/games-site-social-20261226/work/api'))

with tempfile.TemporaryDirectory() as tmp:
    path = Path(tmp) / 'server.py'
    shutil.copyfile(api / 'server.py', path)
    config = json.loads((api / 'games.json').read_text())
    config['games'].update({slug: boards[slug] for slug in changes})
    path.with_name('games.json').write_text(json.dumps(config))
    os.environ['DB_PATH'] = str(path.with_name('test.db'))
    spec = importlib.util.spec_from_file_location('server', path)
    service = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(service)
    service.init()
    now = int(time.time())
    db = service.connect()

    def send(key, value):
        with db:
            return service.write(db, 'score', dict(slug=slug, device='local-check-0001',
                                                    name='Tester', board=key, score=value), now)

    for slug, rule in changes.items():
        key = rule['public']
        board = boards[slug][key]
        # Each hidden board must retain its existing row and ignore new submissions.
        for hidden in rule['hidden']:
            value = boards[slug][hidden]['min']
            with db:
                db.execute("INSERT INTO scores(slug,board,device,name,score,ts) VALUES(?,?,?,?,?,?)",
                           (slug, hidden, 'local-check-0002', 'Earlier', value, now))
            assert send(hidden, value) == {'ignored': True}
            assert db.execute("SELECT score FROM scores WHERE slug=? AND board=? AND name='Earlier'",
                              (slug, hidden)).fetchone()[0] == value
        for value in (board['min'], board['max']):
            assert send(key, value)['format'] == board['format']
        for value in (board['min'] - 1, board['max'] + 1):
            try:
                send(key, value)
            except service.Error as e:
                assert e.args == (400, 'score')
            else:
                raise AssertionError((slug, value))
        assert db.execute('SELECT count(*) FROM scores WHERE slug=?', (slug,)).fetchone()[0] == 2 + len(rule['hidden'])
        row = service.summary(db, now)['games'][slug]
        assert row['boards'] == {key: board['name']}
        assert row['first']['score'] == board['max' if board['higher'] else 'min']
        if slug == 'grandpa-scooter':
            assert row['first']['unit'] == ' 公尺' and row['first']['format'] == 'seconds'
        print('PASS', slug, key, 'hidden', len(rule['hidden']), 'range', board['min'], board['max'])
    db.close()
