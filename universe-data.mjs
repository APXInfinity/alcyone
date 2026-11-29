export const chapters = ["observatory","solar","pleiades","constellations","beyond"];
export const planetSource = "https://nssdc.gsfc.nasa.gov/planetary/factsheet/";
export const planets = [
  ["Mercury",.387,.383,88,58.6,0xa99c91,"A rocky planet with a heavily cratered surface."],
  ["Venus",.723,.949,224.7,-243,0xddae6d,"A dense atmosphere traps heat at the surface."],
  ["Earth",1,1,365.25,1,0x4b91f3,"Liquid water covers most of its surface."],
  ["Mars",1.524,.532,687,1.026,0xcb633e,"Iron-rich dust gives Mars its reddish appearance."],
  ["Jupiter",5.203,11.21,4331,.414,0xdcb491,"The largest planet. Its clouds form alternating bands."],
  ["Saturn",9.537,9.45,10747,.444,0xdbc177,"Its prominent rings are made primarily of ice particles."],
  ["Uranus",19.19,4.01,30589,-.718,0x86d6d4,"Its rotation axis is tilted nearly into its orbital plane."],
  ["Neptune",30.07,3.88,59800,.671,0x597be9,"The outermost planet has powerful atmospheric winds."]
].map(([name,au,radius,period,spin,color,description])=>({name,au,radius,period,spin,color,description,source:planetSource}));
export const sun = {name:"Sun",color:0xffbd64,radius:109.2,au:0,description:"Our star. Its gravity holds the Solar System together.",source:"https://science.nasa.gov/sun/facts/"};
export const moons = [
  ["Moon","Earth"],["Phobos","Mars"],["Io","Jupiter"],["Europa","Jupiter"],
  ["Ganymede","Jupiter"],["Callisto","Jupiter"],["Titan","Saturn"],["Titania","Uranus"],["Triton","Neptune"]
].map(([name,parent])=>({name,parent,description:"A natural satellite of "+parent+". Its position in the model is illustrative.",source:"https://science.nasa.gov/solar-system/moons/"}));
export const distant = [
  ["Proxima Centauri","Nearest stellar neighbor · about 4.24 light-years","A red dwarf in the Alpha Centauri system.","https://science.nasa.gov/exoplanet-catalog/proxima-centauri-b/",0xe36c55],
  ["Proxima Centauri b","Exoplanet · about 11.2 days per orbit","An exoplanet orbiting the closest star to the Sun.","https://science.nasa.gov/exoplanet-catalog/proxima-centauri-b/",0x8b714e],
  ["Orion Nebula","M42 · stellar nursery","A cloud of gas and dust in which stars are forming.","https://science.nasa.gov/mission/hubble/science/explore-the-night-sky/hubble-messier-catalog/messier-42/",0xb773ff],
  ["Sagittarius A*","Milky Way center · supermassive black hole","An illustrative disk surrounds a dark center. The model does not simulate gravitational lensing.","https://science.nasa.gov/universe/black-holes/",0xff9c4c],
  ["Milky Way","Our home galaxy","The Sun lies in this barred spiral galaxy.","https://science.nasa.gov/universe/galaxies/",0x99aeef],
  ["Andromeda","M31 · about 2.5 million light-years","Our nearest large galactic neighbor.","https://science.nasa.gov/mission/hubble/science/explore-the-night-sky/hubble-messier-catalog/messier-31/",0xb6a6f0],
  ["Cosmic web","Illustration · large-scale structure","Gravity organizes galaxies into filaments, nodes and voids.","https://science.nasa.gov/universe/",0x9fd3f7]
].map(([name,detail,description,source,color])=>({name,detail,description,source,color}));
export const skyStars = [
  ["Betelgeuse",88.793,7.407],["Bellatrix",81.283,6.350],["Alnitak",85.190,-1.943],["Alnilam",84.053,-1.202],["Mintaka",83.002,-.299],["Saiph",86.939,-9.670],["Rigel",78.634,-8.202],
  ["Aldebaran",68.980,16.509],["Elnath",81.573,28.608],["Alcyone",56.871,24.105],["Ain",67.154,19.180],
  ["Dubhe",165.932,61.751],["Merak",165.460,56.382],["Phecda",178.458,53.695],["Megrez",183.856,57.033],["Alioth",193.507,55.960],["Mizar",200.981,54.925],["Alkaid",206.885,49.313],
  ["Polaris",37.955,89.264],["Sirius",101.287,-16.716],["Antares",247.352,-26.432],["Spica",201.298,-11.161],["Regulus",152.093,11.967],["Castor",113.650,31.888],["Pollux",116.329,28.026],
  ["Deneb",310.358,45.280],["Vega",279.235,38.784],["Altair",297.696,8.868]
].map(([name,ra,dec])=>({name,ra,dec,source:"https://simbad.cds.unistra.fr/simbad/sim-id?Ident="+encodeURIComponent(name)}));
export const patterns = [
  ["Orion",[0,2,3,4,1,4,6,5,2,0],"A hunter in Greek mythology."],
  ["Taurus",[8,7,10,9],"A zodiac constellation associated with a bull."],
  ["Ursa Major",[11,12,13,14,11,14,15,16,17],"The Big Dipper is part of the larger Great Bear."],
  ["Gemini",[23,24],"A zodiac constellation associated with the twins Castor and Pollux."]
];
export const wrap = x => (x%360+360)%360;
export function horizontal(ra,dec,latitude,longitude,time) {
  const radians = Math.PI/180;
  const day = time/86400000-10957.5;
  const century = day/36525;
  const h = wrap(280.46061837+360.98564736629*day+.000387933*century**2+longitude-ra)*radians;
  const p = latitude*radians, d = dec*radians;
  const x = -Math.cos(d)*Math.sin(h);
  const z = Math.cos(p)*Math.sin(d)-Math.sin(p)*Math.cos(d)*Math.cos(h);
  const y = Math.sin(p)*Math.sin(d)+Math.cos(p)*Math.cos(d)*Math.cos(h);
  return {x,y,z,alt:Math.asin(Math.max(-1,Math.min(1,y)))/radians,az:wrap(Math.atan2(x,z)/radians)};
}
export const orbitDistance = au => 4+5.5*Math.log1p(au);
