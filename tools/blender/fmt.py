# fmt.py — переносит длинные строки Python: python tools/blender/fmt.py файл.py…  (предел 136 знаков, смысл кода не меняется)
import ast
import io
import sys
import tokenize

LIMIT = 136
BLOCK = ('if', 'for', 'while', 'with', 'def', 'else', 'elif', 'try', 'except', 'finally', 'class')


def scan(line):
    """Знаки на глубине 0 (';', ':', комментарий) и запятые с глубиной скобок."""
    semi, colon, note, commas, depth, lam, ops = [], None, None, [], 0, 0, []
    try:
        toks = list(tokenize.generate_tokens(io.StringIO(line).readline))
    except (tokenize.TokenError, IndentationError):
        return None
    fs = 0
    for t in toks:
        kind = tokenize.tok_name[t.type]
        fs += kind == 'FSTRING_START'
        fs -= kind == 'FSTRING_END'
        if fs or (t.start[0] > 1):
            continue
        s, at = t.string, t.start[1]
        if kind == 'COMMENT':
            note = at
        elif s in '([{' and s:
            depth += 1
        elif s in ')]}' and s:
            depth -= 1
        elif s == ',' and depth:
            commas.append((depth, at + 1))
        elif s in ('for', 'if', 'else', 'and', 'or', '+') and depth and kind in ('NAME', 'OP'):
            ops.append((depth, at))
        elif s == ';' and not depth:
            semi.append(at)
        elif s == 'lambda' and not depth:
            lam += 1
        elif s == ':' and not depth:
            if lam:
                lam -= 1
            elif colon is None:
                colon = at
    return semi, colon, note, commas, ops


def split(line):
    if len(line) <= LIMIT:
        return [line]
    body = line.lstrip()
    pad = line[: len(line) - len(body)]
    if body.startswith('#'):
        at = body.rfind(' ', 0, LIMIT - len(pad))
        return [pad + body[:at], *split(pad + '# ' + body[at + 1 :])]
    s = scan(body)
    if not s:
        return [line]
    semi, colon, note, commas, ops = s
    if note is not None:
        return [*split(pad + body[note:]), *split(pad + body[:note].rstrip())]
    word = body.split(None, 1)[0].rstrip(':')
    if word in BLOCK and colon is not None and body[colon + 1 :].strip():
        return [*split(pad + body[: colon + 1]), *split(pad + '    ' + body[colon + 1 :].strip())]
    if semi:
        out, a = [], 0
        for b in [*semi, len(body)]:
            if body[a:b].strip():
                out += split(pad + body[a:b].strip())
            a = b + 1
        return out
    room = LIMIT - len(pad)
    good = [(d, a) for d, a in commas + ops if 30 < a < room]
    if not good:
        return [line]
    top = min(d for d, _ in good)
    at = max(a for d, a in good if d == top)
    rest = body[at:].strip()
    return [pad + body[:at].rstrip(), *wrap(pad + '    ', rest)]


def wrap(pad, rest):
    """Продолжение внутри скобок: режем по запятым, не трогая строки."""
    out = []
    while len(pad + rest) > LIMIT:
        cut, quote = None, None
        for i, c in enumerate(rest[: LIMIT - len(pad)]):
            if quote:
                quote = None if c == quote else quote
            elif c in '\'"':
                quote = c
            elif c == ',' and i > 20:
                cut = i + 1
            elif rest[i : i + 5] == ' for ' and i > 20:
                cut = i
        if not cut:
            break
        out.append(pad + rest[:cut].rstrip())
        rest = rest[cut:].strip()
    return [*out, pad + rest]


for f in sys.argv[1:]:
    src = open(f, encoding='utf-8').read()
    res = '\n'.join(q for line in src.split('\n') for q in split(line))
    if ast.dump(ast.parse(src)) != ast.dump(ast.parse(res)):
        sys.exit(f'{f}: смысл изменился, файл не тронут')
    open(f, 'w', encoding='utf-8', newline='\n').write(res)
    long = [i for i, q in enumerate(res.split('\n'), 1) if len(q) > 140]
    print(f, res.count('\n'), 'строк', f'длинные: {long}' if long else '')
