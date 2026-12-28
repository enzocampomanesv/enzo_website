// The projects, in the order of the mosaic.
// span: width in the 12-column mosaic. bg, line, accent: colours of the picture.
// tie: how the project relates to the PhD, shown next to the years.
// pin: where the project sits in the landscape (x along the flight, y height, z distance).
// page: true = the project has a longer page in src/pages/projects/.
// url empty = no public page; the panel then says so.
const GH = 'https://github.com/enzocampomanesv';

export const projects = [
  { slug: 'ai-voters', name: 'AI-voters', years: '2023 to now', demo: 'voter', picture: 'town', span: 5, pin: [3130, 150, 420],
    tie: 'part of my PhD', page: true,
    text: 'Residents and planners in Greater Accra looked at pairs of satellite images and picked the more livable place, 36,291 times. Models learned from those choices and scored the whole city. Here is a small version with drawn, made-up places.',
    url: 'https://space4all.web.app/projects/livability/', link: 'Project website' },
  { slug: 'overhear', name: 'Overhear', years: '2026', demo: 'sound', picture: 'place', span: 4, bg: 'sky', line: 'deep', accent: 'cream', pin: [4480, 90, 520],
    text: 'Pick a place and hear what it might sound like. Every clip is generated, none of it was recorded there. I am still building this one.', url: '', link: '', note: 'Not public yet.' },
  { slug: 'radar-change-detection', name: 'Radar change detection', years: '2026', demo: 'radar', picture: 'gone', span: 3, pin: [3825, 20, 505], tie: 'a side project next to my PhD',
    text: 'Radar satellites see through cloud. When buildings are demolished, the signal they send back drops and stays low, and this tool looks for that drop with simple time series algorithms.', url: GH + '/s1drops', link: 'Code on GitHub' },
  { slug: 'city-to-city-transfer', name: 'City-to-city transfer', years: '2026', picture: 'swap', span: 3, bg: 'cream', line: 'deep', accent: 'brick', pin: [3600, 170, 760], tie: 'part of my PhD', page: true,
    text: 'I trained one livability model for each of seven cities, then tested how well each one worked in the other six.', url: GH + '/where-to-transfer', link: 'Code and data on GitHub' },
  { slug: 'crop-world-model', name: 'Crop World Model', years: '2026', picture: 'maize', span: 5, pin: [4950, 90, 640],
    text: 'A model that simulates a maize season one day at a time. You can change the water and nitrogen and run the same year again. It is an early version and not published yet.', url: 'https://cropworld.web.app', link: 'Open the app' },
  { slug: 'atlas-on-youtube', name: 'Atlas on YouTube', years: '2026', picture: 'film', span: 4, bg: 'orange', line: 'deep', accent: 'cream', pin: [4170, 120, 760],
    text: 'A video series I am making about the Urban Atlas, which compares how residents and satellites see the same city.', url: 'https://space4all.web.app/atlas/', link: 'The atlas itself' },
  { slug: 'data-quality-check', name: 'Data quality check', years: '2026', picture: 'check', span: 4, bg: 'deep', line: 'sky', accent: 'orange', pin: [2790, 150, 860], tie: 'part of my PhD', page: true,
    text: 'A web tool for checking and reporting whether a dataset is good enough for mapping deprived urban areas.', url: 'https://space4all.web.app/tools/data-quality/', link: 'Open the tool' },
  { slug: 'food-flows-in-rwanda', name: 'Food flows in Rwanda', years: '2022 to 2023', picture: 'truck', span: 3, bg: 'leaf', line: 'deep', accent: 'brick', pin: [2470, 120, 780],
    text: 'A 100 m map of how long it takes to cross each part of Rwanda, made for modelling how food moves from farms to markets.', url: GH + '/friction-travel-time-data', link: 'Data on GitHub' },
  { slug: 'food-access-in-ethiopia', name: 'Food access in Ethiopia', years: '2022 to 2024', picture: 'bowl', span: 5, bg: 'orange', line: 'deep', accent: 'cream', pin: [2190, 90, 460],
    text: 'A map of who can reach food and who can afford it, built from travel times, market prices and surveys in 486 communities. It started as my MSc thesis.', url: 'https://doi.org/10.1007/s12571-023-01404-1', link: 'Read the paper' },
  { slug: 'mango-pest-spotting', name: 'Mango pest spotting', years: '2018 to 2020', picture: 'bug', span: 4, bg: 'leaf', line: 'deep', accent: 'brick', pin: [270, 100, 400],
    text: 'At CENVI we built a phone app that identifies mango pests from a photo, and mapped mango trees with satellite images and LiDAR.', url: '', link: '' },
  { slug: 'city-flood-maps', name: 'City flood maps', years: '2017 to 2018', picture: 'wave', span: 4, bg: 'sky', line: 'deep', accent: 'brick', pin: [1370, 80, 520],
    text: "Flood hazard maps for Victorias City in the Philippines. I presented them to the city's chief executive and planners.", url: '', link: '' },
  { slug: 'crops-in-lidar', name: 'Crops in LiDAR', years: '2014 to 2017', picture: 'tree', span: 4, bg: 'deep', line: 'leaf', accent: 'cream', pin: [650, 100, 560],
    text: 'My first job in Earth observation. At Phil-LiDAR 2 we mapped crops, mangroves and forests in the Philippines from airborne laser scans.', url: '', link: '' },
];

// The stops of the flight, in order. x is where the camera hovers.
export const stops = [
  { id: 'crops', name: 'Crops', title: 'It started with crops', text: 'My first job in Earth observation was mapping crops in the Philippines, using laser scans from a plane. Mangoes came later.', projects: ['crops-in-lidar', 'mango-pest-spotting'] },
  { id: 'floods', name: 'Floods', title: 'Then the water rose', text: 'I mapped which parts of a city go under, and showed the people who run it.', projects: ['city-flood-maps'] },
  { id: 'food', name: 'Food', title: 'Who can get to the market?', text: 'And once you are there, can you afford anything? That took me to the Netherlands.', projects: ['food-access-in-ethiopia', 'food-flows-in-rwanda'] },
  { id: 'cities', name: 'Cities', title: 'What makes a city livable?', text: 'My PhD combines satellite images, AI and citizen science to map livability in a way that carries over from one city to the next. Most of the work goes into the data, not the model.', projects: ['ai-voters', 'city-to-city-transfer', 'data-quality-check'] },
  { id: 'radar', name: 'Radar', title: 'When buildings disappear', text: 'A side project next to my PhD. Radar satellites see through cloud, so they can show when a block of houses was knocked down.', projects: ['radar-change-detection'] },
  { id: 'now', name: 'Now', title: 'Still being made', text: 'What a place sounds like, a season of maize on a computer, and a video series.', projects: ['overhear', 'crop-world-model', 'atlas-on-youtube'] },
];
export const bySlug = Object.fromEntries(projects.map((p) => [p.slug, p]));
