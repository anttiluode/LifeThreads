# Life Threads

A family tree you can walk through. Every life is a thread, and height is time.

**Try it: https://anttiluode.github.io/LifeThreads/**

![An invented family, seen as roots](sample/roots.png)

Open the link above, or download this and open `index.html`, then drop a GEDCOM file (`.ged`) on it, or press
**Show an invented family**. There is nothing to install, and the file is read on your
own computer: it is never uploaded.

## Four ways to see the same people

- **Roots.** One person at the centre, ancestors winding outward and down into the past.
- **Loom.** The same threads laid flat, father's side to the left and mother's to the right.
- **Land.** The real, curved Earth seen from close by, with its mountains and valleys. Time rises from the ground:
  threads stand where people lived and bend when they moved. Drag to move it; north stays up. The right mouse button turns and tilts, and **From above** shows it as a plain map.
- **Globe.** The same on the whole Earth, for families that crossed oceans.

Mountains are drawn taller than they are, and the page says by how much.

![The same invented family standing on the land](sample/land.png)

**Grow** plays the family from its first year to today. **Walk the deepest line** goes back one
parent at a time. Click anyone to see how they are related, or to put them at the centre.

## Any country, seven languages

- Places are looked up in a list covering nearly every country, villages included. Only the countries your family needs are loaded.
- **History they lived through** shows wars, famines and the like from the countries where someone in
  your file was recorded at that time, and who they were. No one there, nothing shown. If a
  country has no history notes yet, the page says so.
- English, Finnish, Swedish, Spanish, Portuguese, German and French, with each language's own words for relatives.
- A person's card has links to street photos (Mapillary) and a satellite view (Google Maps) of the places they lived.
  Nothing is sent until you click one, and then only the point on the map.

The history notes (`data/history.js`, 89 countries) were written from general knowledge and have not been checked
against sources. The translations have not been read by native speakers. Corrections to both are very welcome.

## It does not guess

- A bright thread is backed by dates in the file. A faint one only marks where a person
  probably belongs, so that the tree holds together. Faint parts are never given a year.
- Former names work too: `Sorquitten, Kr. Sensburg, Ostpreußen` is found in Poland and shown as Sorquitten (Sorkwity). The same goes for Hungarian names in Slovakia and Romania, Polish names in Lithuania and Ukraine, and Finnish names in Karelia. Adding the province or *Kreis* helps when a name is common.
- A place name shared by several places is left off the map and listed, not chosen for you.
  A village that is not in the list is drawn at its parish, and one known only by country at the middle of it.
- **Things to check** lists what does not fit: a child born after its mother died, a parent aged 12,
  likely typing slips in place names.

## Several files, one family

Drop several files at once, for example from MyHeritage and Geni, and they are joined. Starting from the
first person in each file, the trees are walked side by side. Two records become one only when a year or a
first name supports it (Henrik and Heikki, or Britha and Riitta, count as the same name). When the files
disagree on a birth, death or marriage year, both are kept and shown. The first file's names are the main ones.

    node tools/merge.js merged.ged first.ged second.ged

also writes a report of what was joined and where the files disagree. The first person in every file must be the same person.

## One file for the family

    node tools/single_file.js family.ged "Our family.html"
    node tools/single_file.js family.ged "To share.html" --hide-living

**Save as one page** on the website does the same. It makes a single page that opens with a double-click. E-mail addresses, phone numbers and
photo links are always taken out. `--hide-living` also removes the details of anyone who may still be alive. Notes about people who have died are kept as written, so read them first: they can mention the living.
The page contains the family data, so treat it with the same care as the `.ged` file.
`.gitignore` keeps family files out of the repository.

To place a name yourself, write `{"Pyhäjärvi": [60.53, 24.21]}` in a JSON file and add `--places file.json`.

## Calm on purpose

Nothing blinks or pulses, the camera glides, and threads dim while they change view. The
"reduce motion" setting is respected. It has been measured on a few short recordings only, and
that is not a medical safety clearance.

## Limits

Photos are not shown. Adoptive, foster and step-parents are drawn with fainter ties. An invented tree of 10,000 people
loaded in a few seconds on one ordinary PC, but a crowd that size is hard to read. Borders are today's.

Tests: `node tests/test.js`

`tools/build_places.js` rebuilds the place files from GeoNames downloads, and `tools/build_old_names.js` the former names.

Place names: [GeoNames](https://www.geonames.org), CC BY 4.0. Former names: GeoNames and [Wikidata](https://www.wikidata.org), CC0. Map lines: Natural Earth, public domain.
Heights: NOAA ETOPO1, public domain (`tools/build_relief.py`).
3D: three.js, MIT. This project: MIT.
