# Roosevelt - The River of Doubt

An interactive, source-aware 1914 historical expedition atlas tracing Theodore Roosevelt and Colonel Cândido Rondon's 1913-1914 journey across South America and down the uncharted *Rio da Dúvida* (River of Doubt), together with the pre-trip injuries and political schisms that propelled Roosevelt into the Amazon.

![Roosevelt - The River of Doubt 1914 historical expedition atlas showing the full 1902-1914 transatlantic and South American route](assets/map_preview.png)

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
| Previous / next episode | `Left` / `Right` or card buttons |
| Focus expedition search (people, camps, diseases, places) | `/` or search bar |
| Collapse / open expedition log sidebar | `B` or sidebar toggle tab |
| Scrub chronologically across all 44 episodes | Bottom timeline slider |
| Follow active marker smoothly | **Follow camera** button |
| Inspect historical photos & waterfalls in high resolution | Click any event photo, person portrait, or waterfall/landmark popup thumbnail |
| Jump straight to River of Doubt gorge (`Passo da Dúvida`) | **Rio Roosevelt** button |

## Repository Layout

```text
|-- index.html            # Layout, SEO metadata (Open Graph, Twitter, JSON-LD), dialogs & lightbox
|-- map_preview.png       # Overview map preview image
|-- css/styles.css        # Amazonian dark-emerald & antique gold atlas theme + responsive breakpoints
|-- js/
|   |-- app.js            # Leaflet 1914 map, route interpolation, search, profiles & photo lightbox
|   |-- expeditionData.js # 44 chronological events, routes, 18 profiles, 20 landmarks & hydrology
|   +-- world1914.js      # Simplified 1914 geopolitical border GeoJSON (145 polities)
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
- [Esther de Viveiros, Rondon conta sua vida (recollections of Candido Rondon)](https://www.eceme.eb.mil.br/images/biblioteca/rondon_conta_sua_vida.pdf#page=390)
- [Cândido Rondon, The Roosevelt-Rondon Scientific Expedition (1916 report, 1925 English edition)](https://digital.bbm.usp.br/bitstream/bbm/4503/25/016181_COMPLETO.pdf#page=168)
- [Candice Millard, The River of Doubt (2005)](https://www.penguinrandomhouse.com/books/114422/the-river-of-doubt-by-candice-millard/9780767913737/)
- [Encyclopaedia Britannica - Roosevelt-Rondon Scientific Expedition](https://www.britannica.com/event/Roosevelt-Rondon-Scientific-Expedition)
