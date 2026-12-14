# Roosevelt - The River of Doubt

An interactive, source-aware historical atlas tracing Theodore Roosevelt and Colonel Cândido Rondon's 1913-1914 journey across South America and down the Rio da Dúvida (River of Doubt). It distinguishes what contemporary maps showed from what was already known to local and Indigenous communities, and marks approximate event locations as estimates.

The map preview shows the expanded chronology; the default interactive view starts with the core expedition route.

![Roosevelt - The River of Doubt historical atlas in expanded context view](assets/map_preview.png)

## Explore the atlas

**[Launch Roosevelt - The River of Doubt](https://1423thememelorder.github.io/roosevelt-river-of-doubt/)**

### Run locally

Prefer to run the atlas on your own machine?

1. Download the repository using **Code > Download ZIP**.
2. Extract the downloaded archive.
3. Open `index.html` in your browser.


> **Note:** An internet connection is needed to load map tiles and external interface resources.


## Controls

| Action | Shortcut / Control |
| --- | --- |
| Play / pause route animation | `Space` or Play button |
| Previous / next event | `Left` / `Right` or card buttons |
| Focus expedition search (people, camps, diseases, places) | `/` or search bar |
| Collapse / open expedition log sidebar | `B` or sidebar toggle tab |
| Scrub the expedition route | Bottom timeline slider; it starts with the 43 core journey events |
| Show pre-trip background and later context | Check **Extra context** in the top control strip (off by default) |
| Inspect canoe snapshots and expedition profiles | Canoes & people button |
| Follow active marker smoothly | **Follow camera** button |
| Inspect historical photos & waterfalls in high resolution | Click any event photo, person portrait, or waterfall/landmark popup thumbnail |
| Jump straight to River of Doubt gorge (`Passo da Linha`) | **Rio Roosevelt** button |

## Repository Layout

```text
|-- index.html            # Layout, SEO metadata (Open Graph, Twitter, JSON-LD), dialogs & lightbox
|-- .nojekyll             # Publish the static root directly on GitHub Pages
|-- .gitignore            # Ignore local caches, dependencies and debug files
|-- map_preview.png       # Overview map preview image
|-- css/styles.css        # Amazonian dark-emerald & antique gold atlas theme + responsive breakpoints
|-- js/
|   |-- app.js            # Leaflet 1914 map, route interpolation, search, profiles & photo lightbox
|   |-- expeditionData.js # 57 events, source metadata, routes, profiles, landmarks & hydrology
|   +-- world1914.js      # Schematic political-outline overlay; not authoritative historic boundary geometry
|-- data/expedition-events.geojson # WGS84 point export with date and location confidence
|-- scripts/              # GeoJSON exporter and dependency-free validator
|-- HISTORICAL_AUDIT.md   # Research corrections and claim-level limits
|-- SOURCE_REGISTER.md    # Source classification, locator and consultation status
|-- GEOLOCATION_REPORT.md # Coordinate methods, confidence and unresolved fixes
|-- DATA_SCHEMA.md        # Event and provenance field definitions
|-- VALIDATION_REPORT.md  # Automated consistency check results
|-- UNRESOLVED_RESEARCH.md # Open archival and mapping questions
|-- CHANGELOG.md          # Research and product changes
|-- PUBLISHING.md         # Static GitHub Pages setup and pre-publish checks
|-- assets/favicon.svg    # Expedition compass emblem
|-- region-colors.json    # Default customizable ecological/region overlay palette
|-- robots.txt            # Crawler indexing configuration
|-- sitemap.xml           # Search engine sitemap with expedition deep links
+-- README.md             # Project documentation
```

## Historical Basis

- [Theodore Roosevelt, *Through the Brazilian Wilderness* (1914)](https://www.gutenberg.org/ebooks/11746)
- [Leo E. Miller, *In the Wilds of South America* (1918)](https://archive.org/details/inwildsofsoutham00mill)
- [George K. Cherrie, *Dark Trails: Adventures of a Naturalist* (1930)](https://archive.org/details/darktrailsadvent00cher)
- [Theodore Roosevelt Center - Digital Library](https://www.theodorerooseveltcenter.org/)
- [Library of Congress - Theodore Roosevelt Papers](https://www.loc.gov/collections/theodore-roosevelt-papers/)
- [Library of Congress guide to the Roosevelt-Rondon expedition](https://guides.loc.gov/brazil-us-relations/roosevelt-rondon-expedition)
- [Esther de Viveiros, Rondon conta sua vida (recollections of Candido Rondon)](https://www.eceme.eb.mil.br/images/biblioteca/rondon_conta_sua_vida.pdf#page=390)
- [Cândido Rondon, The Roosevelt-Rondon Scientific Expedition (1916 report, English translation)](https://digital.bbm.usp.br/bitstream/bbm/4503/25/016181_COMPLETO.pdf)
- [Candice Millard, The River of Doubt (2005)](https://www.penguinrandomhouse.com/books/114422/the-river-of-doubt-by-candice-millard/9780767913737/)
- [Encyclopaedia Britannica - Roosevelt-Rondon Scientific Expedition](https://www.britannica.com/event/Roosevelt-Rondon-Scientific-Expedition)
- [Contemporary report of Roosevelt's New York return, May 19, 1914](https://www.loc.gov/resource/sn82014248/1914-05-20/ed-1/?sp=1&st=text)
- [Scholarly study of Roosevelt's 1913 Patagonian itinerary](https://cdsa.aacademica.org/000-008/202.pdf#page=8)

## Reading the map

The main route is schematic. Pins use contemporary survey coordinates when the sources provide them; otherwise they mark an estimated location or river reach. Roosevelt and Rondon sometimes recorded different positions or details, which are called out in the event notes. The political overlay is simplified and should not be read as a precise reconstruction of 1914 boundaries.

The expedition charted the river's outlet and connected course for outside geographers. Rondon had surveyed parts of the headwaters, and local residents, rubber workers, and Indigenous communities knew sections of the river and region before the expedition.

## Validate and export

Run the dependency-free consistency checks with node scripts/validate-atlas.js. Regenerate the point export from the event records with node scripts/export-atlas-geojson.js. The GeoJSON uses longitude and latitude in WGS84 (RFC 7946) and carries the event's source and uncertainty metadata.

## Research and publishing records

See [HISTORICAL_AUDIT.md](HISTORICAL_AUDIT.md), [SOURCE_REGISTER.md](SOURCE_REGISTER.md), [GEOLOCATION_REPORT.md](GEOLOCATION_REPORT.md), [DATA_SCHEMA.md](DATA_SCHEMA.md), [VALIDATION_REPORT.md](VALIDATION_REPORT.md), and [UNRESOLVED_RESEARCH.md](UNRESOLVED_RESEARCH.md). Static hosting instructions are in [PUBLISHING.md](PUBLISHING.md).
