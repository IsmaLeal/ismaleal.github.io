#!/usr/bin/env python3
"""Builds the data of the PhD Diary page (diary/data/) from the LaTeX notes of the diary.

The notes stay as they are written: one .tex file per day, listed in main.tex. This script
turns them into what the page reads. The page itself (../index.html, ../js/) has no build step.

What it does
  1. Reads main.tex of the notes: which days are in the diary (its \\subfile lines that are not
     commented out, in that order), the macros (\\newcommand) and the colours (\\definecolor).
  2. Prepares each day for pandoc: comments out, \\subfix out, figures replaced by tokens, layout
     commands out, the step environment and \\key (the two things the diary defines itself),
     numbered equations given their number, nested tabulars flattened.
  3. Runs pandoc once on all the days together (LaTeX -> HTML, maths left as TeX for KaTeX,
     citations numbered by tools/numeric.csl), so that figures, equations and references carry
     the same numbers as in the PDF of the diary. If pandoc stops on an error, it runs again
     day by day: the days that convert are built, the others are named in the report.
  4. Cuts the result into days and finishes each one: empty sections out, headings moved down to
     h4-h6, every anchor prefixed with the id of its day, maths adapted to KaTeX, tables wrapped,
     the references cited in the day listed at its end.
  5. Publishes the figures: a PNG no wider than FIGURE_WIDTH for each (a PDF figure is drawn at
     that width, and the PDF itself is copied next to it, to open at full size).
  6. Publishes the interactive files: a path to an .html file written in the notes inside
     \\texttt{...} (or listed under "attach" in ../curation.toml) is copied to data/attach/ and
     shown in the page inside a frame. Videos (.mp4, .webm) listed under "attach" likewise.
  7. Adds the hand-written texts of ../curation.toml (the lead, the glossary, a summary per week,
     a title and a summary per day, captions for figures without one) and writes data/diary.json.
  8. If node is installed, compiles every formula with the site's own KaTeX and reports the
     ones that fail. Prints a report: what was built and everything that needs a look.

How to run (Python 3.11 or later; pandoc 3 or later)
    python3 -m venv ~/.cache/diary-build/venv
    ~/.cache/diary-build/venv/bin/pip install beautifulsoup4 pillow pypandoc_binary pymupdf
    ~/.cache/diary-build/venv/bin/python diary/tools/build_diary.py
  pypandoc_binary brings pandoc and pymupdf draws PDF figures; neither is needed when the
  programs pandoc and pdftoppm are installed (the script uses those first).
Options
    --notes DIR      the folder of the notes, the one with main.tex (default: NOTES below)
    --out DIR        where the data go (default: ../data, next to this folder)
    --curation FILE  the hand-written texts (default: ../curation.toml)
    --fallback DIR   where to look, by file name, for a figure or an interactive file whose
                     path in the notes does not exist on this computer

The data (../js/ reads them; every path is relative to the folder of the page, diary/)
  diary.json, a JSON object:
    format      1
    built       the day of the build, "2026-12-10"
    lead        HTML: the sentence under the title of the page (curation.toml)
    glossary    [[term, meaning], ...], HTML each (curation.toml)
    colors      {name: "#RRGGBB"}: the colours main.tex defines; maths coloured with one of them
                carries the class dcolor-<name>, which the page colours
    weeks       newest first: [{id, from, to, summary, days}], id "2026-W50" (ISO week), from
                its Monday to its Sunday; days, newest first:
                [{id, date, title, summary, figures, attachments, notes}]
                  id           "2026-12-10", from the name of the .tex file; a suffix stays:
                               2026_12_08_fullderivation.tex -> "2026-12-08-fullderivation"
                  title, summary  HTML (curation.toml), "" when not written yet
                  figures      [{src, width, height, caption, full, kind}], the cover first;
                               full is the file to open at full size, kind "image" or "pdf"
                  attachments  [{kind, src, caption}], kind "html", "video" or "image"
                  notes        "data/days/<id>.html", or "" when the day could not be converted
  days/<id>.html   the full notes of a day, an HTML fragment:
                   headings h4 to h6; maths as TeX inside <span class="math inline"> and
                   <span class="math display">, where \\htmlClass{dkey}{...} is a highlighted
                   result and \\htmlClass{dcolor-<name>}{...} a piece in a colour of main.tex;
                   a figure as <figure><a class="zoom" href="full size" data-kind="image|pdf">
                   <img></a><figcaption>; an interactive file or a video as
                   <figure class="embed">; <div class="smallprint">, <div class="step">,
                   <div class="tablewrap"> around a table, <div class="refs"> for the references
                   cited in the day; every anchor as id="<day id>--<name>"
  fig/, attach/    the figures and the interactive files
  Every file of data/ belongs to this script: files of data/days, data/fig and data/attach that
  a build no longer writes are deleted at its end.
"""

import argparse
import colorsys
import datetime
import html
import json
import re
import shutil
import subprocess
import sys
import tempfile
import tomllib
from pathlib import Path

from bs4 import BeautifulSoup, NavigableString, Tag
from PIL import Image

HERE = Path(__file__).resolve().parent
PAGE = HERE.parent                       # the folder of the page: diary/
SITE = PAGE.parent                       # the repository
NOTES = Path('/home/isma/todisimo/studies/7.0_epfl/year2/academic/my_notes')

FIGURE_WIDTH = 2000        # pixels: a wider figure is scaled down to this
KATEX = SITE / 'outreach' / 'vendor' / 'katex' / 'katex.min.js'
MARK = 'DIARYDAY{}MARK'    # a paragraph of its own before each day in what pandoc reads
FIGURE_TOKEN = 'DIARYFIG{}.png'
BREAK_TOKEN = 'DIARYBREAK'

IMAGE_TYPES = ('.png', '.jpg', '.jpeg', '.gif', '.webp')
VIDEO_TYPES = ('.mp4', '.webm')
MATH_ENVIRONMENTS = ('equation', 'align', 'gather', 'multline', 'alignat', 'flalign',
                     'eqnarray', 'displaymath', 'math')
NUMBERED_ENVIRONMENTS = ('equation', 'align', 'gather', 'multline', 'alignat', 'flalign')
SIZE_COMMANDS = ('tiny', 'scriptsize', 'footnotesize', 'small', 'normalsize', 'large', 'Large',
                 'LARGE', 'huge', 'Huge')
SMALL_SIZES = ('tiny', 'scriptsize', 'footnotesize', 'small')
MONTHS = ('jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec')

# The commands that pandoc understands outside maths, or that this script deals with. Any other
# command found outside maths is named in the report: pandoc drops what it does not know, with
# what the command holds, and says nothing.
KNOWN_COMMANDS = set('''
    section subsection subsubsection paragraph subparagraph textbf textit emph texttt textsc
    textrm textsf underline item begin end label ref eqref pageref cite nocite hyperref href url
    includegraphics caption centering hline newline par quad qquad footnote noindent smallskip
    medskip bigskip dots ldots LaTeX TeX textasciitilde textbackslash multicolumn cline toprule
    midrule bottomrule bfseries itshape ttfamily rmfamily sffamily mdseries upshape linewidth
    textwidth dkey nonumber notag ss ae oe o l i j
'''.split())

report = []     # lines for the end of the run: everything that needs a look
text_formulas = []   # the formulas of curation.toml, checked with those of the notes


def warn(day, message):
    report.append(f'{day}: {message}' if day else message)


# ---------------------------------------------------------------- reading LaTeX

def comment_start(line):
    """Where the comment of a line begins (the first % that no backslash escapes), or None."""
    for match in re.finditer('%', line):
        before = line[:match.start()]
        backslashes = len(before) - len(before.rstrip('\\'))
        if backslashes % 2 == 0:
            return match.start()
    return None


def strip_comments(tex):
    """tex without its comments. A line that was only a comment disappears whole, so that it
    does not become an empty line (which would end a paragraph). Verbatim text is left alone."""
    kept = []
    verbatim = False
    for line in tex.split('\n'):
        if verbatim:
            kept.append(line)
            verbatim = '\\end{verbatim}' not in line
            continue
        if '\\begin{verbatim}' in line:
            kept.append(line)
            verbatim = '\\end{verbatim}' not in line
            continue
        cut = comment_start(line)
        if cut is None:
            kept.append(line)
        elif line[:cut].strip():
            kept.append(line[:cut])
    return '\n'.join(kept)


def read_group(tex, start):
    """tex[start] is '{'. Returns what lies between it and its matching '}', and the index
    just after that '}'."""
    depth = 0
    i = start
    while i < len(tex):
        char = tex[i]
        if char == '\\':
            i += 2
            continue
        if char == '{':
            depth += 1
        elif char == '}':
            depth -= 1
            if depth == 0:
                return tex[start + 1:i], i + 1
        i += 1
    raise ValueError('a { without its }: ' + tex[start:start + 60].replace('\n', ' '))


def replace_command(tex, name, arguments, replacement, optional=False):
    """Every \\name{a}{b}... of tex (with `arguments` groups in braces; a * after the name and,
    with optional=True, one [...] before the groups are skipped) replaced by
    replacement(a, b, ...). A use without its groups is left as it is."""
    pattern = re.compile(r'\\' + re.escape(name) + r'\*?(?![A-Za-z@])')
    result = []
    position = 0
    while True:
        match = pattern.search(tex, position)
        if not match:
            break
        i = match.end()
        if optional:
            bracket = re.compile(r'\s*\[[^\]]*\]').match(tex, i)
            if bracket:
                i = bracket.end()
        groups = []
        try:
            for _ in range(arguments):
                while i < len(tex) and tex[i] in ' \t\n':
                    i += 1
                if i >= len(tex) or tex[i] != '{':
                    raise ValueError
                group, i = read_group(tex, i)
                groups.append(group)
        except ValueError:
            result.append(tex[position:match.end()])
            position = match.end()
            continue
        result.append(tex[position:match.start()])
        result.append(replacement(*groups))
        position = i
    result.append(tex[position:])
    return ''.join(result)


MATH_BEGIN = re.compile(r'\\begin\{(' + '|'.join(MATH_ENVIRONMENTS) + r')(\*?)\}')
TEXT_IN_MATH = re.compile(r'\\(text|mbox|hbox|textrm|textbf|textit|texttt|textsf)\s*\{')


def dollar_end(tex, start, double):
    """The index just after the $ (or $$) that closes the maths starting at `start`."""
    i = start
    while i < len(tex):
        if tex[i] == '\\':
            group = TEXT_IN_MATH.match(tex, i)
            if group:           # a $ inside \text{...} does not close the maths
                try:
                    i = read_group(tex, group.end() - 1)[1]
                    continue
                except ValueError:
                    pass
            i += 2
            continue
        if tex[i] == '$':
            if not double:
                return i + 1
            if tex.startswith('$$', i):
                return i + 2
        i += 1
    return len(tex)


def split_math(tex):
    """tex cut where maths begins and ends: [(is_maths, piece), ...]."""
    pieces = []
    text_start = 0
    i = 0

    def cut(end_of_text, end_of_math):
        if end_of_text > text_start:
            pieces.append((False, tex[text_start:end_of_text]))
        pieces.append((True, tex[end_of_text:end_of_math]))

    while i < len(tex):
        end = None
        if tex[i] == '\\':
            environment = MATH_BEGIN.match(tex, i)
            if environment:
                closing = '\\end{' + environment.group(1) + environment.group(2) + '}'
                found = tex.find(closing, environment.end())
                end = len(tex) if found < 0 else found + len(closing)
            elif tex.startswith('\\[', i) or tex.startswith('\\(', i):
                found = tex.find('\\]' if tex[i + 1] == '[' else '\\)', i + 2)
                end = len(tex) if found < 0 else found + 2
            else:
                i += 2
                continue
        elif tex[i] == '$':
            double = tex.startswith('$$', i)
            end = dollar_end(tex, i + (2 if double else 1), double)
        if end is None:
            i += 1
            continue
        cut(i, end)
        text_start = i = end
    if text_start < len(tex):
        pieces.append((False, tex[text_start:]))
    return pieces


def split_top(tex, separator='\\\\'):
    """tex cut at each separator that is not inside braces or inside another environment:
    the rows of an align or a gather (separator \\\\, the default), the cells of a row (&)."""
    pieces = []
    depth = environments = start = i = 0
    while i < len(tex):
        if tex.startswith('\\begin{', i):
            environments += 1
            i += 7
        elif tex.startswith('\\end{', i):
            environments -= 1
            i += 5
        elif tex.startswith(separator, i):
            if depth == 0 and environments == 0:
                pieces.append(tex[start:i])
                start = i + len(separator)
            i += len(separator)
        elif tex[i] == '\\':
            i += 2
        else:
            depth += {'{': 1, '}': -1}.get(tex[i], 0)
            i += 1
    pieces.append(tex[start:])
    return pieces


# ---------------------------------------------------------------- main.tex

def read_main(notes):
    """What main.tex says: the day files in order, the macros to hand to pandoc, the colours,
    the bibliography file."""
    tex = strip_comments((notes / 'main.tex').read_text(encoding='utf-8'))
    preamble, _, body = tex.partition('\\begin{document}')
    preamble = replace_command(preamble, 'subfix', 1, lambda path: path)

    files = re.findall(r'\\subfile\{([^}]+)\}', body)

    # \newcommand{\name}[n]{definition}, kept whole. \key is not handed over: see prepare_day.
    macros = []
    names = set()
    for match in re.finditer(r'\\(?:re)?newcommand\*?\s*\{?\\([A-Za-z]+)\}?\s*(?:\[\d\])?\s*', preamble):
        end = match.end()
        if end < len(preamble) and preamble[end] == '{':
            end = read_group(preamble, end)[1]
            names.add(match.group(1))
            if match.group(1) != 'key':
                macros.append(preamble[match.start():end])

    colors = {name: '#' + value.upper() for name, value in
              re.findall(r'\\definecolor\{(\w+)\}\{HTML\}\{([0-9A-Fa-f]{6})\}', preamble)}
    bibliography = re.search(r'\\addbibresource\{([^}]+)\}', preamble)
    return {
        'files': files,
        'macros': '\n'.join(macros) + '\n',
        'macro_names': names,
        'colors': colors,
        'bibliography': notes / bibliography.group(1) if bibliography else None,
    }


def day_of_file(name):
    """('2026-12-08-fullderivation', date(2026, 12, 8)) from '4_dec/2026_12_08_fullderivation'."""
    stem = Path(name).stem
    match = re.fullmatch(r'(\d{4})_(\d{2})_(\d{2})(?:_(.+))?', stem)
    if not match:
        return None, None
    year, month, day, suffix = match.groups()
    date = datetime.date(int(year), int(month), int(day))
    return date.isoformat() + ('-' + suffix.replace('_', '-') if suffix else ''), date


# ---------------------------------------------------------------- one day, before pandoc

class Build:
    """What is gathered while the days are prepared and read again while they are finished."""

    def __init__(self):
        self.figures = []          # [{'day', 'folder', 'path'}], the index is the figure's token
        self.equations = 0         # the last equation number given
        self.labels = {}           # {label of a numbered equation: its number}
        self.figure_numbers = {}   # {label of a figure with a caption: its number}
        self.nocite = {}           # {day id: [keys named in \nocite]}


def number_equations(tex, build):
    """The numbered equations (align, equation, ... without a star) get the number LaTeX gives
    them, written out: the environment becomes its starred form and each numbered row ends in
    \\dnum{n}, which finish_math turns into the tag of the formula."""
    pattern = re.compile(r'\\begin\{(' + '|'.join(NUMBERED_ENVIRONMENTS) + r')\}')
    result = []
    position = 0
    while True:
        match = pattern.search(tex, position)
        if not match:
            break
        name = match.group(1)
        closing = '\\end{' + name + '}'
        end = tex.find(closing, match.end())
        if end < 0:
            break
        content = tex[match.end():end]
        rows = split_top(content) if name in ('align', 'gather', 'alignat', 'flalign') else [content]
        if len(rows) > 1 and not rows[-1].strip():
            rows.pop()
        numbered = []
        for row in rows:
            if re.search(r'\\(nonumber|notag)(?![A-Za-z])', row):
                numbered.append(re.sub(r'\\(nonumber|notag)(?![A-Za-z])', '', row))
                continue
            build.equations += 1
            for label in re.findall(r'\\label\{([^}]+)\}', row):
                build.labels[label] = build.equations
            numbered.append(row.rstrip() + f' \\dnum{{{build.equations}}}')
        result.append(tex[position:match.start()])
        result.append('\\begin{' + name + '*}' + '\\\\'.join(numbered) + '\\end{' + name + '*}')
        position = end + len(closing)
    result.append(tex[position:])
    return ''.join(result)


def flatten_nested_tabulars(tex):
    """A tabular inside a cell of another tabular (pandoc stops on it) becomes the plain content
    of the cell, its rows separated by line breaks."""
    innermost = re.compile(
        r'\\begin\{tabular\}(?:\[[^\]]*\])?\{(?:[^{}]|\{[^{}]*\})*\}'
        r'((?:(?!\\begin\{tabular\}).)*?)\\end\{tabular\}', re.S)
    position = 0
    while True:
        match = innermost.search(tex, position)
        if not match:
            return tex
        before = tex[:match.start()]
        if before.count('\\begin{tabular}') > before.count('\\end{tabular}'):
            rows = [row.replace('&', ' ').strip() for row in split_top(match.group(1))]
            flat = f' {BREAK_TOKEN} '.join(row for row in rows if row)
            tex = before + flat + tex[match.end():]
            position = 0
        else:
            position = match.end()


def small_print(tex):
    """{\\scriptsize ...} and the like become the environment smallprint (a <div> for the page);
    the size commands that are left are removed."""
    opening = re.compile(r'\{\s*\\(' + '|'.join(SMALL_SIZES) + r')(?![A-Za-z])')
    position = 0
    while True:
        match = opening.search(tex, position)
        if not match:
            break
        try:
            group, end = read_group(tex, match.start())
        except ValueError:
            position = match.end()
            continue
        inside = group[match.end() - match.start() - 1:]
        tex = (tex[:match.start()] + '\n\n\\begin{smallprint}\n' + inside
               + '\n\\end{smallprint}\n\n' + tex[end:])
        position = match.start() + 1
    return re.sub(r'\\(' + '|'.join(SIZE_COMMANDS) + r')(?![A-Za-z])', '', tex)


def prepare_day(day, folder, tex, build, main):
    """The LaTeX of one day as pandoc will read it."""
    tex = strip_comments(tex)
    if '\\begin{document}' in tex:
        tex = tex.partition('\\begin{document}')[2].rpartition('\\end{document}')[0]

    # verbatim text is set aside, so that nothing below reads it as LaTeX
    verbatims = []

    def set_aside(match):
        verbatims.append(match.group(0))
        return f'DIARYVERBATIM{len(verbatims) - 1}X'

    tex = re.sub(r'\\begin\{verbatim\}.*?\\end\{verbatim\}', set_aside, tex, flags=re.S)

    tex = replace_command(tex, 'subfix', 1, lambda path: path)
    tex = replace_command(tex, 'ifSubfilesClassLoaded', 2, lambda yes, no: '')

    def figure(path):
        build.figures.append({'day': day, 'folder': folder, 'path': path.strip()})
        return '\\includegraphics{' + FIGURE_TOKEN.format(len(build.figures) - 1) + '}'

    tex = replace_command(tex, 'includegraphics', 1, figure, optional=True)

    build.nocite.setdefault(day, [])
    for keys in re.findall(r'\\nocite\{([^}]+)\}', tex):
        build.nocite[day] += [key.strip() for key in keys.split(',')]

    # layout of the page of the PDF: no meaning on a web page
    for name, arguments in (('thispagestyle', 1), ('pagestyle', 1), ('setlength', 2), ('vspace', 1)):
        tex = replace_command(tex, name, arguments, lambda *groups: '')
    tex = re.sub(r'\\(clearpage|newpage|pagebreak|begingroup|endgroup|noindent)(?![A-Za-z])', '', tex)
    tex = small_print(tex)

    def spaces(length):
        """\\hspace{1.5em} as that many unbreakable spaces, two per em (indentation in tables)."""
        number = re.match(r'[\d.]+', length.strip())
        return '~' * max(1, round(2 * float(number.group(0)))) if number else '~'

    # the two things the diary defines for itself
    tex = replace_command(tex, 'begin{step}', 1, lambda title: '\\begin{step}\n\\paragraph{' + title + '}\n')
    pieces = []
    for is_math, piece in split_math(tex):
        if is_math:
            piece = re.sub(r'\\key(?![A-Za-z])', r'\\dkey', piece)
        else:
            piece = replace_command(piece, 'key', 1, lambda formula: '$\\dkey{' + formula + '}$')
            piece = replace_command(piece, 'hspace', 1, spaces)
        pieces.append(piece)
    tex = ''.join(pieces)

    tex = number_equations(tex, build)
    tex = flatten_nested_tabulars(tex)

    # what pandoc would drop without a word
    for is_math, piece in split_math(tex):
        if is_math:
            continue
        for command in sorted(set(re.findall(r'\\([A-Za-z]+)', piece))):
            if command not in KNOWN_COMMANDS and command not in main['macro_names']:
                warn(day, f'\\{command} outside maths: pandoc may drop it and what it holds; check the page')

    return re.sub(r'DIARYVERBATIM(\d+)X', lambda match: verbatims[int(match.group(1))], tex)


# ---------------------------------------------------------------- pandoc

def pandoc_program():
    if shutil.which('pandoc'):
        return 'pandoc'
    try:
        import pypandoc
        return pypandoc.get_pandoc_path()
    except Exception:
        sys.exit('pandoc is not installed: see "How to run" at the top of this file')


def protect_titles(bibliography, folder):
    """A copy of the .bib file with every title inside one more pair of braces, so that pandoc
    writes the titles with the capitals they have in the file."""
    text = bibliography.read_text(encoding='utf-8')
    result = []
    position = 0
    for match in re.finditer(r'\btitle\s*=\s*', text):
        if match.start() < position or match.end() >= len(text) or text[match.end()] != '{':
            continue
        title, end = read_group(text, match.end())
        result.append(text[position:match.end()] + '{{' + title + '}}')
        position = end
    result.append(text[position:])
    copy = Path(folder) / 'references.bib'
    copy.write_text(''.join(result), encoding='utf-8')
    return copy


def run_pandoc(tex, bibliography):
    """The HTML pandoc makes of tex. Raises RuntimeError with pandoc's message when it fails."""
    command = [pandoc_program(), '--from=latex', '--to=html', '--katex', '--wrap=none']
    if bibliography:
        command += ['--citeproc', f'--bibliography={bibliography}', f'--csl={HERE / "numeric.csl"}',
                    '--metadata=link-citations:true']
    result = subprocess.run(command, input=tex, capture_output=True, text=True, encoding='utf-8')
    if result.returncode != 0:
        raise RuntimeError(result.stderr.strip())
    for line in result.stderr.strip().splitlines():
        warn('', 'pandoc: ' + line)
    return result.stdout


def convert(days, main, bibliography):
    """{day id: [the top elements of its HTML]} and the list of references, from one run of
    pandoc on all the days; day by day if that run fails."""

    def run(chosen):
        tex = main['macros'] + ''.join(
            f'\n\n{MARK.format(index)}\n\n{days[index]["tex"]}\n' for index in chosen)
        soup = BeautifulSoup(run_pandoc(tex, bibliography), 'html.parser')
        parts = {}
        current = None
        references = None
        for node in list(soup.children):
            text = node.get_text().strip() if isinstance(node, Tag) else ''
            match = re.fullmatch(MARK.format(r'(\d+)'), text) if isinstance(node, Tag) and node.name == 'p' else None
            if match:
                current = parts.setdefault(days[int(match.group(1))]['id'], [])
            elif isinstance(node, Tag) and node.get('id') == 'refs':
                references = node
            elif current is not None:
                current.append(node)
        return parts, references

    try:
        return run(range(len(days)))
    except RuntimeError as error:
        warn('', 'pandoc stopped on the days taken together, so each day was converted on its own '
                 '(the numbers of the references then start again in each day): '
                 + str(error).replace('\n', ' '))
    parts = {}
    references = None
    for index, day in enumerate(days):
        try:
            one, its_references = run([index])
            parts.update(one)
            references = references or its_references
        except RuntimeError as error:
            warn(day['id'], 'pandoc could not convert this day, its full notes are missing: '
                 + str(error).replace('\n', ' '))
    return parts, references


# ---------------------------------------------------------------- figures and attachments

def find_file(path, folder, notes, fallback):
    """The file that `path` of the notes names: as written, in the folder of the day, in the
    folder of the notes, or, by its name alone, in the fallback folder. None if nowhere."""
    path = Path(path)
    places = [path] if path.is_absolute() else [folder / path, notes / path]
    if fallback:
        places.append(fallback / path.name)
    for place in places:
        if place.is_file():
            return place
    return None


def is_fresh(target, source):
    return target.is_file() and target.stat().st_mtime >= source.stat().st_mtime


def draw_pdf(source, target):
    """The first page of a PDF as a PNG FIGURE_WIDTH pixels wide."""
    if shutil.which('pdftoppm'):
        subprocess.run(['pdftoppm', '-png', '-singlefile', '-scale-to-x', str(FIGURE_WIDTH),
                        '-scale-to-y', '-1', str(source), str(target.with_suffix(''))], check=True)
        return
    import fitz   # PyMuPDF
    page = fitz.open(source)[0]
    zoom = FIGURE_WIDTH / page.rect.width
    page.get_pixmap(matrix=fitz.Matrix(zoom, zoom)).save(target)


def publish_figure(source, name, out, written):
    """Puts the figure in out/fig/ and returns its entry for diary.json (without the caption)."""
    folder = out / 'fig'
    target = folder / (name + '.png')
    full = target
    kind = 'image'
    if source.suffix.lower() == '.pdf':
        if not is_fresh(target, source):
            draw_pdf(source, target)
        full = folder / (name + '.pdf')
        if not is_fresh(full, source):
            shutil.copyfile(source, full)
        kind = 'pdf'
    elif source.suffix.lower() in IMAGE_TYPES:
        if not is_fresh(target, source):
            with Image.open(source) as picture:
                picture = picture.convert('RGBA' if 'A' in picture.getbands() else 'RGB')
                if picture.width > FIGURE_WIDTH:
                    height = round(picture.height * FIGURE_WIDTH / picture.width)
                    picture = picture.resize((FIGURE_WIDTH, height), Image.LANCZOS)
                picture.save(target, optimize=True)
    else:
        return None
    written.update({target, full})
    with Image.open(target) as picture:
        width, height = picture.size
    relative = lambda path: 'data/' + path.relative_to(out).as_posix()
    return {'src': relative(target), 'width': width, 'height': height,
            'full': relative(full), 'kind': kind}


def publish_attachment(source, day, out, written):
    """Copies an interactive file, a video or a picture to out/attach/; returns (kind, path)."""
    kind = ('html' if source.suffix.lower() in ('.html', '.htm')
            else 'video' if source.suffix.lower() in VIDEO_TYPES
            else 'image' if source.suffix.lower() in IMAGE_TYPES else None)
    if kind is None:
        return None, None
    target = out / 'attach' / f'{day}-{source.name}'
    if not is_fresh(target, source):
        shutil.copyfile(source, target)
    written.add(target)
    megabytes = target.stat().st_size / 1e6
    if megabytes > 10:
        warn(day, f'{source.name} weighs {megabytes:.0f} MB: every visitor who opens it downloads that')
    return kind, 'data/' + target.relative_to(out).as_posix()


def embed_html(soup, kind, src, caption_html):
    """The element that shows an attachment inside the full notes."""
    figure = soup.new_tag('figure', attrs={'class': 'embed'})
    if kind == 'html':
        figure.append(soup.new_tag('iframe', attrs={'src': src, 'loading': 'lazy', 'title': 'interactive figure'}))
    elif kind == 'video':
        figure.append(soup.new_tag('video', attrs={'src': src, 'controls': '', 'preload': 'metadata'}))
    else:
        figure.append(soup.new_tag('img', attrs={'src': src, 'loading': 'lazy', 'alt': ''}))
    caption = soup.new_tag('figcaption')
    if caption_html:
        caption.append(BeautifulSoup(caption_html + ' ', 'html.parser'))
    if kind != 'image':
        link = soup.new_tag('a', attrs={'class': 'alone', 'href': src, 'target': '_blank', 'rel': 'noopener'})
        link.string = 'open on its own'
        caption.append(link)
    figure.append(caption)
    return figure


# ---------------------------------------------------------------- one day, after pandoc

def inline_html(text):
    """A text of curation.toml as HTML: plain text, with the maths between $...$ left as TeX
    inside <span class="math inline">."""
    parts = []
    for is_math, piece in split_math(text or ''):
        if is_math:
            formula = piece.strip('$').strip()
            text_formulas.append({'day': 'curation.toml', 'tex': formula, 'display': False})
            parts.append('<span class="math inline">' + html.escape(formula, quote=False) + '</span>')
        else:
            parts.append(html.escape(piece, quote=False))
    return ''.join(parts).strip()


def cases_star(tex):
    """cases* (mathtools: its second column is text) written as cases, which KaTeX knows."""

    def as_cases(match):
        rows = []
        for row in split_top(match.group(1)):
            cells = split_top(row, '&')
            rows.append(cells[0] + ''.join('& \\text{' + cell.strip() + '}' for cell in cells[1:]))
        return '\\begin{cases}' + '\\\\'.join(rows) + '\\end{cases}'

    return re.sub(r'\\begin\{cases\*\}(.*?)\\end\{cases\*\}', as_cases, tex, flags=re.S)


def finish_math(tex, display, colors):
    """A formula of the notes as KaTeX reads it."""
    tex = re.sub(r'\\coloneq(?![A-Za-z])', r'\\coloneqq', tex)      # ":=" in the PDF (mathtools)
    tex = re.sub(r'\\label\{[^}]*\}', '', tex)
    tex = re.sub(r'\\dkey(?![A-Za-z])', r'\\htmlClass{dkey}', tex)
    for name in colors:
        tex = tex.replace('\\textcolor{' + name + '}', '\\htmlClass{dcolor-' + name + '}')
    tex = cases_star(tex)
    numbers = re.findall(r'\\dnum\{(\d+)\}', tex)
    if len(numbers) == 1 or (numbers and not display):
        tex = re.sub(r'\s*\\dnum\{\d+\}', '', tex).rstrip() + ' \\tag{' + numbers[0] + '}'
    elif numbers:       # several numbered rows: KaTeX tags the rows of align*, not of aligned
        tex = tex.replace('{aligned}', '{align*}').replace('{gathered}', '{gather*}')
        tex = re.sub(r'\\dnum\{(\d+)\}', r'\\tag{\1}', tex)
    return tex.strip()


def prune_empty_sections(fragment):
    """Removes each heading with nothing under it before the next heading of its level or
    above (the diary's template gives every day the same subsections; most stay empty)."""
    for _ in range(4):      # a section whose only content was an empty subsection empties in turn
        headings = fragment.find_all(re.compile(r'^h[1-6]$'))
        removed = False
        for heading in headings:
            level = int(heading.name[1])
            empty = True
            for sibling in heading.next_siblings:
                if isinstance(sibling, NavigableString):
                    if sibling.strip():
                        empty = False
                        break
                    continue
                if re.fullmatch(r'h[1-6]', sibling.name or '') and int(sibling.name[1]) <= level:
                    break
                empty = False
                break
            if empty:
                heading.decompose()
                removed = True
        if not removed:
            return


def finish_day(day, nodes, build, main, anchors, title_anchors, references, figure_entries,
               attach_sources, args, written):
    """The HTML fragment of the full notes of a day, from what pandoc made of it."""
    soup = BeautifulSoup('', 'html.parser')
    for node in nodes:
        soup.append(node.extract())

    # the day's own heading: the page writes the date itself
    title = soup.find('h1')
    if title:
        day['heading'] = title.get_text(' ', strip=True)
        title.decompose()
    prune_empty_sections(soup)
    for heading in soup.find_all(re.compile(r'^h[1-6]$')):
        heading.name = 'h' + str(min(6, int(heading.name[1]) + 2))
        if heading.get('id') not in day['linked']:
            heading.attrs.pop('id', None)
        heading.attrs.pop('class', None)
    for section in soup.find_all('section'):      # what pandoc makes of a step: a <div> for the page
        section.name = 'div'
        if section.get('id') not in day['linked']:
            section.attrs.pop('id', None)

    # figures
    figures = []
    number = 0          # of the figure within the day, counted as curation.toml counts them
    for image in soup.find_all('img'):
        match = re.fullmatch(FIGURE_TOKEN.format(r'(\d+)'), image.get('src', ''))
        if not match:
            continue
        number += 1
        entry = figure_entries[int(match.group(1))]
        holder = image.find_parent('figure')
        caption = holder.find('figcaption') if holder else None
        caption_html = caption.decode_contents().strip() if caption else ''
        if holder is not None and holder.get('data-number'):     # its number, as in the PDF
            label = soup.new_tag('span', attrs={'class': 'fignum'})
            label.string = f'Figure {holder["data-number"]}: '
            caption.insert(0, label)
            del holder['data-number']
        if entry is None:
            path = build.figures[int(match.group(1))]['path']
            missing = soup.new_tag('p', attrs={'class': 'missing'})
            missing.string = f'Figure not found when the page was built: {path}'
            image.replace_with(missing)
            continue
        if not caption_html:
            caption_html = inline_html(day['curation'].get('captions', {}).get(str(number), ''))
        figures.append({**entry, 'caption': caption_html})
        image.attrs = {'src': entry['src'], 'width': str(entry['width']), 'height': str(entry['height']),
                       'loading': 'lazy', 'alt': BeautifulSoup(caption_html, 'html.parser').get_text() or 'figure'}
        link = soup.new_tag('a', attrs={'class': 'zoom', 'href': entry['full'], 'data-kind': entry['kind']})
        image.wrap(link)
        if holder is None:
            holder = soup.new_tag('figure')
            link.wrap(holder)
            if holder.parent.name == 'p' and not holder.parent.get_text(strip=True):
                holder.parent.replace_with(holder)

    # interactive files: a path to an .html file inside \texttt{...}
    attachments = []
    for code in soup.find_all('code'):
        path = code.get_text().strip()
        if code.find_parent('pre') or not re.search(r'\.html?$', path, re.I) or re.match(r'https?:', path):
            continue
        source = find_file(path, day['folder'], args.notes, args.fallback)
        if source is None:
            warn(day['id'], f'interactive file not found, its path stays as text: {path}')
            continue
        kind, src = publish_attachment(source, day['id'], args.out, written)
        attachments.append({'kind': kind, 'src': src, 'caption': html.escape(source.name)})
        figure = embed_html(soup, kind, src, '')
        paragraph = code.find_parent('p')
        if paragraph and paragraph.get_text(strip=True).rstrip('.') == path:
            paragraph.replace_with(figure)
        else:
            (paragraph or code).insert_after(figure)

    # attachments listed in curation.toml: at the end of the notes
    for item in attach_sources:
        kind, src = publish_attachment(item['source'], day['id'], args.out, written)
        if kind is None:
            warn(day['id'], f'cannot show this kind of file: {item["source"]}')
            continue
        attachments.append({'kind': kind, 'src': src, 'caption': item['caption']})
        soup.append(embed_html(soup, kind, src, item['caption']))

    # maths
    for span in soup.find_all('span', class_='math'):
        display = 'display' in span.get('class', [])
        source = span.get_text()
        label = re.search(r'\\label\{([^}]+)\}', source)
        if label and label.group(1) in build.labels:
            span['id'] = label.group(1)
        span.string = finish_math(source, display, main['colors'])
        day['formulas'].append({'tex': span.string, 'display': display})

    # references to numbered equations and figures: the numbers of the PDF
    for link in soup.find_all('a', attrs={'data-reference-type': True}):
        label = link.get('data-reference')
        if label in build.labels:
            number = str(build.labels[label])
            link.string = f'({number})' if link['data-reference-type'] == 'eqref' else number
        elif label in build.figure_numbers:
            link.string = str(build.figure_numbers[label])
        for attribute in ('data-reference-type', 'data-reference'):
            del link[attribute]

    # verbatim text: the indentation of the .tex file is not part of it
    for block in soup.select('pre code'):
        lines = block.get_text().split('\n')
        indents = [len(line) - len(line.lstrip()) for line in lines if line.strip()]
        cut = min(indents) if indents else 0
        block.string = '\n'.join(line[cut:] for line in lines).strip('\n')

    for table in soup.find_all('table'):
        table.wrap(soup.new_tag('div', attrs={'class': 'tablewrap'}))
    for element in soup.find_all(style=True):
        del element['style']
    for text in soup.find_all(string=re.compile(BREAK_TOKEN)):
        pieces = []
        for index, piece in enumerate(str(text).split(BREAK_TOKEN)):
            if index:
                pieces.append(soup.new_tag('br'))
            pieces.append(NavigableString(piece))
        text.replace_with(*pieces)

    # the references cited in the day, at its end
    cited = []
    for citation in soup.find_all('span', class_='citation'):
        cited += citation.get('data-cites', '').split()
    cited += build.nocite.get(day['id'], [])
    if references is not None and cited:
        listed = [entry for entry in references.find_all('div', class_='csl-entry')
                  if entry.get('id', '')[4:] in cited]
        if listed:
            heading = soup.new_tag('h4')
            heading.string = 'References'
            block = soup.new_tag('div', attrs={'class': 'refs'})
            for entry in listed:
                copy = BeautifulSoup(str(entry), 'html.parser').div
                copy.attrs = {'class': 'csl-entry', 'id': entry['id']}
                block.append(copy)
            soup.append(heading)
            soup.append(block)

    # anchors: every id gets the id of its day in front; every link goes where its anchor is
    for element in soup.find_all(id=True):
        element['id'] = f'{day["id"]}--{element["id"]}'
    for link in soup.find_all('a', href=re.compile(r'^#')):
        name = link['href'][1:]
        if name.startswith('ref-'):
            link['href'] = f'#{day["id"]}--{name}'
        elif name in title_anchors:
            link['href'] = '#' + title_anchors[name]
        elif name in anchors:
            link['href'] = f'#{anchors[name]}--{name}'
        else:
            warn(day['id'], f'a link to "{name}", which no day of the diary defines')
    for link in soup.find_all('a', href=re.compile(r'^https?:')):
        link['target'] = '_blank'
        link['rel'] = 'noopener'

    day['figures'] = figures
    day['attachments'] = attachments
    return str(soup).strip() + '\n'


# ---------------------------------------------------------------- checks

def check_heading(day):
    """Says so when the date a day's \\section gives is not the date of its file name."""
    match = re.search(r'(\d{1,2})\s+([A-Za-z]{3})[a-z]*\.?\s+(\d{4})', day.get('heading', ''))
    if not match or match.group(2).lower() not in MONTHS:
        return
    written = datetime.date(int(match.group(3)), MONTHS.index(match.group(2).lower()) + 1, int(match.group(1)))
    if written != day['date']:
        warn(day['id'], f'its heading says "{day["heading"]}", its file name says {day["date"]:%d %b %Y}: '
                        'the page uses the file name')


def check_formulas(days):
    """Compiles every formula with the site's KaTeX (when node is installed) and reports the
    ones KaTeX refuses: the page would show their source in red."""
    if not shutil.which('node') or not KATEX.is_file():
        warn('', 'formulas not checked: node or the site\'s KaTeX is missing')
        return
    formulas = [{'day': day['id'], **formula} for day in days for formula in day['formulas']] + text_formulas
    script = (
        'const katex = require(process.argv[1]);'
        'const formulas = JSON.parse(require("fs").readFileSync(0, "utf8"));'
        'const bad = [];'
        'for (const f of formulas) { try { katex.renderToString(f.tex, { displayMode: f.display,'
        ' throwOnError: true, strict: "ignore", trust: true }); }'
        ' catch (error) { bad.push({ day: f.day, tex: f.tex, error: String(error.message) }); } }'
        'console.log(JSON.stringify(bad));')
    result = subprocess.run(['node', '-e', script, str(KATEX)], input=json.dumps(formulas),
                            capture_output=True, text=True, encoding='utf-8')
    if result.returncode != 0:
        warn('', 'formulas not checked: ' + result.stderr.strip().splitlines()[-1])
        return
    for bad in json.loads(result.stdout):
        warn(bad['day'], f'KaTeX refuses a formula ({bad["error"][:120]}): {bad["tex"][:80]}')
    return len(formulas)


# ---------------------------------------------------------------- the whole build

def main_build():
    parser = argparse.ArgumentParser(description='Builds diary/data/ from the LaTeX notes of the diary.')
    parser.add_argument('--notes', type=Path, default=NOTES)
    parser.add_argument('--out', type=Path, default=PAGE / 'data')
    parser.add_argument('--curation', type=Path, default=PAGE / 'curation.toml')
    parser.add_argument('--fallback', type=Path, default=None)
    args = parser.parse_args()
    args.notes = args.notes.resolve()
    args.out = args.out.resolve()
    if not (args.notes / 'main.tex').is_file():
        sys.exit(f'no main.tex in {args.notes}: give the folder of the notes with --notes')

    main = read_main(args.notes)
    curation = tomllib.loads(args.curation.read_text(encoding='utf-8')) if args.curation.is_file() else {}
    if not curation:
        warn('', f'no texts: {args.curation} is missing or empty')
    build = Build()

    # 1. the days, prepared
    days = []
    for name in main['files']:
        path = args.notes / (name if name.endswith('.tex') else name + '.tex')
        day_id, date = day_of_file(name)
        if day_id is None:
            warn('', f'{name}: not named YYYY_MM_DD.tex, left out')
            continue
        if not path.is_file():
            warn(day_id, f'main.tex lists {name}, but the file is not there')
            continue
        day = {'id': day_id, 'date': date, 'folder': path.parent, 'formulas': [], 'linked': set(),
               'curation': curation.get('days', {}).get(day_id, {})}
        day['tex'] = prepare_day(day_id, path.parent, path.read_text(encoding='utf-8'), build, main)
        days.append(day)
    listed = {day['id'] for day in days}
    left_out = [path.name for path in sorted(args.notes.glob('*/*.tex'))
                if day_of_file(path.name)[0] and day_of_file(path.name)[0] not in listed]
    for day_id in curation.get('days', {}):
        if day_id not in listed:
            warn('', f'curation.toml has texts for {day_id}, which is not a day of the diary')

    # 2. pandoc
    with tempfile.TemporaryDirectory() as folder:
        bibliography = (protect_titles(main['bibliography'], folder)
                        if main['bibliography'] and main['bibliography'].is_file() else None)
        parts, references = convert(days, main, bibliography)

    # 3. where every anchor is, before any link is rewritten
    anchors = {}
    title_anchors = {}
    for day in days:
        for node in parts.get(day['id'], []):
            if not isinstance(node, Tag):
                continue
            for element in [node] + node.find_all(id=True):
                if element.get('id'):
                    target = title_anchors if element.name == 'h1' else anchors
                    target[element['id']] = day['id']
    for label in build.labels:
        for day in days:
            if any(isinstance(node, Tag) and f'\\label{{{label}}}' in node.get_text()
                   for node in parts.get(day['id'], [])):
                anchors[label] = day['id']
    # the figures with a caption are numbered through the whole diary, as LaTeX numbers them
    numbered = 0
    for day in days:
        for node in parts.get(day['id'], []):
            if not isinstance(node, Tag):
                continue
            for figure in ([node] if node.name == 'figure' else []) + node.find_all('figure'):
                caption = figure.find('figcaption')
                if caption and caption.get_text(strip=True):
                    numbered += 1
                    figure['data-number'] = str(numbered)
                    if figure.get('id'):
                        build.figure_numbers[figure['id']] = numbered
    linked = set()
    for nodes in parts.values():
        for node in nodes:
            if isinstance(node, Tag):
                linked.update(link['href'][1:] for link in node.find_all('a', href=re.compile(r'^#')))
    for day in days:
        day['linked'] = linked

    # 4. figures, then each day finished and written
    written = set()
    for folder in ('days', 'fig', 'attach'):
        (args.out / folder).mkdir(parents=True, exist_ok=True)
    counts = {}
    figure_entries = []
    for figure in build.figures:
        counts[figure['day']] = counts.get(figure['day'], 0) + 1
        source = find_file(figure['path'], figure['folder'], args.notes, args.fallback)
        entry = publish_figure(source, f'{figure["day"]}-{counts[figure["day"]]}', args.out, written) if source else None
        if entry is None:
            warn(figure['day'], f'figure not found (or not a picture): {figure["path"]}')
        figure_entries.append(entry)

    for day in days:
        attach_sources = []
        for item in day['curation'].get('attach', []):
            item = {'file': item} if isinstance(item, str) else item
            source = find_file(item['file'], day['folder'], args.notes, args.fallback)
            if source is None:
                warn(day['id'], f'attached file not found: {item["file"]}')
            else:
                attach_sources.append({'source': source, 'caption': inline_html(item.get('caption', ''))})
        day['notes'] = ''
        day['figures'] = []
        day['attachments'] = []
        if day['id'] in parts:
            fragment = finish_day(day, parts[day['id']], build, main, anchors, title_anchors, references,
                                  figure_entries, attach_sources, args, written)
            target = args.out / 'days' / (day['id'] + '.html')
            target.write_text(fragment, encoding='utf-8')
            written.add(target)
            day['notes'] = 'data/days/' + target.name
            check_heading(day)
        cover = day['curation'].get('cover')
        if isinstance(cover, int) and 1 <= cover <= len(day['figures']):
            day['figures'].insert(0, day['figures'].pop(cover - 1))
        for key in ('title', 'summary'):
            if not day['curation'].get(key):
                warn(day['id'], f'no {key} in curation.toml')

    # 5. diary.json: weeks newest first, their days newest first
    weeks = {}
    for day in days:
        year, week, weekday = day['date'].isocalendar()
        monday = day['date'] - datetime.timedelta(days=weekday - 1)
        week_id = f'{year}-W{week:02d}'
        entry = weeks.setdefault(week_id, {
            'id': week_id, 'from': monday.isoformat(), 'to': (monday + datetime.timedelta(days=6)).isoformat(),
            'summary': inline_html(curation.get('weeks', {}).get(week_id, {}).get('summary', '')), 'days': []})
        if not entry['summary'] and not entry['days']:
            warn('', f'no summary for the week {week_id} in curation.toml')
        entry['days'].insert(0, {
            'id': day['id'], 'date': day['date'].isoformat(),
            'title': inline_html(day['curation'].get('title', '')),
            'summary': inline_html(day['curation'].get('summary', '')),
            'figures': day['figures'], 'attachments': day['attachments'], 'notes': day['notes']})
    for week_id in curation.get('weeks', {}):
        if week_id not in weeks:
            warn('', f'curation.toml has a summary for the week {week_id}, which has no day')
    page = curation.get('page', {})
    diary = {
        'format': 1,
        'built': datetime.date.today().isoformat(),
        'lead': inline_html(page.get('lead', '')),
        'glossary': [[inline_html(term), inline_html(meaning)] for term, meaning in page.get('glossary', [])],
        'colors': main['colors'],
        'weeks': sorted(weeks.values(), key=lambda week: week['from'], reverse=True),
    }
    target = args.out / 'diary.json'
    target.write_text(json.dumps(diary, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')

    # 6. what this build did not write goes
    for folder in ('days', 'fig', 'attach'):
        for path in (args.out / folder).iterdir():
            if path.is_file() and path not in written:
                path.unlink()

    formulas = check_formulas(days)

    built = sum(1 for day in days if day['notes'])
    if left_out:
        print('In the notes but not in main.tex, so not in the diary: ' + ', '.join(left_out) + '\n')
    print(f'{built} of {len(days)} days built, in {len(weeks)} weeks; '
          f'{sum(len(day["figures"]) for day in days)} figures; '
          f'{sum(len(day["attachments"]) for day in days)} interactive files or videos; '
          f'{formulas if formulas is not None else "no"} formulas checked with KaTeX.')
    print(f'Written to {args.out}')
    if report:
        print(f'\nTo look at ({len(report)}):')
        for line in report:
            print('  - ' + line)


if __name__ == '__main__':
    main_build()
