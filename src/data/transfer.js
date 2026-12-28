// Spearman correlation of each city's model in the other cities, without any extra training.
// Rows: the city the model was made in. Columns: the city it was used in.
// Source: random__layerwise_lr1e-04.zip in github.com/enzocampomanesv/where-to-transfer, sample size 0.
export const cities = ['Accra', 'Tema', 'Nairobi', 'Kisumu', 'Beira', 'Chimoio', 'Mumbai'];
export const score = [
  [null, 0.68, -0.05, 0.17, 0.2, -0.02, 0.11],
  [0.62, null, 0.14, 0.18, 0.29, 0.0, 0.1],
  [-0.04, 0.0, null, 0.07, -0.1, 0.07, 0.09],
  [0.23, 0.25, 0.25, null, 0.2, 0.23, 0.11],
  [0.11, 0.13, -0.01, -0.06, null, 0.46, 0.07],
  [-0.02, 0.03, 0.1, 0.06, 0.41, null, 0.11],
  [0.07, 0.07, 0.22, 0.02, 0.26, 0.26, null],
];
