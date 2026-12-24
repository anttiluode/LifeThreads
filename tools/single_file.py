"""Puts the viewer and one GEDCOM file into a single HTML page that opens with a double-click.

    python tools/single_file.py family.ged "Our family.html"
    python tools/single_file.py family.ged "To share.html" --hide-living

E-mail addresses, phone numbers, web links and photo links are always removed.
--hide-living also removes names, dates, places and notes of people who may be alive:
no death in the file and not known to be born over 100 years ago.
The page holds the family data itself, so treat it like the .ged file.
"""
import argparse, datetime, json, os, re

HERE = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')

def decode(b):
    if b[:2] in (b'\xff\xfe', b'\xfe\xff'): return b.decode('utf-16')
    try: return b.decode('utf-8-sig')
    except UnicodeDecodeError: return b.decode('cp1252', 'replace')

def records(text):
    rec = []
    for line in re.split(r'\r\n|\n|\r', text):
        if re.match(r'\s*0\s', line) and rec: yield rec; rec = []
        rec.append(line)
    if rec: yield rec

def strip(rec, drop):
    out, skip = [], None
    for line in rec:
        m = re.match(r'\s*(\d+)\s+(?:@[^@]+@\s+)?(\w+)', line)
        if m:
            lv = int(m[1])
            if skip is not None and lv > skip: continue
            skip = lv if m[2] in drop else None
        if skip is None: out.append(line)
    return out

def maybe_living(rec, year):
    s = '\n'.join(rec)
    if re.search(r'^\s*1 (DEAT|BURI)\b', s, re.M): return False
    m = re.search(r'^\s*1 (?:BIRT|CHR|BAPM)\b[^\n]*(?:\n\s*[2-9][^\n]*)*?\n\s*2 DATE [^\n]*?(\d{4})', s, re.M)
    return not m or int(m[1]) >= year - 100

def main():
    a = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    a.add_argument('ged'); a.add_argument('out'); a.add_argument('--hide-living', action='store_true')
    a.add_argument('--places', help='JSON file such as {"Pyhäjärvi": [60.53, 24.21]}')
    o = a.parse_args(); out, hidden, ids = [], 0, set(); year = datetime.date.today().year
    recs = list(records(decode(open(o.ged, 'rb').read())))
    for r in recs:
        m = re.match(r'\s*0\s+(@[^@]+@)\s+INDI', r[0])
        if m and o.hide_living and maybe_living(r, year): ids.add(m[1])
    for r in recs:
        head = re.match(r'\s*0\s+(?:(@[^@]+@)\s+)?(\w+)', r[0]); r = strip(r, {'EMAIL', 'PHON', 'WWW', 'FAX', 'OBJE', '_UID', '_UPD', 'FILE', '_PROJECT_GUID', '_EXPORTED_FROM_SITE_ID'})
        if head and head[2] == '_APART' and o.hide_living: continue
        if o.hide_living and head and head[1] in ids:
            hidden += 1; keep = [l for l in r[1:] if re.match(r'\s*1 (SEX|FAMS|FAMC) ', l)]; r = [r[0], '1 NAME Living person', *keep]
        elif o.hide_living and head and head[2] == 'FAM' and any(i in l for i in ids for l in r if re.match(r'\s*1 (HUSB|WIFE)', l)):
            r = [r[0]] + [l for l in r[1:] if re.match(r'\s*1 (HUSB|WIFE|CHIL) ', l)]
        elif o.hide_living and head and head[2] in ('NOTE', 'SOUR', 'SUBM', 'HEAD'): continue
        if head and head[2] in ('SUBM', 'SUBN'): continue
        out += [re.sub(r'[\w.+-]+@@?[\w-]+(\.[\w-]+)+', '', l) for l in r]
    js = lambda s: s.replace('</script', '<\\/script')
    page = open(os.path.join(HERE, 'index.html'), encoding='utf-8').read(); rd = lambda p: open(os.path.join(HERE, p), encoding='utf-8').read()
    page = page.replace('<link rel="stylesheet" href="style.css">', '<style>' + rd('style.css') + '</style>')
    data = 'window.MY_GED=' + json.dumps('\n'.join(out), ensure_ascii=False).replace('</', '<\\/').replace('<!--', '<\\!--') + ';'
    if o.places: data += 'window.MY_PLACES=' + json.dumps(json.load(open(o.places, encoding='utf-8')), ensure_ascii=False).replace('</', '<\\/') + ';'
    page = page.replace('<script src="data/sample.js"></script>\n', '')
    page = re.sub(r'<script src="([^"]+)"></script>', lambda m: ('<script>' + data + '</script>\n' if m[1].endswith('app.js') else '') + '<script>' + js(rd(m[1])) + '</script>', page)
    page = page.replace('<button id="s-sample">Show an invented family</button>', '<button id="s-sample" hidden></button>')
    open(o.out, 'w', encoding='utf-8', newline='\n').write(page)
    print(f'Wrote {o.out} ({len(page.encode())/1e6:.1f} MB)' + (f', {hidden} possibly living people hidden' if o.hide_living else ', INCLUDING living people'))
if __name__ == '__main__': main()
