"""Fills the tokenised Casey Model template with unit-plan.json.

Usage: python fill_template.py <unpacked-template-dir> <unit-plan.json>
Edits <dir>/word/document.xml in place (run merge_runs.py on the template first so every [[TOKEN]] sits in one run).
The template's layout, styles, header and footer are kept; only token text is replaced, the Stage 3 week block is copied once
per week, and unused lesson slots are removed with their "Lesson n:" labels.
"""
import json, random, re, sys
from xml.sax.saxutils import escape

d, plan_path = sys.argv[1], sys.argv[2]
P = json.load(open(plan_path, encoding='utf8'))
path = d + '/word/document.xml'
x = open(path, encoding='utf8').read()
used_ids = set(re.findall(r'w14:paraId="([0-9A-F]{8})"', x))


def new_id():
    while True:
        i = '%08X' % random.randint(0x10000000, 0x7FFFFFFF)
        if i not in used_ids:
            used_ids.add(i)
            return i


def fresh_ids(xml):
    xml = re.sub(r'w14:paraId="[0-9A-F]{8}"', lambda m: f'w14:paraId="{new_id()}"', xml)
    return re.sub(r'w14:textId="[0-9A-F]{8}"', lambda m: f'w14:textId="{new_id()}"', xml)


def para_bounds(xml, i):
    a = max(xml.rfind('<w:p ', 0, i), xml.rfind('<w:p>', 0, i))
    return a, xml.index('</w:p>', i) + 6


def runs_for(text, rpr):
    """'**Label:** rest' -> a bold run then a plain run, both based on rpr."""
    def run(t, bold):
        r = rpr
        if bold and '<w:b/>' not in r:
            r = (r.replace('</w:rPr>', '<w:b/><w:bCs/></w:rPr>') if r else '<w:rPr><w:b/><w:bCs/></w:rPr>')
        return f'<w:r>{r}<w:t xml:space="preserve">{escape(t)}</w:t></w:r>' if t else ''
    out, parts = '', re.split(r'(\*\*.+?\*\*)', text)
    for part in parts:
        out += run(part[2:-2], True) if part.startswith('**') else run(part, False)
    return out


def fill_para(xml, token, items):
    """Replace the paragraph holding [[token]] with one paragraph per item. Text before the token (a label) stays on the first."""
    i = xml.index(f'[[{token}]]')
    a, b = para_bounds(xml, i)
    p = xml[a:b]
    ra = p.rfind('<w:r>', 0, p.index(f'[[{token}]]'))
    rb = p.index('</w:r>', ra) + 6
    run = p[ra:rb]
    rpr = (re.search(r'<w:rPr>.*?</w:rPr>', run) or [''])[0] if '<w:rPr>' in run else ''
    t = re.search(r'<w:t[^>]*>(.*?)</w:t>', run).group(1)
    before, after = t.split(f'[[{token}]]')
    def keep(s):
        return f'<w:r>{rpr}<w:t xml:space="preserve">{s}</w:t></w:r>' if s else ''
    paras = []
    for k, item in enumerate(items):
        if k == 0:
            body = p[:ra] + keep(before) + runs_for(item, rpr) + (keep(after) if len(items) == 1 else '') + p[rb:]
        else:
            ppr = (re.search(r'<w:pPr>.*?</w:pPr>', p) or [''])[0] if '<w:pPr>' in p else ''
            head = p[:p.index('>') + 1]
            body = head + ppr + runs_for(item, rpr) + (keep(after) if k == len(items) - 1 else '') + '</w:p>'
            body = fresh_ids(body)
        paras.append(body)
    return xml[:a] + ''.join(paras) + xml[b:]


def sub_inline(xml, token, value):
    assert f'[[{token}]]' in xml, token
    return xml.replace(f'[[{token}]]', escape(value))


# ---- header and title
x = x.replace('<w:t xml:space="preserve"> UBD</w:t>', f'<w:t xml:space="preserve">{escape(P["title"])}</w:t>', 1)
for tok, key in [('YEAR_LEVEL', 'yearLevel'), ('TOPIC', 'topic'), ('TERM', 'term'), ('LENGTH', 'length'),
                 ('TASK_NAME', 'taskName'), ('TASK_WEIGHT', 'taskWeight'), ('TASK_DUE', 'taskDue')]:
    x = sub_inline(x, tok, P[key])

# ---- Stage 1 and 2
for tok, key in [('ESTABLISHED_GOALS', 'establishedGoals'), ('UNDERSTANDINGS', 'understandings'), ('ESSENTIAL_QUESTIONS', 'essentialQuestions'),
                 ('KNOWLEDGE', 'knowledge'), ('SKILLS', 'skills'), ('OTHER_EVIDENCE', 'otherEvidence'), ('TASK_CONDITIONS', 'taskConditions')]:
    x = fill_para(x, tok, P[key])

# ---- Stage 3: the three rows that hold the week tokens are the block to copy
i = x.index('[[WEEK_DATES]]')
r1 = x.rfind('<w:tr ', 0, i)
j = x.index('[[WEEK_SUCCESS]]')
r3 = x.index('</w:tr>', j) + 7
block = x[r1:r3]
assert block.count('<w:tr ') == 3, block.count('<w:tr ')

weeks = []
for w in P['weeks']:
    b = fresh_ids(block)
    b = fill_para(b, 'WEEK_DATES', w['dates'].split('\n'))
    b = fill_para(b, 'WEEK_LEARNING_INTENTIONS', w['intentions'])
    b = fill_para(b, 'WEEK_WWWEBI', [w['wwwebi']])
    for n in range(5, 0, -1):  # from the end, so earlier positions stay valid
        ti = b.index(f'[[WEEK_LESSON{n}]]')
        li = b.rfind(f'Lesson {n}: ', 0, ti)
        la, lb = para_bounds(b, li)
        if n <= len(w['lessons']):
            L = w['lessons'][n - 1]
            b = fill_para(b, f'WEEK_LESSON{n}', L['items'])
            b = b[:la] + b[la:lb].replace(f'Lesson {n}: </w:t>', f'Lesson {n}: {escape(L["title"])}</w:t>') + b[lb:]
        else:
            ta, tb = para_bounds(b, ti)
            b = b[:la] + b[lb:ta] + b[tb:]  # drop the label and the token paragraph, keep anything between
    b = fill_para(b, 'WEEK_SUCCESS', w['success'])
    b = fill_para(b, 'WEEK_ADJUSTMENTS', w['adjustments'])
    weeks.append(b)
x = x[:r1] + ''.join(weeks) + x[r3:]

# The template ends with three empty paragraphs after the last table; with six weeks they spill onto a blank last page.
# Word needs one paragraph after a table, so keep the first and drop the other empty ones.
tail_at = x.rindex('</w:tbl>') + len('</w:tbl>')
tail = x[tail_at:x.index('<w:sectPr', tail_at)]
paras = re.findall(r'<w:p[ >].*?</w:p>', tail, re.S)
if len(paras) > 1 and not any(re.search(r'<w:t[ >]', q) for q in paras):
    # the one kept paragraph is empty: make it 1 pt with no spacing so it can't push onto a new page by itself
    tiny = re.sub(r'<w:pPr>.*?</w:pPr>', '<w:pPr><w:spacing w:before="0" w:after="0" w:line="20" w:lineRule="exact"/><w:rPr><w:sz w:val="2"/><w:szCs w:val="2"/></w:rPr></w:pPr>', paras[0], count=1, flags=re.S)
    x = x[:tail_at] + tiny + x[tail_at + len(tail):]

left = re.findall(r'\[\[[A-Z0-9_]+\]\]', x)
assert not left, left
assert not re.search(r'Lesson [3-5]: </w:t>', x), 'empty lesson label left'
open(path, 'w', encoding='utf8').write(x)
print('filled', len(P['weeks']), 'weeks; no tokens left')
