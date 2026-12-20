"""Bakes the real numbers, the featured three games and a plain game list into index.html.

The page still renders everything with script.js. This is for link previews, search engines and
anything else that reads the HTML without running JavaScript.

Run after editing projects.json or content.json:   python tools/prerender.py
"""
import html, json, os, re

root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
P = json.load(open(os.path.join(root, 'projects.json'), encoding='utf8'))
C = json.load(open(os.path.join(root, 'content.json'), encoding='utf8'))
e = lambda s: html.escape(str(s), quote=True)

games = P['projects'] + P['prototypes']
counts = {
    'games': len(P['projects']),
    'protos': len(P['prototypes']),
    'videos': len(C['videos']),
    'art': len([a for a in C['art'] if a.get('cat') != 'game']),
}

path = os.path.join(root, 'index.html')
s = open(path, encoding='utf8').read()

for k, v in counts.items():
    s = re.sub(r'(<b data-count="%s">)\d+(</b>)' % k, r'\g<1>%d\g<2>' % v, s)

picks = []
for f in P.get('featured', [])[:3]:
    g = next((x for x in games if x['id'] == f['id']), None)
    if g: picks.append((f, g))
start = ''
if picks:
    start = '<h3 class="start-title">If you only open three</h3><div class="start-row">' + ''.join(
        '<button class="start-card" data-id="%s" aria-label="Open %s"><span class="start-pic">%s</span>'
        '<span class="start-text"><b>%s</b><span>%s</span></span></button>' % (
            e(g['id']), e(g['title']),
            ('<img loading="lazy" src="%s" alt="" />' % e(g['mediaPath'] + g['banner'])) if g.get('banner') else '',
            e(g['title']), e(f['why'])) for f, g in picks) + '</div>'

s = re.sub(r'<div class="start" id="start-here"[^>]*>.*?</div>(?=\s*\n)' if False else r'<div class="start" id="start-here"[^>]*>(?:<!--prerender:start-->.*?<!--/prerender:start-->)?</div>',
           '<div class="start" id="start-here"><!--prerender:start-->%s<!--/prerender:start--></div>' % start, s, flags=re.S)

lines = []
for g in sorted(games, key=lambda x: (-int(x.get('dateRange') or 0), -(x.get('month') or 0))):
    links = []
    if g.get('itchUrl'): links.append('<a href="%s">itch.io</a>' % e(g['itchUrl']))
    if g.get('gitUrl'): links.append('<a href="%s">source</a>' % e(g['gitUrl']))
    lines.append('<li><b>%s</b> (%s, %s): %s %s</li>' % (e(g['title']), e(g['engine']), e(g.get('dates') or g.get('dateRange')), e(g['description']), ' '.join(links)))
block = '<!--prerender:games--><noscript><ul>%s</ul></noscript><!--/prerender:games-->' % ''.join(lines)
if '<!--prerender:games-->' in s:
    s = re.sub(r'<!--prerender:games-->.*?<!--/prerender:games-->', lambda m: block, s, flags=re.S)
else:
    s = s.replace('<div id="game-grid" class="game-grid"></div>', '<div id="game-grid" class="game-grid"></div>\n        ' + block)

open(path, 'w', encoding='utf8').write(s)
print('prerendered:', counts, '+', len(picks), 'featured cards +', len(lines), 'games in the plain list')
