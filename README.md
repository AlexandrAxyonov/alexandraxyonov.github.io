# Alexandr Axyonov

Personal research website with English at `/` and Russian at `/ru/`. Each language has a homepage, Publications, and CV.

## Build locally

Python 3.10 or later is sufficient. Run the following from the repository root.

```sh
python3 build.py
python3 build.py --check
```

To generate a standalone directory for previewing:

```sh
python3 build.py --output /tmp/axyonov-site
python3 -m http.server 8000 --directory /tmp/axyonov-site
```

Open `http://localhost:8000/` or `http://localhost:8000/ru/`.

## Update content

- Edit `site/locales/en.json` and `site/locales/ru.json` for page text, labels, and metadata.
- Edit `site/templates/` for shared layouts and page structure.
- Edit `site/data/publications.json` for publications. Each record has one citation, one list of authors, and optional `ru` values for the original Russian title, author names, venue, and link. International titles and venue names are shared.
- Edit `site/data/academic-service.json` for journals and conferences. The `featured` flag controls which journals appear before the list is expanded. Use the optional `ru` entry for a Russian journal’s name and URL.
- Edit `site/data/profiles.json` for profile and contact links. Shared styles, images, and scripts are in `assets/`.

Run `python3 build.py` after editing sources or shared assets, then commit the sources and the six generated HTML pages. The checked-in HTML is build output.

## GitHub Pages

GitHub Actions builds both language versions, uploads the generated site as a workflow artifact, and verifies that the checked-in HTML matches the sources. GitHub Pages serves that output from the root of the `master` branch.
