// Writes src/sample/family.json: a made-up family for trying the app. Nobody here is real.
import { writeFileSync } from "node:fs";

const people = [];
const P = (id, given, surname, sex, born, where, died, father, mother, extra = {}) =>
  people.push({ id, given, surname, sex, birth: { date: born, place: where }, death: died ? { date: died } : null, father, mother, ...extra });

P("ada", "Ada", "Merrow", "F", null, null, null, "jonah", "ines", { living: true });
P("theo", "Theo", "Merrow", "M", null, null, null, "jonah", "ines", { living: true });
P("jonah", "Jonah", "Merrow", "M", "1951-04-02", "Port Alder", "2019-10-11", "walter", "ruth", { link: { grade: "family" } });
P("ines", "Ines", "Calloway", "F", "1954-08-19", "Saltby", "2021-01-30", "arthur", null, { link: { grade: "family" } });
P("walter", "Walter", "Merrow", "M", "1922-02-14", "Port Alder", "1990-06-01", "silas", "edith");
P("ruth", "Ruth", "Fennick", "F", "1925-11-05", "Greyfield", "2008-03-17", "amos", "della");
P("arthur", "Arthur", "Calloway", "M", "1919", "Saltby", "1983", "henry", null, { link: { grade: "weak", note: "Two men named Henry Calloway lived in Saltby at the time." } });
P("henry", "Henry", "Calloway", "M", "~1885", "Saltby", "1941");
P("silas", "Silas", "Merrow", "M", "1891-07-30", "Port Alder", "1960-12-09", "gideon", "clara");
P("edith", "Edith", "Vance", "F", "1896", "Greyfield", "1971");
P("amos", "Amos", "Fennick", "M", "1894", "Greyfield", "1966");
P("della", "Della", "Roy", "F", "1899", null, null);
P("gideon", "Capt. Gideon", "Merrow", "M", "1858-05-21", "Port Alder", "1924-09-02", "nathaniel", null, { notes: "Master of the schooner Larkspur." });
P("clara", "Clara", "Osgood", "F", "1863", "Port Alder", "1937");
P("nathaniel", "Nathaniel", "Merrow", "M", "~1820", null, "1877");
P("lydia", "Lydia", "Merrow", "F", "1861", "Port Alder", "1940", "nathaniel", null);
P("rosa", "Rosa", "Pell", "F", "1888-01-09", "Saltby", "1969", null, "lydia", { notes: "The first woman to run the Saltby lifeboat station." });

writeFileSync(new URL("../src/sample/family.json", import.meta.url), `${JSON.stringify({
  title: "The Merrow family", subject: "ada", sample: true, people,
  marriages: [{ people: ["walter", "ruth"], date: "1947-06-14", place: "Greyfield" }],
  claims: [
    { id: "c1", when: "1883-03", place: "Port Alder", text: "Gideon took command of the schooner Larkspur.", confidence: "documented", people: ["gideon"], sources: ["log"] },
    { id: "c2", when: "1889-11-20", place: "Saltby", text: "The family says Gideon brought 14 people off a wreck in one night.", confidence: "tradition", people: ["gideon"], sources: ["aunt"] },
    { id: "c3", when: "1921", place: "Saltby", text: "Rosa Pell was put in charge of the lifeboat station.", confidence: "documented", people: ["rosa"], sources: ["paper"] },
    { id: "c4", when: "1820", text: "Nathaniel may have been born across the bay in Greyfield.", confidence: "speculative", people: ["nathaniel"], sources: ["aunt"] },
    { id: "c5", when: "1947-06-14", place: "Greyfield", text: "Walter Merrow married Ruth Fennick.", confidence: "probable", people: ["walter", "ruth"], sources: ["paper"] },
  ],
  sources: {
    log: { title: "Logbook of the Larkspur, 1883 to 1891" },
    aunt: { title: "A recorded talk with a great-aunt" },
    paper: { title: "Saltby Weekly Mail" },
  },
}, null, 1)}\n`);
