"""Generate the English and Russian static pages for GitHub Pages."""

import argparse
from hashlib import sha256
from html import escape
from itertools import groupby
import json
from pathlib import Path
import shutil
from string import Template

ROOT = Path(__file__).resolve().parent
SOURCE = ROOT / "site"
ORIGIN = "https://alexandraxyonov.github.io"
ROUTES = {"home": "", "publications": "publications/", "cv": "cv/"}
LANGUAGES = ("en", "ru")


def read_json(path):
    return json.loads((SOURCE / path).read_text(encoding="utf-8"))


def template(name):
    return Template((SOURCE / "templates" / f"{name}.html").read_text(encoding="utf-8"))


def asset_version(name):
    return sha256((ROOT / "assets" / name).read_bytes()).hexdigest()[:12]


def route(language, page):
    prefix = "/ru/" if language == "ru" else "/"
    return prefix + ROUTES[page]


def profile_schema(language, labels, profiles):
    localized = labels[language]
    other_language = "ru" if language == "en" else "en"
    data = {
        "@context": "https://schema.org",
        "@type": "ProfilePage",
        "url": ORIGIN + route(language, "home"),
        "inLanguage": language,
        "mainEntity": {
            "@type": "Person",
            "@id": ORIGIN + route("en", "home") + "#person",
            "name": localized["person"],
            "alternateName": labels[other_language]["person"],
            "description": localized["home_description"],
            "image": ORIGIN + "/assets/avatar.webp",
            "url": ORIGIN + route("en", "home"),
            "sameAs": [record["url"] for record in profiles["profiles"].values()],
        },
    }
    payload = json.dumps(data, ensure_ascii=False).replace("<", "\\u003c")
    return f'  <script type="application/ld+json">{payload}</script>\n'


def external_link(url, text):
    return f'<a href="{escape(url)}" target="_blank" rel="noopener">{text}</a>'


def profile_markup(data):
    profiles = data["profiles"]
    hero = []
    for icon, record in profiles.items():
        name = escape(record["name"])
        icon_markup = f'<span class="profile-icon profile-icon-{escape(icon)}" aria-hidden="true"></span>'
        hero.append(f'          <li>{external_link(record["url"], f"{icon_markup}<span>{name}</span>")}</li>')
    footer = [
        f'        {external_link(profiles[icon]["url"], escape(profiles[icon]["name"]))}'
        for icon in ("google-scholar", "scopus", "clarivate", "orcid")
    ]
    return {"hero_profiles": "\n".join(hero), "footer_profiles": "\n".join(footer)}


def service_markup(data, language, labels):
    journals = []
    for journal in data["journals"]:
        entry = journal.get(language, journal)
        hidden = "" if journal.get("featured") else ' data-additional-journal hidden'
        link = external_link(entry["url"], escape(entry["name"]))
        journals.append(f'            <li{hidden}>{link}</li>')
    conferences = []
    for conference in data["conferences"]:
        title = escape(conference["name"])
        roles = []
        for role in conference["roles"]:
            label = escape(labels[role["label"]])
            years = f' ({escape(role["years"])})' if "years" in role else ""
            roles.append(f"<p>{label}{years}</p>")
        conferences.append(f'            <li><h4>{title}</h4>{"".join(roles)}</li>')
    return {"journals": "\n".join(journals), "conferences": "\n".join(conferences)}


def citation_text(entry, localized):
    citation = entry["citation"]
    publication = localized or entry
    fields = {"title": "{" + publication["title"] + "}", "author": " and ".join(publication["authors"])}
    fields.update({key: value for key, value in citation.items() if key not in ("type", "key")})
    if localized and "journal" in fields:
        fields["journal"] = localized["venue"]
        fields["url"] = localized["url"]
    values = ",\n".join(f"  {key} = {{{value}}}" for key, value in fields.items())
    return f'@{citation["type"]}{{{citation["key"]},\n{values}\n}}'


def publication_markup(entry, language, labels, row):
    localized = entry.get(language)
    publication = localized or entry
    title = escape(publication["title"])
    authors = ", ".join(
        f"<strong>{escape(name)}</strong>" if index == entry["owner"] else escape(name)
        for index, name in enumerate(publication["authors"])
    )
    links = dict(entry["links"])
    if localized and "paper" in links:
        links["paper"] = localized["url"]
    actions = []
    for name, url in links.items():
        text = escape(labels[name])
        actions.append(
            f'<a class="text-link" href="{escape(url)}" aria-label="{text} — {title}"'
            f' target="_blank" rel="noopener">{text}</a>'
        )
    aliases = "Александр Аксёнов Alexandr Axyonov" if language == "ru" else ""
    return row.substitute(
        title=title, authors=authors, venue=escape(publication["venue"]), year=entry["year"],
        url=escape(publication["url"]), links=" ".join(actions),
        citation=escape(citation_text(entry, localized)).replace("\n", "&#10;"),
        language_attr=' lang="en"' if language == "ru" and not localized else "",
        search_attr=f' data-search-alias="{aliases}"' if aliases else "",
    ).rstrip()


def publications_markup(data, language, labels):
    row = template("publication")
    group = template("publication-year")
    year_links, sections = [], []
    for year, entries in groupby(sorted(data, key=lambda item: -item["year"]), key=lambda item: item["year"]):
        year_links.append(f'      <a href="#y{year}">{year}</a>')
        rows = "\n".join(publication_markup(entry, language, labels, row) for entry in entries)
        sections.append(group.substitute(year=year, publications=rows).rstrip())
    return {
        "year_links": "\n".join(year_links),
        "publication_sections": "\n\n".join(sections),
        "publication_messages": json.dumps(labels["publication_messages"], ensure_ascii=False).replace("<", "\\u003c"),
    }


def render_pages():
    labels = {language: read_json(f"locales/{language}.json") for language in LANGUAGES}
    publications = read_json("data/publications.json")
    service = read_json("data/academic-service.json")
    profiles = read_json("data/profiles.json")
    verification_tags = "".join(
        f'  <meta name="{escape(name)}" content="{escape(value)}">\n'
        for name, value in read_json("data/search-verification.json").items()
    )
    shared = profile_markup(profiles)
    shared.update({key: escape(profiles[key]) for key in ("telegram", "github")})
    shared["css_version"] = asset_version("site.css")
    shared["wordmark"] = template("wordmark").substitute().strip()
    pages = {page: template(page) for page in ROUTES}
    layout = template("layout")
    scripts = {
        "home": [("academic-service.js", 'type="module"'), ("research-interests.js", 'type="module"')],
        "publications": [("publications.js", "defer")],
        "cv": [],
    }
    for language, dictionary in labels.items():
        common = {key: escape(value) for key, value in dictionary.items() if isinstance(value, str)}
        common.update(shared)
        common.update(service_markup(service, language, dictionary))
        common.update({f"{page}_path": route(language, page) for page in ROUTES})
        for page, body in pages.items():
            if page == "publications":
                common.update(publications_markup(publications, language, dictionary))
            english_path, russian_path = (route(code, page) for code in ("en", "ru"))
            page_context = dict(common,
                language=language, english_path=english_path, russian_path=russian_path,
                english_url=ORIGIN + english_path, russian_url=ORIGIN + russian_path,
                canonical=ORIGIN + route(language, page),
                title=common[f"{page}_title"], description=common[f"{page}_description"],
                alternate_locale=labels["ru" if language == "en" else "en"]["locale"],
                og_image_url=f"{ORIGIN}/assets/{common['og_image']}",
                structured_data=profile_schema(language, labels, profiles) if page == "home" else "",
                search_verification=verification_tags if (language, page) == ("en", "home") else "",
                scripts="\n".join(
                    f'  <script {attributes} src="/assets/{name}?v={asset_version(name)}"></script>'
                    for name, attributes in [("back-to-top.js", "defer"), *scripts[page]]
                ),
                main=body.substitute(common),
            )
            page_context.update({f"{key}_current": ' aria-current="page"' if key == page else "" for key in ROUTES})
            page_context.update({f"{code}_current": ' aria-current="true"' if code == language else "" for code in labels})
            yield Path(route(language, page).lstrip("/")) / "index.html", layout.substitute(page_context)


def render_site():
    yield from render_pages()
    urls = "".join(
        f"  <url><loc>{escape(ORIGIN + route(language, page))}</loc></url>\n"
        for language in LANGUAGES for page in ROUTES
    )
    yield Path("sitemap.xml"), (
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
        f"{urls}</urlset>\n"
    )
    yield Path("robots.txt"), f"User-agent: *\nAllow: /\n\nSitemap: {ORIGIN}/sitemap.xml\n"


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--output", type=Path, help="Build a standalone static site in this directory")
    mode.add_argument("--check", action="store_true", help="Verify that the checked-in output matches the sources")
    args = parser.parse_args()
    output = args.output.resolve() if args.output else ROOT
    if output != ROOT:
        shutil.copytree(ROOT / "assets", output / "assets", dirs_exist_ok=True)
        for filename in ("favicon.ico", ".nojekyll"):
            shutil.copy2(ROOT / filename, output / filename)

    stale = []
    for relative, contents in render_site():
        path = output / relative
        if args.check:
            if not path.exists() or path.read_text(encoding="utf-8") != contents:
                stale.append(str(relative))
        else:
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_text(contents, encoding="utf-8")

    if stale:
        parser.exit(1, "Regenerate with python3 build.py: " + ", ".join(stale) + "\n")
    print("Verified generated pages, sitemap.xml and robots.txt." if args.check else f"Built site in {output}")


if __name__ == "__main__":
    main()
