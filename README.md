# Roosevelt - The River of Doubt

An interactive, source-aware 1914 historical expedition atlas tracing Theodore Roosevelt and Colonel Cândido Rondon's 1913-1914 journey across South America and down the uncharted *Rio da Dúvida* (River of Doubt), together with the pre-trip injuries and political schisms that propelled Roosevelt into the Amazon.

The atlas unfolds across **39 chronological episodes** (1902-1914) over a **1914 historical map** built from `world_1914` border geometry (145 historical polities, 25 country/imperial labels, and 7 Brazilian state and interior badges), avoiding anachronistic modern borders and labels.

| Episode type | Primary count | Scope |
| --- | ---: | --- |
| Before trip (`pretrip`) | 2 | 1912 Milwaukee bullet & American Museum scientific backing |
| Political (`political`) | 8 | 1912 Bull Moose split, Rio/Buenos Aires/Santiago speeches, Rio Roosevelt naming, Washington NGS & London RGS vindication |
| Port & hub (`port`) | 9 | New York, Bridgetown, Bahia, Montevideo, Asunción, Corumbá, São Luiz de Cáceres, Manaus, Belém |
| Camp & rapid (`camp`) | 8 | Descalvados Ranch, Tapirapuã, Utiarity Falls, Campos Novos, Navaité, Rio Cardozo, Camp 30, Infernão |
| Sickness & injury (`sickness`) | 5 | 1902 Pittsfield shin abscess, pium fly plague, right-leg rapid gash, 105°F malaria & surgery, gaunt NY return |
| Historical / science (`historical`) | 7 | Butantan antivenom, Mendoza & Patagonia Andes crossing, Passo da Dúvida launch, Simplicio's drowning, Carapanã huts, Kermit's Madrid wedding |
| **Total** | **39** | **1902-1914** (29 episodes include archival photos; 18 illustrated expedition profiles; 20 outposts, waterfalls & landmarks) |

## Features & Cartography

- **True 1914 Historical Base Map**: Uses borderless Esri World Shaded Relief / World Terrain Base overlaid with historical 1914 borders, vintage typography, river hydrology traces, and switchable Canopy Satellite or Modern Reference layers.
- **Explorer Dot Trails & Transport Animations**: Animated dashed/dotted expedition trail transitioning between steamer ship and expedition marker as the journey shifts from ocean liners (`SS Vandyck`) and railways (Transandine Railway) to river steamers, ox teams, and heavy dugouts.
- **Auxiliary Science Branches**: Dotted exploration tracks showing Anthony Fiala's Papagaio-Juruena-Tapajós detachment and Leo Miller & Capt. Amílcar's Gy-Paraná-Madeira ornithological survey.
- **Click-to-Enlarge Historical Lightbox**: 18 expedition figure portraits, 29 episode photographs, and 9 site/waterfall popup photos (including *Salto Utiariti*, *Rio Roosevelt*, *Transandine Railway*, *Pantanal*, and *Palacio Real de Madrid*) open in an enlarged high-resolution lightbox modal.
- **Medical & Political Telemetry**: Top status strip and floating episode dossier track physical exhaustion, chronic abscesses, malaria fever, starvation rations, and geopolitical arguments (Panama Canal, Monroe Doctrine, SPI Indigenous policy, London RGS scrutiny).
- **Custom Amazon Regions Overlay**: Toggleable geopolitical and ecological zone polygons with IndexedDB / `localStorage` persistence and JSON export/import.

### Run locally

Prefer to run the atlas on your own machine?

1. Download the repository using **Code → Download ZIP**.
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
| Scrub chronologically across all 39 episodes | Bottom timeline slider |
| Follow active marker smoothly | **Follow camera** button |
| Inspect historical photos & waterfalls in high resolution | Click any event photo, person portrait, or waterfall/landmark popup thumbnail |
| Jump straight to River of Doubt gorge (`Passo da Dúvida`) | **Rio Roosevelt** button |

## Repository Layout

```text
|-- index.html            # Layout, SEO metadata (Open Graph, Twitter, JSON-LD), dialogs & lightbox
|-- css/styles.css        # Amazonian dark-emerald & antique gold atlas theme + responsive breakpoints
|-- js/
|   |-- app.js            # Leaflet 1914 map, route interpolation, search, profiles & photo lightbox
|   |-- expeditionData.js # 39 chronological events, routes, 18 profiles, 20 landmarks & hydrology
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
- [Comissão Rondon - Roosevelt-Rondon Scientific Expedition Overview](https://en.wikipedia.org/wiki/Roosevelt%E2%80%93Rondon_Scientific_Expedition)
- [Candice Millard / Britannica - *The River of Doubt* Expedition Reference](https://www.britannica.com/event/Roosevelt-Rondon-Scientific-Expedition)
