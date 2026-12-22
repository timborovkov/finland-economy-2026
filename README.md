# Finland's economy in 3D

An interactive 3D model of Finland's economy, built from public statistics.

Live at https://finland-economy-2026.timb.dev

- **Places:** jobs, population and turnover in 308 municipalities
- **Production:** 19 regions and 64 industries
- **Trade:** exports and imports as stacked containers, by partner, product and year
- **Companies:** large companies, industrial plants, ports and airports
- **Public money:** where it comes from, who spends it and on what, down to ministries and agencies
- **People:** age, work, who pays in and who gets back, births, migration, languages and religion
- **Test a shock:** an input-output model that shows how a change ripples through industries and municipalities

## Run it

It is a static site with no build step. Any web server will do:

```bash
python3 -m http.server 8080 --directory site
```

Then open http://localhost:8080. The page loads three.js from jsDelivr and its typeface from Google Fonts, so it needs an internet connection.

To run it as it is deployed, with Caddy in Docker:

```bash
docker build -t finland-economy . && docker run --rm -p 8080:8080 finland-economy
```

## Analytics

The live site uses Google Analytics, only after a visitor allows it. The measurement ID is at the top of `site/js/analytics.js`. If you host your own copy, replace it with yours, or empty it to switch analytics off.

## What is where

| Path | Contents |
| --- | --- |
| `site/index.html` | Page and styles |
| `site/js/core.js` | 3D scene, camera, labels and hover |
| `site/js/views-*.js`, `model.js`, `sources.js` | The eight views |
| `site/js/ui.js`, `select.js` | Panel building blocks and the dropdown |
| `site/data/` | The figures the page reads, as JSON |
| `build/` | The Python scripts that fetched the statistics and made `site/data/` |

The scripts are a record of how the data was made, not a one-command rebuild. `build.py`, `net_build.py` and `pop_build.py`, run in that order from `build/`, turn the downloads into `site/data/`. The downloaded source files (about 130 MB, in `raw/`) are not in this repository.

## Sources

Read in December 2026. The Sources view in the page lists every table and year.

- [Statistics Finland](https://stat.fi/en), StatFin database and statistical areas
- [Eurostat](https://ec.europa.eu/eurostat), Comext trade data reported by Finnish Customs, and experimental tax statistics
- [State Treasury](https://avoindata.tutkihallintoa.fi/), state budget and staff
- [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), coordinates of most plants
- [Natural Earth](https://www.naturalearthdata.com/), neighbouring coasts, lakes and the world map
- Stock listings, Asiakastieto, company releases and Wikipedia, for large companies

## Limits

- Figures for 2025 from the national accounts are preliminary.
- The company list is a hand-built sample of large companies, not a complete register, and not every figure was checked against an annual report.
- The shock model assumes fixed recipes, fixed prices and no shortage of workers or capacity. It shows the size of an exposure and is not a forecast.

## Licence

The code is under the [MIT licence](LICENSE). The figures in `site/data/` come from the sources above and keep their terms.
