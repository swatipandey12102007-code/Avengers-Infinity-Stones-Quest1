import urllib.request
import re

for term in ['thor', 'thanos', 'doctor strange', 'scarlet witch', 'spaceship']:
    url = f"https://pngimg.com/search/?search={urllib.parse.quote(term)}"
    req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
    try:
        with urllib.request.urlopen(req) as resp:
            html = resp.read().decode('utf-8', errors='ignore')
            links = re.findall(r'href=["\'](/image/\d+)["\']', html)
            print(f"Term '{term}': found {len(links)} image pages")
            # For each image page, get full res png
            for img_page in links[:2]:
                page_url = f"https://pngimg.com{img_page}"
                req_page = urllib.request.Request(page_url, headers={'User-Agent': 'Mozilla/5.0'})
                with urllib.request.urlopen(req_page) as p_resp:
                    p_html = p_resp.read().decode('utf-8', errors='ignore')
                    png_match = re.search(r'src=["\'](https://pngimg\.com/uploads/[^"\']+\.png)["\']', p_html)
                    if png_match:
                        print(f"  -> Direct PNG: {png_match.group(1)}")
    except Exception as e:
        print(f"Error for {term}: {e}")
