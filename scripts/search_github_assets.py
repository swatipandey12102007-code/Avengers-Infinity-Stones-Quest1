import urllib.request
import json
import os

headers = {'User-Agent': 'Mozilla/5.0'}

queries = [
    'avengers game assets',
    'marvel api card game',
    'avengers character png',
    'marvel heroes png transparent',
    'infinity war assets'
]

results = {}

for q in queries:
    url = f"https://api.github.com/search/repositories?q={urllib.parse.quote(q)}"
    try:
        req = urllib.request.Request(url, headers=headers)
        with urllib.request.urlopen(req) as resp:
            data = json.loads(resp.read().decode())
            for repo in data.get('items', [])[:6]:
                name = repo['full_name']
                branch = repo.get('default_branch', 'master')
                tree_url = f"https://api.github.com/repos/{name}/git/trees/{branch}?recursive=1"
                try:
                    treereq = urllib.request.Request(tree_url, headers=headers)
                    with urllib.request.urlopen(treereq) as tr:
                        tdata = json.loads(tr.read().decode())
                        for item in tdata.get('tree', []):
                            p = item['path'].lower()
                            if any(p.endswith(ext) for ext in ['.png', '.webp', '.jpg', '.jpeg']):
                                for char in ['thanos', 'thor', 'strange', 'wanda', 'scarlet', 'spaceship', 'quinjet', 'captain_america']:
                                    if char in p:
                                        if char not in results:
                                            results[char] = []
                                        raw_url = f"https://raw.githubusercontent.com/{name}/{branch}/{item['path']}"
                                        results[char].append((name, item['path'], raw_url, item.get('size', 0)))
                except Exception as ex2:
                    pass
    except Exception as ex:
        print("Search error:", ex)

print("Found results:")
for k, v in results.items():
    print(f"=== {k}: {len(v)} matches ===")
    for r in v[:3]:
        print(f"  {r[0]} -> {r[1]} ({r[3]} bytes)")
        print(f"     URL: {r[2]}")
