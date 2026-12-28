// The CV. The home page shows the short list, /cv/ shows everything.
// Kept off on purpose, because this file is public: phone number, referees, grades.
// base and did: used on the home page, which groups everything by city. projects: slugs from projects.js.
export const intro =
  'I map poverty in Africa using AI and satellite images. My PhD is on data-centric AI for transferable livability mapping, where Earth observation, AI and citizen science meet. I have worked with satellite, radar and laser data since 2014, and led mapping teams in the Philippines for more than four years.';

export const work = [
  { years: '2023 to 2027', dates: 'March 2023 to March 2027 (expected)', role: 'PhD candidate, GeoAI', base: 'Enschede', did: 'I map livability with satellite images, AI and citizen science, in a way that carries over between cities. I once explained all of that in three minutes, and won the 3-Minute Thesis competition at IGARSS 2024.',
    place: 'University of Twente, Faculty ITC', town: 'Enschede, Netherlands',
    points: [
      'Research on data-centric AI for transferable livability mapping, within the NWO-funded Space4All project.',
      'Trained small deep learning models, "AI-voters", on citizen science labels and open satellite images. In the Ghana case study this cut the data needed for a city-wide participatory livability map by 90%.',
      'Study how to assess the quality of training data for mapping deprived urban areas.',
      'Advised three MSc students through their thesis research and defence.',
      'Won the 3-Minute Thesis competition at IGARSS 2024.',
      'As a side project, built a tool that finds demolished buildings in Sentinel-1 radar images with simple time series algorithms.',
    ],
    projects: ['ai-voters', 'city-to-city-transfer', 'data-quality-check'],
    side: ['radar-change-detection'] },
  { years: '2022 to 2023', dates: 'September 2022 to March 2023', role: 'Researcher', base: 'Enschede', did: 'Food has to get from the farm to the market somehow. I mapped how long it takes to cross every part of Rwanda, 100 metres at a time.',
    place: 'University of Twente, Faculty ITC', town: 'Enschede, Netherlands',
    points: ['Built a 100 m map of travel friction for modelling food flows in Rwanda, with IITA in a CGIAR project.'],
    projects: ['food-flows-in-rwanda'] },
  { years: '2018 to 2020', dates: 'May 2018 to July 2020', role: 'Senior Science Research Specialist', base: 'Cebu', did: 'I led the early work on a phone app for finding pests on mangoes, including how the photos for it were collected. We also mapped the mango trees themselves, with satellite images and LiDAR.',
    place: 'Center for Environmental Informatics (CENVI)', town: 'Cebu, Philippines',
    points: [
      'Directed the development of deep learning models that detect mango pests and diseases in phone photos, and designed how the photos were collected.',
      'Directed the mapping of mango trees with Landsat, Kompsat-3 and LiDAR.',
      'Built partnerships with local governments, universities and NGOs.',
      "Consulted part-time: mapping support for the search and rescue after Naga City's landslide, and technical lead of a suitability study for a Climate Smart Village in Dumanjug.",
    ],
    projects: ['mango-pest-spotting'] },
  { years: '2017 to 2018', dates: 'June 2017 to April 2018', role: 'Technical GIS Consultant', base: 'Cebu', did: "I simulated floods in Victorias City to find out which infrastructure they would hit. That gave the city's chief executive and planners a map of what to protect.",
    place: 'Victorias City Flood Mapping Project', town: 'Cebu, Philippines',
    points: ["Modelled floods with FLO-2D on LiDAR and IfSAR elevation data, mapped which infrastructure was at risk, and presented the results to the city's chief executive and planners."],
    projects: ['city-flood-maps'] },
  { years: '2014 to 2017', dates: 'June 2014 to May 2017', role: 'Supervising Science Research Specialist', base: 'Cebu', did: 'My first job in Earth observation. I started as a research associate, and within three years I was directing the technical work of 13 people.',
    place: 'Phil-LiDAR 2, University of the Philippines Cebu', town: 'Philippines',
    points: [
      'Started as Research Associate, promoted in 2015 and again in 2016. Technical lead from 2015.',
      'Developed methods to map crops, mangroves, forests, irrigation and renewable energy sites from LiDAR and aerial photos.',
      'Directed the technical work of 13 people, and managed the six-person crop mapping team, including hiring, training and budget.',
    ],
    projects: ['crops-in-lidar'] },
];

export const education = [
  { years: '2023 to 2027', role: 'PhD, GeoAI', place: 'University of Twente, Faculty ITC', note: 'Thesis: Data-centric AI for transferable livability mapping. Expected March 2027.', hide: true },
  { years: '2020 to 2022', role: 'MSc Geoinformation Science', base: 'Enschede', did: 'A scholarship brought me to the Netherlands. I spent my thesis on one question: who in Ethiopia can get to a market, and who can afford the food once they are there? The answer became a paper.', projects: ['food-access-in-ethiopia'], full: 'MSc Geoinformation Science and Earth Observation', place: 'University of Twente', note: 'Natural Resource Management. Thesis on access to food across urban and rural areas in Ethiopia. ITC Excellence Scholarship.' },
  { years: '2010 to 2014', role: 'BSc Computer Science', base: 'Cebu', place: 'University of the Philippines Cebu' },
];

export const skills = [
  ['Machine learning', 'PyTorch, TensorFlow/Keras, scikit-learn. Data-centric AI, self-supervised and transfer learning, image classification and segmentation, time series.'],
  ['Earth observation', 'Multispectral, thermal, radar and LiDAR data. Google Earth Engine, ArcGIS, QGIS.'],
  ['Computing', 'Python, Docker, AWS, Google Cloud.'],
  ['Languages', 'English, Filipino, Cebuano.'],
];

export const service = [
  ['2024 to now', 'Mentor at GradMAP Philippines, for Filipino students in science and engineering who apply to graduate programmes abroad.'],
  ['2016 to 2020', 'Trainer and invited speaker on GIS and remote sensing for local planning offices and universities. Featured on national TV (DOSTv).'],
];

// The home page: jobs and degrees under the city they were in, newest first
const both = [...work, ...education.filter((e) => !e.hide)].sort((a, b) => b.years.slice(0, 4) - a.years.slice(0, 4));
export const cities = [
  { name: 'Enschede', note: 'Netherlands, since 2020' },
  { name: 'Cebu', note: 'Philippines, until 2020' },
].map((c) => ({ ...c, items: both.filter((j) => j.base === c.name) }));
