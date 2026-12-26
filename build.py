#puts everything together into index.html
#run it with: python3 build.py
#add --separate if you also want one html file per theme
import base64
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent
#this fixes the old folder paths that only worked on one computer
sys.path.insert(0, str(ROOT / "content"))
sys.dont_write_bytecode = True
import content as words

#the order matters here, each file uses things from the ones before it
THEME_SCRIPTS = {
    "game": ["sprites", "world", "controls", "player", "crochet-break", "secret", "draw", "main"],
    "circuits": ["wires", "back", "parts", "secret", "main"],
    "crochet": ["stitches", "name", "patterns", "scarf", "project", "loose-yarn", "yarn-ball", "swatch", "sewing", "secret", "main"],
    "plants": ["leaves", "flowers", "garden", "vine", "soil", "seeds", "night", "secret", "main"],
}

#font name, weight, file
B612 = [("B612", "400", "b612.woff2"), ("B612", "700", "b612-bold.woff2")]
THEME_FONTS = {
    "game": [("Jersey 15", "400", "jersey-15.woff2"), *B612],
    "circuits": B612,
    "crochet": [
        ("Zilla Slab", "400", "zilla-slab.woff2"),
        ("Zilla Slab", "700", "zilla-slab-bold.woff2"),
    ],
    "plants": [("Piazzolla", "100 900", "piazzolla.woff2")],
}

#what each theme says in "Now see it ..."
THEME_INVITES = {
    "game": "Now play it as a video game",
    "circuits": "Now see it as a circuit board",
    "crochet": "Now see it in crochet",
    "plants": "Now see it as a garden",
}


def read(path):
    return (ROOT / path).read_text(encoding="utf-8")


#fonts and pictures get packed into the page so the site is one file that works anywhere
def pack(path, kind):
    data = base64.b64encode((ROOT / path).read_bytes()).decode()
    return f"data:{kind};base64,{data}"


def each(items, template):
    return "".join(template(item) for item in items)


#---- turning the words into html ----


def links():
    return each(words.LINKS, lambda link: f'<a href="{link["url"]}">{link["name"]}</a>')


def section(style, anchor, title, body):
    return (
        f'<section class="sec {style}" id="{anchor}" data-sec="{anchor}">'
        f"<h2>{title}</h2>{body}</section>"
    )


def highlights():
    rows = each(words.HIGHLIGHTS, lambda h: f'<li><b>{h["title"]}</b><span>{h["text"]}</span></li>')
    return section("hi", "highlights", "Highlights", f"<ul>{rows}</ul>")


def experience():
    def job(j):
        points = each(j["points"], lambda point: f"<li>{point}</li>")
        meta = f'Software engineering intern at {j["place"]}, {j["when"]}'
        return (
            f'<article><h3>{j["title"]}</h3><p class="meta">{meta}</p><ul>{points}</ul></article>'
        )

    return section("work", "experience", "Experience", f"<div>{each(words.EXPERIENCE, job)}</div>")


def leadership():
    def club(c):
        return (
            f'<article><h3>{c["title"]}</h3><p class="meta">{c["role"]}. {c["when"]}</p>'
            f'<p>{c["text"]}</p></article>'
        )

    return section("lead", "leadership", "Leadership", f"<div>{each(words.LEADERSHIP, club)}</div>")


def also_built():
    rows = each(
        words.ALSO_BUILT, lambda p: f'<li><a href="{p["url"]}">{p["name"]}</a><br>{p["text"]}</li>'
    )
    return section("more", "more", "Also built", f"<ul>{rows}</ul>")


def awards():
    rows = each(words.AWARDS, lambda a: f'<li>{a["title"]}<span>{a["year"]}</span></li>')
    return section("honors", "awards", "Awards and programs", f"<ul>{rows}</ul>")


def skills():
    school = words.SCHOOL
    first = f'<div><b>{school["name"]}</b>{school["degree"]} {school["classes"]}</div>'
    rows = each(words.SKILLS, lambda s: f'<div><b>{s["title"]}</b>{s["text"]}</div>')
    return section("skills", "skills", "Skills and school", f"<div>{first}{rows}</div>")


def hobbies(themes):
    return words.HOBBIES if len(themes) > 1 else words.HOBBIES_ALONE


#a small picture of the theme, the css for these is in look_css
def look_picture(theme):
    return f'<i class="look look-{theme}" aria-hidden="true"></i>'


#the four pictures in the intro, this fixes people not noticing the site has themes
def pick_a_look(themes, current):
    if len(themes) == 1:
        return ""
    buttons = each(
        themes,
        lambda t: f'<button data-theme="{t}" aria-pressed="{str(t == current).lower()}">'
        f"{look_picture(t)}<span>{t.capitalize()}</span></button>",
    )
    return f'<div class="looks" role="group" aria-label="Pick a look"><b>Pick a look</b>{buttons}</div>'


#four little pictures that light up when you find them
def hunt_slots():
    return f'<i class="slots" aria-hidden="true">{each(THEME_SCRIPTS, look_picture)}</i>'


#the button after the contact links, it always offers the next theme in the list
def next_look(themes, current):
    if len(themes) == 1:
        return ""
    theme = themes[(themes.index(current) + 1) % len(themes)]
    return (
        f'<button class="next-look" data-theme="{theme}" data-from-top>'
        f"{look_picture(theme)}<span>{THEME_INVITES[theme]}</span></button>"
        f'<p class="hunt">{hunt_slots()}<span></span></p>'
    )


#the theme html files say where each of these goes, like {{intro}}
def all_sections(themes, current):
    contact = f'<p class="go">{links()}</p>'
    looks = pick_a_look(themes, current)
    again = next_look(themes, current)
    return {
        "intro": f'<p class="who">{words.INTRO}</p><p class="now">{words.NOW}</p><div class="introline">{contact}{looks}</div>',
        "hi": highlights(),
        "work": experience(),
        "lead": leadership(),
        "more": also_built(),
        "honors": awards(),
        "skills": skills(),
        "contact": section("contact", "contact", "Say hello", f"<div>{contact}{again}</div>"),
        "next": again,
        "links": links(),
        "hobbies": hobbies(themes),
    }


#the page that opens when you click a project
def project_panel(p):
    pictures = each(
        p["images"],
        lambda i: f'<img src="{pack("assets/images/" + i["file"], "image/webp")}" alt="{i["alt"]}">',
    )
    points = each(p["points"], lambda point: f"<li>{point}</li>")
    if p["url"]:
        code = f'<p class="p"><a href="{p["url"]}">{p["name"]} code on GitHub</a></p>'
    else:
        code = '<p class="p">The code is private because it was built for a client.</p>'
    return (
        f'<div class="panel" id="p-{p["id"]}" role="dialog" aria-modal="true" aria-label="{p["name"]}">'
        '<div class="panel-in"><button class="close">Back to all projects</button>'
        f'<div class="cols{"" if pictures else " solo"}"><div><h2>{p["name"]}</h2>'
        f'<p class="p">{p["line"]} {p["long"]}</p><ul>{points}</ul>'
        f'<p class="p dim">{p["kind"]}, {p["when"]}<br>{p["stack"]}</p>{code}</div>'
        f'{f"""<div class="shots">{pictures}</div>""" if pictures else ""}</div></div></div>'
    )


#---- putting a theme together ----


#fills in a theme template, the part between the card comments gets repeated for each project
def theme_html(theme, themes):
    page = read(f"themes/{theme}/{theme}.html")
    before, card, after = re.split(r"<!--/?card-->", page)
    cards = ""
    for number, project in enumerate(words.PROJECTS):
        filled = card.replace("{i}", str(number))
        for key in ("id", "name", "when", "kind", "line", "win"):
            filled = filled.replace("{" + key + "}", project[key])
        cards += filled
    page = before + cards + after
    for name, html in all_sections(themes, theme).items():
        page = page.replace("{{" + name + "}}", html)
    #this catches typos in a template before they end up on the site
    missing = re.findall(r"{{\w+}}", page)
    if missing:
        sys.exit(f"{theme}.html asks for {missing} but nothing fills it in")
    return page


def theme_css(theme):
    return (
        read("shared/base.css") + read("shared/sections.css") + read(f"themes/{theme}/{theme}.css")
    )


#wraps a theme in a function so it can be started and stopped without leaving stuff running
def theme_script(theme, themes):
    files = "\n".join(read(f"themes/{theme}/{name}.js") for name in THEME_SCRIPTS[theme])
    return (
        f"{theme}: {{\ncss: {safe_json(theme_css(theme))},\nhtml: {safe_json(theme_html(theme, themes))},\n"
        "run(env) {\nconst { requestAnimationFrame, setTimeout, addEventListener } = env;\n"
        f"{read('shared/helpers.js')}\n{files}\nreturn {{ solidColour, wipe }};\n}},\n}}"
    )


#this fixes the browser thinking the script ended early when the text has a closing tag in it
def safe_json(text):
    return json.dumps(text, ensure_ascii=False).replace("</", "<\\/")


def font_css(themes):
    fonts = dict.fromkeys(font for theme in themes for font in THEME_FONTS[theme])
    return "".join(
        f'@font-face{{font-family:"{name}";font-weight:{weight};'
        f'src:url({pack("assets/fonts/" + file, "font/woff2")}) format("woff2")}}\n'
        for name, weight, file in fonts
    )


#the pictures live here once and every button points at them so the page stays small
def look_css(themes):
    if len(themes) == 1:
        return ""
    return each(
        themes,
        lambda t: f'.look-{t}{{background-image:url({pack(f"assets/images/look-{t}.webp", "image/webp")})}}\n',
    ) + (
        #the character wears the scarf everywhere once you find everything
        ".has-scarf .look-game{background-image:"
        f'url({pack("assets/images/look-game-scarf.webp", "image/webp")})}}\n'
    )


def theme_picker(themes):
    if len(themes) == 1:
        return ""
    buttons = each(
        themes, lambda t: f'<button data-theme="{t}" aria-pressed="false">{look_picture(t)}{t.capitalize()}</button>'
    )
    return f'<div id="themes" role="group" aria-label="Theme"><span>Theme</span>{buttons}</div>'


#the message for when you find something, its always on the page but stays invisible
def toast():
    return (
        f'<div id="toast" role="status">{hunt_slots()}<p></p>'
        '<button data-theme="game" data-from-top hidden>Go see</button></div>'
    )


def build_page(themes):
    parts = {
        "title": f"{words.NAME}, {words.JOB}",
        "summary": words.SUMMARY,
        "fonts": font_css(themes) + look_css(themes),
        "css": theme_css(themes[0]),
        "picker": theme_picker(themes),
        "html": theme_html(themes[0], themes),
        "panels": each(words.PROJECTS, project_panel),
        "themes": ",\n".join(theme_script(theme, themes) for theme in themes),
        "secrets": read("shared/secrets.js"),
        "switcher": read("shared/theme-switcher.js"),
        "toast": toast(),
    }
    #all in one go so text inside one part never gets mixed up with another part
    return re.sub(r"{{(\w+)}}", lambda spot: parts[spot[1]], read("shared/page.html"))


def save(path, page):
    path.parent.mkdir(exist_ok=True)
    path.write_text(page, encoding="utf-8")
    print(f"made {path.relative_to(ROOT)}, {len(page.encode()) // 1024} KB")


if __name__ == "__main__":
    save(ROOT / "index.html", build_page(list(THEME_SCRIPTS)))
    if "--separate" in sys.argv:
        for theme in THEME_SCRIPTS:
            save(ROOT / "separate" / f"{theme}.html", build_page([theme]))
