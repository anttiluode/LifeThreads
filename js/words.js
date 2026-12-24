/* Every word of the interface: key | English | Suomi | Svenska | Español | Português | Deutsch | Français
   Corrections from native speakers are very welcome. */
(function (root) {
'use strict';
const LANGS = {en: 'English', fi: 'Suomi', sv: 'Svenska', es: 'Español', pt: 'Português', de: 'Deutsch', fr: 'Français'}, order = Object.keys(LANGS);
const T = `
tree|Family tree|Sukupuu|Släktträd|Árbol genealógico|Árvore genealógica|Stammbaum|Arbre généalogique
family|{s} family|Suku {s}|Släkten {s}|Familia {s}|Família {s}|Familie {s}|Famille {s}
sub|{n} people, seen from {p}|{n} henkilöä, keskellä {p}|{n} personer, sedda från {p}|{n} personas, vistas desde {p}|{n} pessoas, vistas a partir de {p}|{n} Personen, gesehen von {p}|{n} personnes, vues depuis {p}
tag|Every life is a thread. Height is time.|Jokainen elämä on lanka. Korkeus on aika.|Varje liv är en tråd. Höjden är tiden.|Cada vida es un hilo. La altura es el tiempo.|Cada vida é um fio. A altura é o tempo.|Jedes Leben ist ein Faden. Die Höhe ist die Zeit.|Chaque vie est un fil. La hauteur est le temps.
roots|Roots|Juuret|Rötter|Raíces|Raízes|Wurzeln|Racines
loom|Loom|Kangas|Väv|Telar|Tear|Webstuhl|Métier
land|Land|Maa|Land|Tierra|Terra|Land|Terre
globe|Globe|Maapallo|Jordglob|Globo|Globo|Globus|Globe
h_roots|The chosen person is at the centre. Each step outward is one family step away, and lower means longer ago.|Valittu henkilö on keskellä. Jokainen askel ulospäin on yksi askel suvussa, ja alempana on kauempana ajassa.|Den valda personen är i mitten. Varje steg utåt är ett steg i släkten, och längre ner är längre sedan.|La persona elegida está en el centro. Cada paso hacia fuera es un paso en la familia, y más abajo es más antiguo.|A pessoa escolhida está no centro. Cada passo para fora é um passo na família, e mais abaixo é mais antigo.|Die gewählte Person steht in der Mitte. Jeder Schritt nach außen ist ein Schritt in der Familie, weiter unten heißt länger her.|La personne choisie est au centre. Chaque pas vers l’extérieur est un pas dans la famille, et plus bas veut dire plus ancien.
h_loom|The same threads laid flat, father’s side to the left and mother’s to the right.|Samat langat tasossa: isän suku vasemmalla, äidin oikealla.|Samma trådar utlagda platt: faderns sida till vänster, moderns till höger.|Los mismos hilos en plano: el lado del padre a la izquierda y el de la madre a la derecha.|Os mesmos fios em plano: o lado do pai à esquerda e o da mãe à direita.|Dieselben Fäden flach ausgelegt: Vaterseite links, Mutterseite rechts.|Les mêmes fils à plat : côté du père à gauche, côté de la mère à droite.
above|From above|Ylhäältä|Uppifrån|Desde arriba|De cima|Von oben|Vu d’en haut
h_drag|Drag to move the map, north stays up. Use the right button to turn and tilt.|Siirrä karttaa vetämällä, pohjoinen pysyy ylhäällä. Käännä ja kallista oikealla painikkeella.|Dra för att flytta kartan, norr är alltid uppåt. Vrid och luta med höger knapp.|Arrastra para mover el mapa; el norte queda arriba. Gira e inclina con el botón derecho.|Arraste para mover o mapa; o norte fica em cima. Gire e incline com o botão direito.|Ziehen bewegt die Karte, Norden bleibt oben. Drehen und kippen mit der rechten Maustaste.|Glissez pour déplacer la carte, le nord reste en haut. Tournez et inclinez avec le bouton droit.
h_land|Threads stand where people lived and rise through time.|Langat nousevat paikoista, joissa ihmiset elivät.|Trådarna står där människor levde och stiger genom tiden.|Los hilos están donde vivió la gente y suben con el tiempo.|Os fios estão onde as pessoas viveram e sobem com o tempo.|Die Fäden stehen, wo die Menschen lebten, und steigen durch die Zeit.|Les fils se dressent là où les gens ont vécu et montent avec le temps.
h_none|Left out here, with no usable place in the file: {n}.|{n} henkilöltä puuttuu tunnistettava paikka, eikä heitä näytetä tässä.|{n} personer saknar användbar plats i filen och visas inte här.|{n} personas no tienen un lugar claro en el archivo y no aparecen aquí.|{n} pessoas não têm um lugar claro no ficheiro e não aparecem aqui.|{n} Personen haben keinen brauchbaren Ort in der Datei und fehlen hier.|{n} personnes n’ont pas de lieu exploitable dans le fichier et sont absentes ici.
h_wide|Known only by region or country, and standing at its middle: {n}.|{n} tunnetaan vain alueen tai maan tarkkuudella, ja he ovat sen keskellä.|{n} är bara kända på region eller land och står i dess mitt.|{n} solo se conocen por región o país y están en su centro.|{n} só se conhecem pela região ou país e estão no seu centro.|{n} sind nur nach Region oder Land bekannt und stehen in deren Mitte.|{n} ne sont connues que par région ou pays et se trouvent en son centre.
h_tall|Mountains are drawn {n} times taller than they are.|Vuoret on piirretty {n} kertaa todellista korkeammiksi.|Bergen är ritade {n} gånger högre än i verkligheten.|Las montañas se dibujan {n} veces más altas de lo que son.|As montanhas estão desenhadas {n} vezes mais altas do que são.|Berge sind {n}-mal höher gezeichnet, als sie sind.|Les montagnes sont dessinées {n} fois plus hautes qu’en réalité.
find|Find a person|Etsi henkilö|Sök person|Buscar persona|Procurar pessoa|Person suchen|Chercher une personne
line|Walk the deepest line|Kulje pisin linja|Följ den djupaste linjen|Recorrer la línea más larga|Percorrer a linha mais longa|Die längste Linie gehen|Suivre la plus longue lignée
facts|What the file says|Mitä tiedosto kertoo|Vad filen berättar|Lo que dice el archivo|O que diz o ficheiro|Was die Datei erzählt|Ce que dit le fichier
hist|History they lived through|Historia, jonka he elivät|Historien de levde genom|La historia que vivieron|A história que viveram|Geschichte, die sie erlebten|L’histoire qu’ils ont vécue
check|Things to check|Tarkistettavaa|Att kontrollera|Para revisar|A verificar|Zu prüfen|À vérifier
hide|Hide living people|Piilota elossa olevat|Dölj levande personer|Ocultar personas vivas|Ocultar pessoas vivas|Lebende verbergen|Masquer les vivants
turn|Turn slowly|Pyöritä hitaasti|Vrid långsamt|Girar despacio|Rodar devagar|Langsam drehen|Tourner lentement
open|Open another file|Avaa toinen tiedosto|Öppna en annan fil|Abrir otro archivo|Abrir outro ficheiro|Andere Datei öffnen|Ouvrir un autre fichier
pic|Save a picture|Tallenna kuva|Spara en bild|Guardar una imagen|Guardar uma imagem|Bild speichern|Enregistrer une image
share|Save as one page|Tallenna yhdeksi sivuksi|Spara som en sida|Guardar como una página|Guardar como uma página|Als eine Seite speichern|Enregistrer en une page
share_t|This makes one file that opens in any browser. It holds the family data, so think about who gets it.|Tästä tulee yksi tiedosto, joka aukeaa missä tahansa selaimessa. Siinä on suvun tiedot, joten mieti kenelle annat sen.|Det blir en fil som öppnas i vilken webbläsare som helst. Den innehåller släktens uppgifter, så tänk på vem som får den.|Se crea un archivo que se abre en cualquier navegador. Contiene los datos de la familia: piensa a quién se lo das.|Cria-se um ficheiro que abre em qualquer navegador. Contém os dados da família: pense a quem o dá.|Es entsteht eine Datei, die sich in jedem Browser öffnet. Sie enthält die Familiendaten, überlegen Sie also, wer sie bekommt.|Cela crée un fichier qui s’ouvre dans tout navigateur. Il contient les données de la famille : réfléchissez à qui vous le donnez.
share_no|Without living people|Ilman elossa olevia|Utan levande personer|Sin personas vivas|Sem pessoas vivas|Ohne Lebende|Sans les vivants
share_all|With everyone|Kaikki mukana|Med alla|Con todos|Com todos|Mit allen|Avec tout le monde
share_note|Notes about people who have died are kept as written. They can mention the living, so read them first.|Kuolleita koskevat muistiinpanot jäävät ennalleen. Niissä voidaan mainita eläviä, joten lue ne ensin.|Anteckningar om avlidna behålls som de är. De kan nämna levande, så läs dem först.|Las notas sobre fallecidos se conservan tal cual. Pueden mencionar a vivos: léelas antes.|As notas sobre falecidos ficam como estão. Podem mencionar vivos: leia-as antes.|Notizen zu Verstorbenen bleiben unverändert. Sie können Lebende erwähnen, bitte vorher lesen.|Les notes sur les défunts sont conservées telles quelles. Elles peuvent citer des vivants : lisez-les d’abord.
grow|Grow|Kasvata|Väx|Crecer|Crescer|Wachsen|Pousser
pause|Pause|Tauko|Paus|Pausa|Pausa|Pause|Pause
s_h|Open a family tree|Avaa sukupuu|Öppna ett släktträd|Abre un árbol genealógico|Abra uma árvore genealógica|Einen Stammbaum öffnen|Ouvrir un arbre généalogique
s_p|Drop a GEDCOM file (.ged) here, or several of the same family to join them. They are read on this computer and never uploaded.|Pudota GEDCOM-tiedosto (.ged) tähän, tai useita saman suvun tiedostoja yhdistettäväksi. Ne luetaan tällä koneella, eikä niitä lähetetä minnekään.|Släpp en GEDCOM-fil (.ged) här, eller flera från samma släkt för att slå ihop dem. De läses på den här datorn och laddas aldrig upp.|Suelta aquí un archivo GEDCOM (.ged), o varios de la misma familia para unirlos. Se leen en este ordenador y nunca se suben.|Largue aqui um ficheiro GEDCOM (.ged), ou vários da mesma família para os juntar. São lidos neste computador e nunca enviados.|Legen Sie hier eine GEDCOM-Datei (.ged) ab, oder mehrere derselben Familie, um sie zu verbinden. Sie werden auf diesem Computer gelesen und nie hochgeladen.|Déposez ici un fichier GEDCOM (.ged), ou plusieurs de la même famille pour les réunir. Ils sont lus sur cet ordinateur et jamais envoyés.
s_how|MyHeritage, Geni, Ancestry, FamilySearch tools and most family tree programs can export one.|MyHeritage, Geni, Ancestry ja useimmat sukututkimusohjelmat osaavat tehdä sellaisen.|MyHeritage, Geni, Ancestry och de flesta släktprogram kan exportera en.|MyHeritage, Geni, Ancestry y casi todos los programas de genealogía pueden exportarlo.|MyHeritage, Geni, Ancestry e quase todos os programas de genealogia podem exportá-lo.|MyHeritage, Geni, Ancestry und die meisten Ahnenprogramme können eine exportieren.|MyHeritage, Geni, Ancestry et la plupart des logiciels de généalogie peuvent en exporter un.
s_open|Choose a file|Valitse tiedosto|Välj en fil|Elegir archivo|Escolher ficheiro|Datei wählen|Choisir un fichier
s_sample|Show an invented family|Näytä keksitty suku|Visa en påhittad släkt|Ver una familia inventada|Ver uma família inventada|Eine erfundene Familie zeigen|Voir une famille inventée
s_wait|Reading the file and finding the places…|Luetaan tiedostoa ja etsitään paikkoja…|Läser filen och söker platserna…|Leyendo el archivo y buscando los lugares…|A ler o ficheiro e a procurar os lugares…|Datei wird gelesen, Orte werden gesucht…|Lecture du fichier et recherche des lieux…
s_bad|No people were found in that file. Is it a GEDCOM (.ged) file?|Tiedostosta ei löytynyt henkilöitä. Onko se GEDCOM-tiedosto (.ged)?|Inga personer hittades i filen. Är det en GEDCOM-fil (.ged)?|No se encontraron personas en ese archivo. ¿Es un archivo GEDCOM (.ged)?|Não foram encontradas pessoas nesse ficheiro. É um ficheiro GEDCOM (.ged)?|In der Datei wurden keine Personen gefunden. Ist es eine GEDCOM-Datei (.ged)?|Aucune personne trouvée dans ce fichier. Est-ce un fichier GEDCOM (.ged) ?
nobody|No one by that name|Ei löytynyt|Ingen med det namnet|Nadie con ese nombre|Ninguém com esse nome|Niemand mit diesem Namen|Personne de ce nom
unknown|Not known from the file|Ei selviä tiedostosta|Framgår inte av filen|No consta en el archivo|Não consta do ficheiro|Aus der Datei nicht bekannt|Inconnu d’après le fichier
side|{p}’s side|{p} – suku|{p} – sidan|Lado de {p}|Lado de {p}|Seite von {p}|Côté de {p}
noname|Name not in the file|Nimi puuttuu|Namn saknas|Sin nombre en el archivo|Sem nome no ficheiro|Name fehlt|Nom absent du fichier
living|Living person|Elossa oleva|Levande person|Persona viva|Pessoa viva|Lebende Person|Personne vivante
l_hidden|Details are hidden for living people.|Elossa olevien tiedot on piilotettu.|Uppgifter om levande är dolda.|Los datos de personas vivas están ocultos.|Os dados de pessoas vivas estão ocultos.|Angaben zu Lebenden sind verborgen.|Les données des vivants sont masquées.
active|active {a}|mainittu {a}|nämnd {a}|activo {a}|ativo {a}|erwähnt {a}|actif {a}
BIRT|Born|Syntyi|Född|Nació|Nasceu|Geboren|Naissance
CHR|Christened|Kastettu|Döpt|Bautizo|Batismo|Getauft|Baptême
BAPM|Baptised|Kastettu|Döpt|Bautizo|Batismo|Getauft|Baptême
DEAT|Died|Kuoli|Död|Murió|Morreu|Gestorben|Décès
BURI|Buried|Haudattu|Begravd|Entierro|Sepultura|Begraben|Inhumation
MARR|Married|Avioliitto|Gift|Matrimonio|Casamento|Heirat|Mariage
DIV|Divorced|Ero|Skild|Divorcio|Divórcio|Geschieden|Divorce
RESI|Lived|Asui|Bodde|Vivió|Viveu|Wohnte|Résidence
OCCU|Work|Ammatti|Yrke|Oficio|Profissão|Beruf|Métier
EMIG|Emigrated|Muutti maasta|Utvandrade|Emigró|Emigrou|Ausgewandert|Émigration
IMMI|Immigrated|Muutti maahan|Invandrade|Inmigró|Imigrou|Eingewandert|Immigration
CENS|Census|Väestönlaskenta|Folkräkning|Censo|Censo|Volkszählung|Recensement
GRAD|Graduated|Valmistui|Examen|Graduación|Formatura|Abschluss|Diplôme
CONF|Confirmed|Ripille|Konfirmerad|Confirmación|Crisma|Konfirmiert|Confirmation
NATU|Naturalised|Kansalaisuus|Medborgarskap|Naturalización|Naturalização|Eingebürgert|Naturalisation
RETI|Retired|Eläkkeelle|Pension|Jubilación|Reforma|Ruhestand|Retraite
EVEN|Event|Tapahtuma|Händelse|Suceso|Acontecimento|Ereignis|Événement
ENGA|Engaged|Kihlaus|Förlovad|Compromiso|Noivado|Verlobt|Fiançailles
WILL|Will|Testamentti|Testamente|Testamento|Testamento|Testament|Testament
PROB|Probate|Perunkirjoitus|Bouppteckning|Sucesión|Inventário|Nachlass|Succession
notin|not in the file|ei tiedostossa|saknas i filen|no consta|não consta|nicht in der Datei|absent du fichier
married|Married name|Avionimi|Namn som gift|Apellido de casada|Nome de casada|Ehename|Nom marital
also|Also written|Kirjoitettu myös|Skrivs även|También escrito|Também escrito|Auch geschrieben|Aussi écrit
source|Source|Lähde|Källa|Fuente|Fonte|Quelle|Source
differ|The files disagree|Tiedostot ovat eri mieltä|Filerna säger olika|Los archivos no coinciden|Os ficheiros não coincidem|Die Dateien widersprechen sich|Les fichiers se contredisent
parents|Parents|Vanhemmat|Föräldrar|Padres|Pais|Eltern|Parents
partners|Partners|Puolisot|Partner|Parejas|Cônjuges|Partner|Conjoints
children|Children|Lapset|Barn|Hijos|Filhos|Kinder|Enfants
adopted|adopted|adoptio|adopterad|adopción|adoção|adoptiert|adoption
foster|foster|sijaisvanhemmat|fosterbarn|acogida|acolhimento|Pflegekind|placement
step|step|puolison lapsi|styvbarn|padrastro o madrastra|padrasto ou madrasta|Stiefkind|beau-parent
other|other than by birth|muu kuin syntyperä|annat än födsel|no por nacimiento|não por nascimento|nicht leiblich|autre que par naissance
stepno|Step {i} of {n} back in time|Askel {i} / {n} ajassa taaksepäin|Steg {i} av {n} bakåt i tiden|Paso {i} de {n} hacia atrás|Passo {i} de {n} para trás|Schritt {i} von {n} zurück|Étape {i} sur {n} en arrière
back|Back|Takaisin|Tillbaka|Volver|Voltar|Zurück|Retour
further|Further|Eteenpäin|Vidare|Seguir|Seguir|Weiter|Plus loin
endwalk|End the walk|Lopeta kulku|Avsluta|Terminar|Terminar|Beenden|Terminer
walkto|Walk from the centre to here|Kulje keskeltä tänne|Gå från mitten hit|Ir del centro hasta aquí|Ir do centro até aqui|Von der Mitte hierher gehen|Aller du centre jusqu’ici
centre|Put at the centre|Aseta keskelle|Sätt i mitten|Poner en el centro|Pôr no centro|In die Mitte stellen|Mettre au centre
close|Close|Sulje|Stäng|Cerrar|Fechar|Schließen|Fermer
alive|{n} known alive|{n} tiettävästi elossa|{n} kända i livet|{n} vivos según el archivo|{n} vivos segundo o ficheiro|{n} nachweislich am Leben|{n} vivants connus
f_first|Earliest birth|Varhaisin syntymä|Tidigaste födelse|Nacimiento más antiguo|Nascimento mais antigo|Früheste Geburt|Naissance la plus ancienne
f_long|Longest life|Pisin elämä|Längsta liv|Vida más larga|Vida mais longa|Längstes Leben|Vie la plus longue
f_kids|Most children in the file|Eniten lapsia|Flest barn i filen|Más hijos en el archivo|Mais filhos no ficheiro|Meiste Kinder in der Datei|Le plus d’enfants dans le fichier
f_deep|Deepest line|Pisin linja|Djupaste linjen|Línea más larga|Linha mais longa|Längste Linie|Plus longue lignée
f_far|Longest move|Pisin muutto|Längsta flytten|Traslado más largo|Mudança mais longa|Weitester Umzug|Plus long déplacement
f_names|Most common first names|Yleisimmät etunimet|Vanligaste förnamnen|Nombres más comunes|Nomes mais comuns|Häufigste Vornamen|Prénoms les plus courants
f_age|Born {y}–{z}|Syntyneet {y}–{z}|Födda {y}–{z}|Nacidos {y}–{z}|Nascidos {y}–{z}|Geboren {y}–{z}|Nés {y}–{z}
f_land|Countries|Maat|Länder|Países|Países|Länder|Pays
v_long|about {n} years|noin {n} vuotta|omkring {n} år|unos {n} años|cerca de {n} anos|etwa {n} Jahre|environ {n} ans
v_kids|{n} children|{n} lasta|{n} barn|{n} hijos|{n} filhos|{n} Kinder|{n} enfants
v_deep|{n} generations back|{n} sukupolvea taaksepäin|{n} generationer bakåt|{n} generaciones atrás|{n} gerações atrás|{n} Generationen zurück|{n} générations en arrière
v_far|{a} to {b}, about {n} km|{a} – {b}, noin {n} km|{a} till {b}, omkring {n} km|de {a} a {b}, unos {n} km|de {a} a {b}, cerca de {n} km|{a} nach {b}, etwa {n} km|de {a} à {b}, environ {n} km
v_age|half lived past {n}, among {m} who reached 15 and have both years in the file|puolet eli yli {n}-vuotiaiksi, kun lasketaan {m} henkilöä, jotka täyttivät 15 ja joiden vuodet tunnetaan|hälften blev äldre än {n}, bland {m} som fyllde 15 och har båda åren i filen|la mitad pasó de {n} años, entre {m} que llegaron a 15 y tienen ambos años en el archivo|metade passou dos {n} anos, entre {m} que chegaram aos 15 e têm ambos os anos no ficheiro|die Hälfte wurde älter als {n}, unter {m}, die 15 erreichten und beide Jahre in der Datei haben|la moitié a dépassé {n} ans, parmi {m} ayant atteint 15 ans et dont les deux années sont connues
ck_t|Dates and places that do not fit together. Often a typing slip, sometimes two people joined as one.|Vuosia ja paikkoja, jotka eivät sovi yhteen. Usein kirjoitusvirhe, joskus kaksi ihmistä yhtenä.|Datum och platser som inte går ihop. Ofta ett skrivfel, ibland två personer som blivit en.|Fechas y lugares que no encajan. A menudo un error al escribir, a veces dos personas unidas en una.|Datas e lugares que não batem certo. Muitas vezes um erro de escrita, às vezes duas pessoas juntas numa só.|Daten und Orte, die nicht zusammenpassen. Oft ein Tippfehler, manchmal zwei Personen in einer.|Dates et lieux qui ne concordent pas. Souvent une faute de frappe, parfois deux personnes confondues.
ck_0|No clashing dates found.|Ristiriitaisia vuosia ei löytynyt.|Inga motstridiga datum hittades.|No hay fechas contradictorias.|Não há datas contraditórias.|Keine widersprüchlichen Daten gefunden.|Aucune date contradictoire.
c_before|died {d}, before being born {b}|kuoli {d}, ennen syntymäänsä {b}|dog {d}, före födelsen {b}|murió en {d}, antes de nacer en {b}|morreu em {d}, antes de nascer em {b}|gestorben {d}, vor der Geburt {b}|mort en {d}, avant sa naissance en {b}
c_old|lived {n} years. Possible, but worth a look|eli {n} vuotta. Mahdollista, mutta kannattaa tarkistaa|levde {n} år. Möjligt, men värt att kontrollera|vivió {n} años. Posible, pero conviene revisarlo|viveu {n} anos. Possível, mas convém verificar|lebte {n} Jahre. Möglich, aber prüfenswert|a vécu {n} ans. Possible, mais à vérifier
c_age|{q} would have been {n} at this birth|{q} olisi ollut {n}-vuotias tämän syntyessä|{q} skulle ha varit {n} vid denna födelse|{q} habría tenido {n} años en este nacimiento|{q} teria {n} anos neste nascimento|{q} wäre bei dieser Geburt {n} gewesen|{q} aurait eu {n} ans à cette naissance
c_after|born {b}, after {q} died in {d}|syntyi {b}, vaikka {q} kuoli {d}|född {b}, efter att {q} dog {d}|nació en {b}, después de que {q} muriera en {d}|nasceu em {b}, depois de {q} morrer em {d}|geboren {b}, nachdem {q} {d} gestorben war|né en {b}, après la mort de {q} en {d}
c_after_ok|born {b}, after {q} died in {d}. The other file says {alt}, which fits|syntyi {b}, vaikka {q} kuoli {d}. Toisen tiedoston mukaan {alt}, mikä sopii|född {b}, efter att {q} dog {d}. Den andra filen säger {alt}, vilket stämmer|nació en {b}, después de que {q} muriera en {d}. El otro archivo dice {alt}, que sí encaja|nasceu em {b}, depois de {q} morrer em {d}. O outro ficheiro diz {alt}, que bate certo|geboren {b}, nachdem {q} {d} gestorben war. Die andere Datei sagt {alt}, das passt|né en {b}, après la mort de {q} en {d}. L’autre fichier dit {alt}, ce qui concorde
c_parents|has {n} parents in the file|tiedostossa {n} vanhempaa|har {n} föräldrar i filen|tiene {n} padres en el archivo|tem {n} pais no ficheiro|hat {n} Eltern in der Datei|a {n} parents dans le fichier
c_married|married at {n}|avioitui {n}-vuotiaana|gifte sig vid {n}|se casó a los {n} años|casou aos {n} anos|heiratete mit {n}|marié à {n} ans
c_twice|same name, birth year and parents as another person: possibly entered twice|sama nimi, syntymävuosi ja vanhemmat kuin toisella: ehkä kirjattu kahdesti|samma namn, födelseår och föräldrar som en annan: kanske inlagd två gånger|mismo nombre, año y padres que otra persona: quizá está dos veces|mesmo nome, ano e pais que outra pessoa: talvez esteja duas vezes|gleicher Name, Jahrgang und Eltern wie eine andere Person: vielleicht doppelt|mêmes nom, année et parents qu’une autre personne : peut-être un doublon
c_text|{t}|{t}|{t}|{t}|{t}|{t}|{t}
places|Places|Paikat|Platser|Lugares|Lugares|Orte|Lieux
p_n|{n} place names to look at|{n} paikannimeä tarkistettavana|{n} ortnamn att se över|{n} lugares por revisar|{n} lugares a rever|{n} Ortsnamen zum Prüfen|{n} noms de lieux à revoir
p_missing|not found|ei löytynyt|hittades inte|no encontrado|não encontrado|nicht gefunden|introuvable
p_ambiguous|several places have this name, so it is not drawn|usealla paikalla on tämä nimi, joten sitä ei näytetä|flera platser har detta namn, så den visas inte|hay varios lugares con este nombre, así que no se muestra|há vários lugares com este nome, por isso não é mostrado|mehrere Orte heißen so, daher nicht gezeichnet|plusieurs lieux portent ce nom, il n’est donc pas dessiné
p_spelling|read as {t}|luettu: {t}|läst som {t}|leído como {t}|lido como {t}|gelesen als {t}|lu comme {t}
hi_t|Shown only when someone in the file was recorded in that country at the time.|Näytetään vain, jos joku tiedostossa on merkitty siihen maahan tuolloin.|Visas bara när någon i filen fanns i landet då.|Solo aparece si alguien del archivo constaba en ese país en ese momento.|Só aparece se alguém do ficheiro constava nesse país na altura.|Nur gezeigt, wenn jemand aus der Datei damals in dem Land verzeichnet war.|Affiché seulement si quelqu’un du fichier était recensé dans ce pays à ce moment.
hi_n|In the file there at the time: {n}|{n} suvusta oli siellä|{n} ur släkten var där|{n} de la familia estaban allí|{n} da família estavam lá|{n} aus der Familie waren dort|{n} de la famille y étaient
hi_no|No history notes for {c} yet.|Ei vielä historiatietoja: {c}.|Ännu ingen historik för {c}.|Aún no hay notas de historia para {c}.|Ainda não há notas de história para {c}.|Noch keine Geschichtsdaten für {c}.|Pas encore de repères historiques pour {c}.
hi_0|No history events match this family.|Historian tapahtumia ei löytynyt tälle suvulle.|Inga historiska händelser passar släkten.|Ningún suceso histórico coincide con esta familia.|Nenhum acontecimento histórico coincide com esta família.|Keine Ereignisse passen zu dieser Familie.|Aucun événement ne correspond à cette famille.
more|and {n} more|ja {n} muuta|och {n} till|y {n} más|e mais {n}|und {n} weitere|et {n} autres
me|the centre of this view|näkymän keskellä|i mitten av vyn|el centro de esta vista|o centro desta vista|die Mitte dieser Ansicht|le centre de cette vue
inlaw|related by marriage|sukua avioliiton kautta|släkt genom giftermål|familia política|parente por casamento|angeheiratet|parent par alliance
of|{s} of your {r}|{s}: {r}|{s} till: {r}|{s} de: {r}|{s} de: {r}|{s} von: {r}|{s} de : {r}
today|These places today|Paikat tänään|Platserna i dag|Estos lugares hoy|Estes lugares hoje|Diese Orte heute|Ces lieux aujourd’hui
photos|street photos|katukuvat|gatufoton|fotos de la calle|fotos da rua|Straßenfotos|photos de rue
sat|from above|ylhäältä|från ovan|desde arriba|de cima|von oben|vu du ciel
ABT|about|noin|omkring|hacia|cerca de|um|vers
BEF|before|ennen|före|antes de|antes de|vor|avant
AFT|after|jälkeen|efter|después de|depois de|nach|après`;
const W = Object.fromEntries(order.map(l => [l, {}])); for (const l of T.trim().split('\n')) { const [k, ...v] = l.split('|'); order.forEach((o, i) => W[o][k] = v[i]); }
let lang = 'en';
const t = (k, v = {}) => (W[lang][k] ?? W.en[k] ?? k).replace(/\{(\w+)\}/g, (m, x) => v[x] ?? '');

/* what a relative is called: u steps up to the shared ancestor, d steps down from it */
const g = (s, m, f, n) => s === 'M' ? m : s === 'F' ? f : n ?? `${m}/${f}`;
const KIN = {
en({u, d, sex, half}) { const G = n => n <= 0 ? '' : n <= 3 ? 'great-'.repeat(n) : n + '× great-', o = n => n + (n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');
  if (!d) return u === 1 ? g(sex, 'father', 'mother', 'parent') : G(u - 2) + g(sex, 'grandfather', 'grandmother', 'grandparent');
  if (!u) return d === 1 ? g(sex, 'son', 'daughter', 'child') : G(d - 2) + g(sex, 'grandson', 'granddaughter', 'grandchild');
  if (u === 1 && d === 1) return (half ? 'half-' : '') + g(sex, 'brother', 'sister', 'sibling');
  if (d === 1) return G(u - 2) + g(sex, 'uncle', 'aunt', 'aunt or uncle'); if (u === 1) return G(d - 2) + g(sex, 'nephew', 'niece', 'niece or nephew');
  const c = Math.min(u, d) - 1, r = Math.abs(u - d); return o(c) + ' cousin' + (r ? ` ${r === 1 ? 'once' : r === 2 ? 'twice' : r + ' times'} removed` : ''); },
fi({u, d, sex, side, half}) {
  if (!d) return u === 1 ? g(sex, 'isä', 'äiti', 'vanhempi') : u === 2 ? g(sex, 'isoisä', 'isoäiti', 'isovanhempi') : u === 3 ? g(sex, 'isoisoisä', 'isoisoäiti', 'isoisovanhempi') : g(sex, 'esi-isä', 'esiäiti', 'esivanhempi') + `, ${u} sukupolvea taaksepäin`;
  if (!u) return d === 1 ? g(sex, 'poika', 'tytär', 'lapsi') : d === 2 ? 'lapsenlapsi' : d === 3 ? 'lapsenlapsenlapsi' : `jälkeläinen, ${d} sukupolvea eteenpäin`;
  if (u === 1 && d === 1) return g(sex, 'veli', 'sisar', 'sisarus') + (half ? 'puoli' : ''); if (u === 2 && d === 1) return g(sex, side === 'M' ? 'setä' : side === 'F' ? 'eno' : 'setä/eno', 'täti', 'täti/setä/eno');
  if (u === 1 && d === 2) return 'sisaruksen ' + g(sex, 'poika', 'tytär', 'lapsi'); if (u === 2 && d === 2) return 'serkku'; if (u === 3 && d === 3) return 'pikkuserkku'; if (u === 4 && d === 4) return 'pikkupikkuserkku';
  return `kaukainen sukulainen, yhteinen esivanhempi ${u} sukupolvea taaksepäin`; },
sv({u, d, sex, side, half}) {
  if (!d) return u === 1 ? g(sex, 'far', 'mor', 'förälder') : u === 2 && side ? (side === 'M' ? 'far' : 'mor') + g(sex, 'far', 'mor', 'förälder') : g(sex, 'anfader', 'anmoder', 'ana') + `, ${u} generationer bakåt`;
  if (!u) return d === 1 ? g(sex, 'son', 'dotter', 'barn') : d === 2 ? 'barnbarn' : d === 3 ? 'barnbarnsbarn' : `ättling, ${d} generationer framåt`;
  if (u === 1 && d === 1) return (half ? 'halv' : '') + g(sex, 'bror', 'syster', 'syskon'); if (u === 2 && d === 1) return ((side === 'F' ? 'mor' : 'far') + g(sex, 'bror', 'syster', 'syskon')).replace('farsyster', 'faster').replace('morsyster', 'moster');
  if (u === 1 && d === 2) return 'syskonbarn'; if (u === 2 && d === 2) return 'kusin'; if (u === 3 && d === 3) return 'syssling'; return `avlägsen släkting, gemensam ana ${u} generationer bakåt`; },
es({u, d, sex, half}) {
  if (!d) return ['', g(sex, 'padre', 'madre'), g(sex, 'abuelo', 'abuela'), g(sex, 'bisabuelo', 'bisabuela'), g(sex, 'tatarabuelo', 'tatarabuela')][u] || g(sex, 'antepasado', 'antepasada') + `, ${u} generaciones atrás`;
  if (!u) return ['', g(sex, 'hijo', 'hija'), g(sex, 'nieto', 'nieta'), g(sex, 'bisnieto', 'bisnieta'), g(sex, 'tataranieto', 'tataranieta')][d] || `descendiente, ${d} generaciones después`;
  if (u === 1 && d === 1) return half ? g(sex, 'medio hermano', 'media hermana') : g(sex, 'hermano', 'hermana'); if (u === 2 && d === 1) return g(sex, 'tío', 'tía'); if (u === 3 && d === 1) return g(sex, 'tío abuelo', 'tía abuela');
  if (u === 1 && d === 2) return g(sex, 'sobrino', 'sobrina'); if (u === 1 && d === 3) return g(sex, 'sobrino nieto', 'sobrina nieta'); if (u === 2 && d === 2) return g(sex, 'primo', 'prima'); if (u === 3 && d === 3) return g(sex, 'primo segundo', 'prima segunda');
  return `pariente, antepasado común ${u} generaciones atrás`; },
pt({u, d, sex, half}) {
  if (!d) return ['', g(sex, 'pai', 'mãe'), g(sex, 'avô', 'avó'), g(sex, 'bisavô', 'bisavó'), g(sex, 'trisavô', 'trisavó')][u] || g(sex, 'antepassado', 'antepassada') + `, ${u} gerações atrás`;
  if (!u) return ['', g(sex, 'filho', 'filha'), g(sex, 'neto', 'neta'), g(sex, 'bisneto', 'bisneta'), g(sex, 'trineto', 'trineta')][d] || `descendente, ${d} gerações depois`;
  if (u === 1 && d === 1) return half ? g(sex, 'meio-irmão', 'meia-irmã') : g(sex, 'irmão', 'irmã'); if (u === 2 && d === 1) return g(sex, 'tio', 'tia'); if (u === 3 && d === 1) return g(sex, 'tio-avô', 'tia-avó');
  if (u === 1 && d === 2) return g(sex, 'sobrinho', 'sobrinha'); if (u === 1 && d === 3) return g(sex, 'sobrinho-neto', 'sobrinha-neta'); if (u === 2 && d === 2) return g(sex, 'primo', 'prima'); if (u === 3 && d === 3) return g(sex, 'primo em segundo grau', 'prima em segundo grau');
  return `parente, antepassado comum ${u} gerações atrás`; },
de({u, d, sex, half}) {
  if (!d) return u === 1 ? g(sex, 'Vater', 'Mutter', 'Elternteil') : u === 2 ? g(sex, 'Großvater', 'Großmutter', 'Großelternteil') : u === 3 ? g(sex, 'Urgroßvater', 'Urgroßmutter') : u === 4 ? g(sex, 'Ururgroßvater', 'Ururgroßmutter') : g(sex, 'Vorfahr', 'Vorfahrin') + `, ${u} Generationen zurück`;
  if (!u) return d === 1 ? g(sex, 'Sohn', 'Tochter', 'Kind') : d === 2 ? g(sex, 'Enkel', 'Enkelin') : d === 3 ? g(sex, 'Urenkel', 'Urenkelin') : g(sex, 'Nachfahr', 'Nachfahrin') + `, ${d} Generationen später`;
  if (u === 1 && d === 1) return (half ? 'Halb' : '') + (half ? g(sex, 'bruder', 'schwester', 'geschwister') : g(sex, 'Bruder', 'Schwester', 'Geschwister')); if (u === 2 && d === 1) return g(sex, 'Onkel', 'Tante'); if (u === 3 && d === 1) return g(sex, 'Großonkel', 'Großtante');
  if (u === 1 && d === 2) return g(sex, 'Neffe', 'Nichte'); if (u === 1 && d === 3) return g(sex, 'Großneffe', 'Großnichte'); if (u === 2 && d === 2) return g(sex, 'Cousin', 'Cousine'); if (u === 3 && d === 3) return g(sex, 'Cousin', 'Cousine') + ' 2. Grades';
  return `entfernt verwandt, gemeinsame Vorfahren ${u} Generationen zurück`; },
fr({u, d, sex, half}) {
  if (!d) return u === 1 ? g(sex, 'père', 'mère') : u <= 4 ? 'arrière-'.repeat(u - 2) + g(sex, 'grand-père', 'grand-mère') : `ancêtre, ${u} générations en arrière`;
  if (!u) return d === 1 ? g(sex, 'fils', 'fille') : d <= 4 ? 'arrière-'.repeat(d - 2) + g(sex, 'petit-fils', 'petite-fille') : `${g(sex, 'descendant', 'descendante')}, ${d} générations après`;
  if (u === 1 && d === 1) return (half ? 'demi-' : '') + g(sex, 'frère', 'sœur'); if (u === 2 && d === 1) return g(sex, 'oncle', 'tante'); if (u === 3 && d === 1) return g(sex, 'grand-oncle', 'grand-tante');
  if (u === 1 && d === 2) return g(sex, 'neveu', 'nièce'); if (u === 1 && d === 3) return g(sex, 'petit-neveu', 'petite-nièce'); if (u === 2 && d === 2) return g(sex, 'cousin germain', 'cousine germaine'); if (u === 3 && d === 3) return g(sex, 'cousin issu de germain', 'cousine issue de germain');
  return `parent éloigné, ancêtre commun ${u} générations en arrière`; }};
const SPOUSE = {en: ['husband', 'wife', 'partner'], fi: ['mies', 'vaimo', 'puoliso'], sv: ['man', 'hustru', 'partner'], es: ['marido', 'esposa', 'pareja'], pt: ['marido', 'esposa', 'cônjuge'], de: ['Ehemann', 'Ehefrau', 'Partner'], fr: ['mari', 'femme', 'conjoint']};
function kin(k) {
  if (!k) return t('inlaw'); const s = k.of && g(k.sex, ...SPOUSE[lang]);
  if (k.of) return k.of.u + k.of.d === 0 ? (lang === 'en' ? 'your ' + s : s) : t('of', {s, r: KIN[lang](k.of)});
  if (k.u + k.d === 0) return t('me'); return (lang === 'en' ? 'your ' : '') + KIN[lang](k);
}
const DW = () => ({ABT: t('ABT'), ABOUT: t('ABT'), CIRCA: t('ABT'), CA: t('ABT'), CAL: t('ABT'), EST: t('ABT'), BEF: t('BEF'), BEFORE: t('BEF'), AFT: t('AFT'), AFTER: t('AFT')});
root.Words = {t, kin, LANGS, W, dates: DW, get lang() { return lang; }, set lang(l) { if (W[l]) lang = l; }, guess(list) { for (const l of list || []) { const s = String(l).slice(0, 2).toLowerCase(); if (W[s]) return s; } return 'en'; }};
if (typeof module !== 'undefined') module.exports = root.Words;
})(typeof window !== 'undefined' ? window : globalThis);
