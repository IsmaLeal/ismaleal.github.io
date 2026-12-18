/* The relief under the map of netherlands.js (stage 6, its last part): the height of the ground of
   the Netherlands, and of Belgium and Germany where they enter the map, in metres above the sea,
   at the points of a regular grid.

   From ETOPO1 (Amante & Eakins, ETOPO1 1 Arc-Minute Global Relief Model, NOAA Technical
   Memorandum NESDIS NGDC-24, 2009, doi:10.7289/V5C8276M; public domain), as the grid of one point
   every 10 minutes of arc (about 18 km north to south) that Fatiando a Terra distributes:
   L. Uieda, "Fatiando a Terra Data: Earth - Topography grid at 10 arc-minute resolution", Zenodo,
   2022, doi:10.5281/zenodo.5882203 (CC BY 4.0), file raw/etopo1.gdf.xz of
   github.com/fatiando-data/earth-topography-10arcmin. That grid was made by the calculation
   service of ICGEM (GFZ Potsdam; Ince et al., Earth Syst. Sci. Data 11, 647, 2019) from a model of
   ETOPO1 in spherical harmonics ("etopo1-2250", to degree 720): it is smoothed, so its mountains are
   lower and gentler than the real ones (here at most 359 m).
   Made by a script outside this repository: the points of that grid inside the map and one more
   around it, unchanged but rounded to the metre, and 0 where they are below the sea (the sea floor
   is not the mould's). Their place on the map is that of netherlands.js: x = (lon − 3.25) cos 52°,
   y = 53.6 − lat, times 401.2 units of the map per degree (fitted on its cities).
     metres            metres of ground per unit of the map (one degree of latitude, 111.1 km)
     left, top         where the first point is, in units of the map
     across, down      units of the map from one point to the next, to the east and to the south
     columns, rows     points per row and rows, from north to south
     heights           metres, row by row */
export const NETHERLANDS_RELIEF = {"metres":276.9,"left":-20.58,"top":-26.76,"across":41.1672,"down":66.8667,"columns":26,"rows":19,"heights":[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,2,3,4,7,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,3,5,5,3,2,3,5,8,12,14,14,11,8,7,9,0,0,0,0,0,0,0,0,0,0,0,1,1,0,0,0,0,0,2,7,11,13,12,10,10,13,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,4,9,12,13,15,19,0,0,0,0,0,0,0,0,0,0,3,2,0,0,0,2,5,6,6,7,11,17,23,28,30,34,0,0,0,0,0,0,0,0,0,0,1,0,0,0,7,16,22,22,16,10,9,15,25,33,35,36,0,0,0,0,0,0,0,0,0,0,0,0,0,0,11,24,31,28,16,5,3,14,31,46,51,49,0,0,0,0,0,0,0,0,0,1,0,0,0,6,16,27,32,27,17,9,14,33,58,77,84,80,0,0,0,0,0,0,0,1,0,0,0,0,0,3,10,17,21,21,17,18,27,44,63,75,78,75,0,0,0,0,0,0,0,0,0,0,0,0,0,0,2,6,12,16,20,23,26,29,33,38,45,53,0,0,0,0,0,0,0,4,8,11,13,14,15,16,16,16,19,25,30,31,28,25,31,51,84,119,0,0,0,0,0,0,2,8,14,17,22,29,37,41,39,33,30,33,38,41,40,46,71,122,190,250,1,0,0,0,0,0,4,7,6,7,13,26,41,49,46,37,33,39,48,52,49,54,84,148,230,303,22,19,14,11,14,19,22,19,13,9,13,25,38,44,43,42,52,72,88,86,63,40,43,85,157,235,39,40,37,36,40,47,53,55,54,53,57,62,65,65,68,85,121,164,192,183,139,82,46,51,95,163,30,34,38,43,53,66,82,99,113,125,133,133,128,125,136,174,237,306,355,359,319,254,195,161,157,181]};
