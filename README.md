# Life Threads

A family tree you can walk through. Every life is a thread, and height is time.

**Try it: https://anttiluode.github.io/LifeThreads/**

![An invented family, seen as roots](sample/roots.png)

Open the link above, or download this and open `index.html`, then drop a GEDCOM file (`.ged`) on it, or press
**Show an invented family**. There is nothing to install, and the file is read on your
own computer: it is never uploaded.

## Three ways to see the same people

- **Roots.** One person at the centre, ancestors winding outward and down into the past.
- **Loom.** The same threads laid flat, father's side to the left and mother's to the right.
- **Land.** A map with time rising from it. Threads stand where people lived and bend when they moved.

**Grow** plays the family from its first year to today. **Walk the deepest line** goes back one
parent at a time. Click anyone to see how they are related, or to put them at the centre.

## It does not guess

- A bright thread is backed by dates in the file. A faint one only marks where a person
  probably belongs, so that the tree holds together. Faint parts are never given a year.
- A place name shared by several places is left off the map and listed, not chosen for you.
  Villages are drawn at their parish.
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

    python tools/single_file.py family.ged "Our family.html"
    python tools/single_file.py family.ged "To share.html" --hide-living

This makes a single page that opens with a double-click. E-mail addresses, phone numbers and
photo links are always taken out. `--hide-living` also removes the details of anyone who may still be alive. Notes about people who have died are kept as written, so read them first: they can mention the living.
The page contains the family data, so treat it with the same care as the `.ged` file.
`.gitignore` keeps family files out of the repository.

To place a name yourself, write `{"Pyhäjärvi": [60.53, 24.21]}` in a JSON file and add `--places file.json`.

## Calm on purpose

Nothing blinks or pulses, the camera glides, and threads dim while they change view. The
"reduce motion" setting is respected. It has been measured on a few short recordings only, and
that is not a medical safety clearance.

## Limits

Photos are not shown. Adoption and step-parents are drawn like any other parent. Relationship words are in
English. It has been tried with trees of up to 642 people, not with thousands. Old ANSEL-encoded files will show wrong accents.

Tests: `node tests/test.js`

Place names: [GeoNames](https://www.geonames.org), CC BY 4.0. Map lines: Natural Earth, public domain.
3D: three.js, MIT. This project: MIT.
