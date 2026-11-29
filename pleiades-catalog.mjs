// Right ascension in seconds after 03h; declination in arcminutes north of +24°.
export const stars = [
  {name:"Alcyone", id:"Eta Tauri · 25 Tauri", ra:2849.1, dec:6.30, mag:"2.87", type:"B7 IIIe", z:1.2, size:1.35, fact:"The brightest star in the Pleiades. Its spectrum shows emission associated with gas around the star.", myth:"Alcyone was one of the daughters of Atlas and Pleione. In one tradition, she bore children to Poseidon."},
  {name:"Maia", id:"20 Tauri", ra:2749.6, dec:22.07, mag:"3.87", type:"B8 III", z:-2.3, size:1.03, fact:"A blue-white giant and one of the cluster’s brightest members.", myth:"Maia was the mother of Hermes by Zeus. The Homeric Hymn to Hermes places his birth in a cave on Mount Cyllene."},
  {name:"Electra", id:"17 Tauri", ra:2692.5, dec:6.80, mag:"3.70", type:"B6 IIIe", z:2.5, size:1.12, fact:"Its apparent brightness makes it one of the easier Pleiades stars to pick out from Earth.", myth:"In Greek tradition, Electra was the mother of Dardanus, an ancestor of the Trojan royal family."},
  {name:"Taygeta", id:"19 Tauri", ra:2712.5, dec:28.03, mag:"4.30", z:1.0, size:.85, fact:"In the Earth-facing view, Taygeta sits just north of Maia.", myth:"Taygeta was the mother of Lacedaemon in a tradition connecting her to the ancestry of Sparta."},
  {name:"Celaeno", id:"16 Tauri", ra:2688.2, dec:17.37, mag:"5.45", type:"B7 IV", z:-1.4, size:.66, fact:"This fainter sister is easier to pick out with binoculars under a bright sky.", myth:"One tradition names Celaeno and Poseidon as the parents of Lycus."},
  {name:"Sterope", id:"Asterope · 21 Tauri", ra:2754.5, dec:33.27, mag:"5.76", z:.4, size:.61, fact:"Shown here as 21 Tauri, Sterope has a close neighbor on the sky, 22 Tauri. Binoculars can help separate the pair.", myth:"Also called Asterope, she appears in different traditions as the mother or wife of Oenomaus."},
  {name:"Merope", id:"23 Tauri", ra:2779.6, dec:-3.10, mag:"4.18", z:-.8, size:.91, fact:"Dust near Merope reflects its starlight. Hubble photographed a nearby knot in that reflection nebula.", myth:"Merope married the mortal Sisyphus. One version of the story uses this marriage to explain a faint sister among the Pleiades."}
];

export function projectStar({ra, dec}) {
  return [(2770 - ra) * .25 * Math.cos(24 * Math.PI / 180) * .26, (dec - 15) * .26];
}
