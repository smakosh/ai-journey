"""Pull requests, reviews, issues, commits, contributions and repositories, through the GitHub login of the gh CLI."""
import json, subprocess, time

from common import CUTOFF_UTC, LAST_FULL_DAY, save

LOGIN = "smakosh"
NODES = """search(query:$q,type:ISSUE,first:100,after:$c){issueCount pageInfo{hasNextPage endCursor} nodes{
... on PullRequest{number title url state createdAt mergedAt additions deletions repository{nameWithOwner isPrivate stargazerCount owner{login}}}
... on Issue{number title url createdAt repository{nameWithOwner isPrivate owner{login}}}}}"""
CALENDAR = "query($from:DateTime!,$to:DateTime!){viewer{contributionsCollection(from:$from,to:$to){contributionCalendar{weeks{contributionDays{date contributionCount}}}}}}"


def gh(*args):
    for wait in (0, 20, 60, 90):
        time.sleep(wait)
        r = subprocess.run(["gh", "api", *args], capture_output=True, text=True)
        if r.returncode == 0:
            return json.loads(r.stdout)
    raise SystemExit(r.stderr)


def search(query):
    out, cursor = [], None
    while True:
        args = ["graphql", "-f", "query=query($q:String!,$c:String){" + NODES + "}", "-f", f"q={query}"]
        page = gh(*args, *(["-f", f"c={cursor}"] if cursor else []))["data"]["search"]
        out += page["nodes"]
        if not page["pageInfo"]["hasNextPage"]:
            assert len(out) == page["issueCount"], (query, len(out), page["issueCount"])
            return out
        cursor = page["pageInfo"]["endCursor"]


def at_cutoff(pr):
    merged = pr.get("mergedAt") and pr["mergedAt"] <= CUTOFF_UTC
    return {**pr, "state": "MERGED" if merged else "OPEN" if pr["state"] == "MERGED" else pr["state"]}


spans = ["2016-01-01..2018-12-31", "2019-01-01..2020-12-31", "2021-01-01..2023-12-31", "2024-01-01..2025-08-31", "2025-09-01..2026-02-28"]
spans += [f"2026-{a}..2026-{b}" for a, b in (("03-01", "04-30"), ("05-01", "06-30"), ("07-01", "08-31"), ("09-01", "09-30"), ("10-01", "10-31"), ("11-01", "11-30"))]
spans += [f"2026-12-01..{CUTOFF_UTC}"]

save("gh/prs.json", [at_cutoff(p) for s in spans for p in search(f"type:pr author:{LOGIN} created:{s}")])
save("gh/issues.json", search(f"type:issue author:{LOGIN} created:<={CUTOFF_UTC}"))
save("gh/reviews.json", [p for s in ("2016-01-01..2024-12-31", "2025-01-01..2026-06-30", f"2026-07-01..{CUTOFF_UTC}") for p in search(f"type:pr reviewed-by:{LOGIN} -author:{LOGIN} created:{s}")])

calendar = {}
for year in range(2016, 2027):
    weeks = gh("graphql", "-f", f"query={CALENDAR}", "-f", f"from={year}-01-01T00:00:00Z", "-f", f"to={year}-12-31T23:59:59Z")["data"]["viewer"]["contributionsCollection"]["contributionCalendar"]["weeks"]
    calendar[year] = [d["contributionCount"] for w in weeks for d in w["contributionDays"] if d["date"].startswith(str(year)) and d["date"] <= LAST_FULL_DAY]
save("gh/calendar.json", calendar)

commits = {}
for year in range(2016, 2027):
    until = CUTOFF_UTC if year == 2026 else f"{year}-12-31"
    commits[year] = gh("-X", "GET", "search/commits", "-f", f"q=author:{LOGIN} author-date:{year}-01-01..{until}", "-f", "per_page=1")["total_count"]
    time.sleep(8)
save("gh/commits.json", commits)

repos, page = [], 1
while True:
    batch = gh(f"users/{LOGIN}/repos?per_page=100&type=owner&page={page}")
    repos += [{"name": r["name"], "created": r["created_at"], "fork": r["fork"], "stars": r["stargazers_count"]} for r in batch if r["created_at"] <= CUTOFF_UTC]
    if len(batch) < 100:
        break
    page += 1
save("gh/repos.json", {"own": repos, "gatewayStars": gh("repos/theopenco/llmgateway")["stargazers_count"]})
print("github: saved")
