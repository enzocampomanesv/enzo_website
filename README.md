# Enzo Campomanes' website

A static site built with [Astro](https://astro.build). The opening landscape is a made-up model of a city and its surroundings, drawn live with WebGL. Its light follows the visitor's clock.

Live at https://enzo.enzocampomanes.workers.dev

```
npm install
npm run dev      # work on it, at http://localhost:4321
npm run build    # write the finished site to dist/
npm test         # check the built site in Chrome (run the build first)
npm run share    # redraw the picture shown with shared links (run the build first)
npm run deploy   # build and publish to Cloudflare
```

- `src/data/projects.js`: every project, its text, its link and its place in the landscape
- `src/data/site.js`: papers, jobs and links
- `src/pages/projects/`: the longer pages about the PhD projects
- `src/lib/flight.js`: the landscape
- `src/lib/daylight.js`: colours by the hour, and day and night on the world map

To see another time of day, add `?hour=18.5` to the address.
