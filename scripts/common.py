import datetime, json, os, pathlib, sqlite3, urllib.parse

HOME = os.path.expanduser("~")
ROOT = pathlib.Path(__file__).resolve().parent.parent
RAW = pathlib.Path(os.environ.get("JOURNEY_RAW", ROOT / ".data"))
CUTOFF = datetime.datetime.fromisoformat("2026-12-24T14:28:51+01:00")
CUTOFF_MS = CUTOFF.timestamp() * 1000
CUTOFF_UTC = CUTOFF.astimezone(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
LAST_FULL_DAY = "2026-12-23"


def db(path, extra="mode=ro"):
    return sqlite3.connect("file:" + urllib.parse.quote(f"{HOME}/{path}") + "?" + extra, uri=True)


def save(name, value):
    path = RAW / name
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(value, indent=1))


def load(name):
    return json.loads((RAW / name).read_text())
