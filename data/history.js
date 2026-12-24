/* Events shown on the timeline. One line each: from|to|English|name in the country's own language (optional).
   An event is shown only when someone in the file was recorded in that country at the time.
   Corrections and new countries are welcome: add a line or a block, with the two-letter country code. */
var HISTORY = {
FI: `1596|1597|Cudgel War|Nuijasota
1695|1697|Great famine|Suuret kuolonvuodet
1713|1721|Great Wrath|Isoviha
1742|1743|Lesser Wrath|Pikkuviha
1808|1809|Finnish War|Suomen sota
1866|1868|Famine years|Suuret nälkävuodet
1917|1917|Independence|Itsenäistyminen
1918|1918|Civil War|Sisällissota
1939|1940|Winter War|Talvisota
1941|1944|Continuation War|Jatkosota`,
SE: `1563|1570|Northern Seven Years' War|Nordiska sjuårskriget
1700|1721|Great Northern War|Stora nordiska kriget
1710|1713|Plague|Pesten
1757|1762|Pomeranian War|Pommerska kriget
1808|1809|Finnish War, loss of Finland|Finska kriget
1867|1869|Famine and emigration|Nödåren
1918|1920|Spanish flu|Spanska sjukan
1939|1945|Second World War, neutral|Beredskapstiden`,
NO: `1700|1720|Great Northern War|Den store nordiske krig
1807|1814|Gunboat War and blockade|Napoleonskrigene
1814|1814|Constitution, union with Sweden|Grunnloven
1905|1905|End of union with Sweden|Unionsoppløsningen
1918|1920|Spanish flu|Spanskesyken
1940|1945|German occupation|Okkupasjonen`,
DK: `1657|1660|Wars with Sweden|Svenskekrigene
1711|1711|Plague in Copenhagen|Pesten
1807|1814|War with Britain|Englandskrigene
1848|1851|First Schleswig War|Treårskrigen
1864|1864|Second Schleswig War|Krigen i 1864
1940|1945|German occupation|Besættelsen`,
IS: `1783|1785|Laki eruption and famine|Móðuharðindin
1875|1875|Askja eruption, emigration|
1918|1918|Sovereignty|Fullveldi
1944|1944|Republic|Lýðveldið`,
EE: `1700|1721|Great Northern War|Põhjasõda
1710|1711|Plague|Katk
1816|1819|End of serfdom|
1918|1920|War of Independence|Vabadussõda
1940|1945|Occupations and war|
1991|1991|Independence restored|Taasiseseisvumine`,
LV: `1700|1721|Great Northern War|
1817|1819|End of serfdom in Courland and Livonia|
1918|1920|War of Independence|Neatkarības karš
1940|1945|Occupations and war|
1991|1991|Independence restored|`,
LT: `1709|1711|Plague|
1795|1795|Third Partition|
1863|1864|January Uprising|
1918|1918|Independence|
1940|1945|Occupations and war|
1990|1990|Independence restored|`,
RU: `1700|1721|Great Northern War|Северная война
1812|1812|Napoleon's invasion|Отечественная война
1861|1861|End of serfdom|Отмена крепостного права
1891|1892|Famine|
1914|1917|First World War|
1917|1922|Revolution and Civil War|Революция и Гражданская война
1932|1933|Famine|
1941|1945|War with Germany|Великая Отечественная война
1991|1991|End of the Soviet Union|`,
UA: `1648|1657|Khmelnytsky Uprising|
1861|1861|End of serfdom in the Russian Empire|
1917|1921|War of Independence|
1932|1933|Holodomor|Голодомор
1941|1944|German occupation|
1991|1991|Independence|Незалежність`,
BY: `1812|1812|Napoleon's campaign|
1863|1864|January Uprising|
1941|1944|German occupation|
1991|1991|Independence|`,
PL: `1655|1660|Swedish Deluge|Potop szwedzki
1772|1795|Partitions of Poland|Rozbiory
1830|1831|November Uprising|Powstanie listopadowe
1863|1864|January Uprising|Powstanie styczniowe
1918|1918|Independence|Niepodległość
1939|1945|Occupation and war|Okupacja
1980|1981|Solidarity|Solidarność
1989|1989|End of communist rule|`,
CZ: `1618|1648|Thirty Years' War|Třicetiletá válka
1781|1781|End of serfdom|Zrušení nevolnictví
1866|1866|Austro-Prussian War|
1918|1918|Czechoslovakia founded|Vznik Československa
1939|1945|German occupation|Okupace
1968|1968|Prague Spring|Pražské jaro
1989|1989|Velvet Revolution|Sametová revoluce`,
SK: `1848|1849|Revolution|
1918|1918|Czechoslovakia founded|
1944|1944|National Uprising|Slovenské národné povstanie
1989|1989|Velvet Revolution|Nežná revolúcia
1993|1993|Independence|`,
HU: `1526|1526|Battle of Mohács|Mohácsi csata
1703|1711|Rákóczi's War of Independence|Rákóczi-szabadságharc
1848|1849|Revolution|Szabadságharc
1920|1920|Treaty of Trianon|Trianoni békeszerződés
1944|1945|War in Hungary|
1956|1956|Uprising|1956-os forradalom`,
AT: `1618|1648|Thirty Years' War|Dreißigjähriger Krieg
1683|1683|Siege of Vienna|Zweite Türkenbelagerung
1805|1809|Napoleonic Wars|Napoleonische Kriege
1848|1849|Revolution|Revolution
1914|1918|First World War|Erster Weltkrieg
1938|1945|Annexation and war|Anschluss und Krieg
1955|1955|State Treaty|Staatsvertrag`,
DE: `1524|1525|Peasants' War|Bauernkrieg
1618|1648|Thirty Years' War|Dreißigjähriger Krieg
1756|1763|Seven Years' War|Siebenjähriger Krieg
1806|1813|Napoleonic occupation|Franzosenzeit
1816|1817|Year without a summer|Jahr ohne Sommer
1848|1849|Revolution|Märzrevolution
1870|1871|Franco-Prussian War, unification|Deutsch-Französischer Krieg
1914|1918|First World War|Erster Weltkrieg
1923|1923|Hyperinflation|Hyperinflation
1933|1945|Nazi rule and war|NS-Zeit und Krieg
1961|1989|Berlin Wall|Berliner Mauer
1990|1990|Reunification|Wiedervereinigung`,
CH: `1653|1653|Peasant War|Bauernkrieg
1798|1803|Helvetic Republic|Helvetische Republik
1816|1817|Year without a summer, famine|Hungerjahr
1847|1847|Sonderbund War|Sonderbundskrieg
1914|1918|First World War, neutral|Grenzbesetzung
1939|1945|Second World War, neutral|Aktivdienst`,
NL: `1568|1648|Eighty Years' War|Tachtigjarige Oorlog
1672|1672|Disaster Year|Rampjaar
1795|1813|French period|Franse tijd
1845|1848|Potato failure|Aardappelziekte
1940|1945|German occupation|Bezetting
1944|1945|Hunger Winter|Hongerwinter
1953|1953|North Sea flood|Watersnoodramp`,
BE: `1795|1814|French rule|Franse tijd
1830|1831|Independence|Belgische Revolutie
1845|1849|Potato failure and hunger|
1914|1918|First World War, occupation|Eerste Wereldoorlog
1940|1944|German occupation|Tweede Wereldoorlog`,
LU: `1839|1839|Independence, partition|
1914|1918|German occupation|
1940|1944|German occupation|`,
GB: `1642|1651|Civil Wars|
1665|1666|Great Plague and Fire of London|
1707|1707|Union of England and Scotland|
1745|1746|Jacobite rising|
1803|1815|Napoleonic Wars|
1845|1852|Highland potato famine and Irish famine|
1853|1856|Crimean War|
1914|1918|First World War|
1918|1919|Influenza pandemic|
1926|1926|General Strike|
1939|1945|Second World War|`,
IE: `1649|1653|Cromwell's conquest|
1740|1741|Year of slaughter, famine|Bliain an Áir
1798|1798|Rebellion|
1845|1852|Great Famine|An Gorta Mór
1879|1882|Land War|
1916|1916|Easter Rising|Éirí Amach na Cásca
1919|1923|War of Independence and Civil War|`,
FR: `1562|1598|Wars of Religion|Guerres de Religion
1685|1685|Huguenots outlawed|Révocation de l'édit de Nantes
1693|1694|Great famine|Grande famine
1709|1709|Great Frost|Grand Hiver
1789|1799|Revolution|Révolution française
1803|1815|Napoleonic Wars|Guerres napoléoniennes
1870|1871|Franco-Prussian War|Guerre franco-allemande
1914|1918|First World War|Première Guerre mondiale
1940|1944|German occupation|Occupation
1954|1962|Algerian War|Guerre d'Algérie
1968|1968|May 1968|Mai 68`,
ES: `1609|1614|Expulsion of the Moriscos|Expulsión de los moriscos
1701|1714|War of the Spanish Succession|Guerra de Sucesión
1808|1814|Peninsular War|Guerra de la Independencia
1833|1840|First Carlist War|Primera guerra carlista
1872|1876|Third Carlist War|Tercera guerra carlista
1898|1898|War with the United States|Desastre del 98
1918|1920|Influenza pandemic|Gripe española
1936|1939|Civil War|Guerra Civil
1939|1952|Ration cards|Cartillas de racionamiento
1975|1978|Return to democracy|Transición`,
PT: `1580|1640|Union with Spain|União Ibérica
1755|1755|Lisbon earthquake|Terramoto de Lisboa
1807|1814|Peninsular War|Invasões Francesas
1828|1834|Liberal Wars|Guerra Civil Portuguesa
1910|1910|Republic|Implantação da República
1961|1974|Colonial War|Guerra Colonial
1974|1974|Carnation Revolution|Revolução dos Cravos`,
IT: `1629|1631|Plague in the north|Peste
1656|1657|Plague in Naples|Peste di Napoli
1796|1814|Napoleonic period|Periodo napoleonico
1848|1849|First War of Independence|Prima guerra d'indipendenza
1859|1861|Unification|Unità d'Italia
1908|1908|Messina earthquake|Terremoto di Messina
1915|1918|First World War|Prima guerra mondiale
1922|1943|Fascist rule|Ventennio fascista
1940|1945|Second World War|Seconda guerra mondiale`,
MT: `1798|1800|French occupation|
1940|1942|Siege of Malta|
1964|1964|Independence|`,
GR: `1821|1829|War of Independence|Επανάσταση του 1821
1912|1913|Balkan Wars|Βαλκανικοί Πόλεμοι
1919|1922|War in Asia Minor|Μικρασιατική Εκστρατεία
1923|1923|Population exchange|Ανταλλαγή πληθυσμών
1941|1944|Occupation|Κατοχή
1946|1949|Civil War|Εμφύλιος
1967|1974|Military rule|Χούντα`,
RO: `1859|1859|Union of the Principalities|Mica Unire
1877|1878|War of Independence|Războiul de Independență
1916|1918|First World War|Primul Război Mondial
1918|1918|Great Union|Marea Unire
1941|1945|Second World War|
1989|1989|Revolution|Revoluția`,
BG: `1876|1878|April Uprising and liberation|
1912|1913|Balkan Wars|
1915|1918|First World War|
1941|1944|Second World War|`,
RS: `1804|1815|Serbian uprisings|
1912|1913|Balkan Wars|
1914|1918|First World War|
1941|1945|Occupation and war|
1991|1999|Wars after Yugoslavia|`,
HR: `1848|1849|Revolutions in the Habsburg lands|
1918|1918|Yugoslav state founded|
1941|1945|Second World War|
1991|1995|War of Independence|Domovinski rat`,
BA: `1878|1878|Austro-Hungarian occupation|
1914|1918|First World War|
1941|1945|Second World War|
1992|1995|War|`,
SI: `1915|1917|Isonzo Front|Soška fronta
1941|1945|Occupation|
1991|1991|Independence|`,
AL: `1912|1912|Independence|
1939|1944|Italian and German occupation|
1991|1992|End of communist rule|`,
TR: `1877|1878|Russo-Turkish War|93 Harbi
1912|1913|Balkan Wars|Balkan Savaşları
1914|1918|First World War|Birinci Dünya Savaşı
1919|1923|War of Independence, Republic|Kurtuluş Savaşı
1923|1923|Population exchange|Mübadele`,
AM: `1828|1828|Russian rule in the east|
1915|1916|Genocide in the Ottoman Empire|
1988|1988|Spitak earthquake|
1991|1991|Independence|`,
US: `1692|1693|Salem witch trials|
1754|1763|French and Indian War|
1775|1783|Revolutionary War|
1803|1803|Louisiana Purchase|
1812|1815|War of 1812|
1830|1850|Indian Removal, Trail of Tears|
1846|1848|Mexican-American War|
1848|1855|California Gold Rush|
1861|1865|Civil War|
1862|1862|Homestead Act|
1865|1865|End of slavery|
1917|1918|First World War|
1918|1919|Influenza pandemic|
1929|1939|Great Depression|
1941|1945|Second World War|
1955|1975|Vietnam War|
1964|1964|Civil Rights Act|`,
CA: `1755|1764|Expulsion of the Acadians|Grand Dérangement
1759|1760|Conquest of New France|Conquête
1783|1784|Loyalists arrive|
1812|1815|War of 1812|
1837|1838|Rebellions|Rébellions
1847|1847|Famine ships from Ireland|
1867|1867|Confederation|Confédération
1896|1899|Klondike Gold Rush|
1914|1918|First World War|
1929|1939|Great Depression|
1939|1945|Second World War|`,
MX: `1519|1521|Spanish conquest|Conquista de México
1810|1821|War of Independence|Guerra de Independencia
1846|1848|War with the United States|Intervención estadounidense
1857|1861|Reform War|Guerra de Reforma
1861|1867|French intervention|Segunda intervención francesa
1910|1920|Revolution|Revolución mexicana
1926|1929|Cristero War|Guerra Cristera
1985|1985|Mexico City earthquake|Terremoto de 1985`,
GT: `1821|1821|Independence|Independencia
1902|1902|Earthquake and volcano|Terremoto de 1902
1944|1954|Revolution|Revolución de 1944
1960|1996|Civil war|Conflicto armado interno
1976|1976|Earthquake|Terremoto de 1976`,
SV: `1821|1821|Independence from Spain|Independencia
1932|1932|Uprising and massacre|La Matanza
1980|1992|Civil war|Guerra civil`,
HN: `1821|1821|Independence from Spain|Independencia
1969|1969|War with El Salvador|Guerra de las Cien Horas
1998|1998|Hurricane Mitch|Huracán Mitch`,
NI: `1821|1821|Independence from Spain|Independencia
1855|1857|War against Walker|Guerra Nacional
1931|1931|Managua earthquake|Terremoto de 1931
1972|1972|Managua earthquake|Terremoto de 1972
1978|1990|Revolution and Contra war|Revolución y guerra`,
CR: `1821|1821|Independence from Spain|Independencia
1856|1857|War against Walker|Campaña Nacional
1948|1948|Civil war|Guerra civil`,
PA: `1821|1821|Independence from Spain|Independencia
1903|1903|Separation from Colombia|Separación de Colombia
1904|1914|Building of the canal|Construcción del canal
1989|1990|United States invasion|Invasión estadounidense`,
CU: `1868|1878|Ten Years' War|Guerra de los Diez Años
1886|1886|End of slavery|Abolición de la esclavitud
1895|1898|War of Independence|Guerra de Independencia
1959|1959|Revolution|Revolución cubana`,
DO: `1844|1844|Independence|Independencia
1863|1865|War of Restoration|Guerra de la Restauración
1930|1961|Trujillo's rule|Era de Trujillo
1965|1965|Civil war|Guerra civil`,
HT: `1791|1804|Revolution and independence|Révolution haïtienne
1915|1934|United States occupation|Occupation américaine
2010|2010|Earthquake|Séisme de 2010`,
PR: `1868|1868|Lares uprising|Grito de Lares
1873|1873|End of slavery|Abolición de la esclavitud
1898|1898|United States takes over|Invasión estadounidense
1899|1899|San Ciriaco hurricane|Huracán San Ciriaco
1917|1917|United States citizenship|Ciudadanía estadounidense`,
JM: `1834|1838|End of slavery|
1865|1865|Morant Bay rebellion|
1907|1907|Kingston earthquake|
1962|1962|Independence|`,
TT: `1834|1838|End of slavery|
1845|1917|Indentured workers from India|
1962|1962|Independence|`,
CO: `1810|1819|War of Independence|Independencia
1851|1851|End of slavery|Abolición de la esclavitud
1899|1902|Thousand Days' War|Guerra de los Mil Días
1948|1958|La Violencia|La Violencia
1985|1985|Armero disaster|Tragedia de Armero`,
VE: `1811|1823|War of Independence|Guerra de Independencia
1812|1812|Caracas earthquake|Terremoto de 1812
1859|1863|Federal War|Guerra Federal
1958|1958|Return to democracy|`,
EC: `1809|1822|War of Independence|Independencia
1895|1895|Liberal Revolution|Revolución Liberal
1941|1942|War with Peru|Guerra con el Perú
1949|1949|Ambato earthquake|Terremoto de Ambato`,
PE: `1532|1533|Spanish conquest|Conquista del Perú
1746|1746|Lima earthquake|Terremoto de Lima
1780|1783|Túpac Amaru's rebellion|Rebelión de Túpac Amaru II
1821|1824|War of Independence|Guerra de Independencia
1879|1883|War of the Pacific|Guerra del Pacífico
1970|1970|Ancash earthquake|Terremoto de Áncash
1980|2000|Internal conflict|Conflicto armado interno`,
BO: `1809|1825|War of Independence|Guerra de Independencia
1879|1884|War of the Pacific|Guerra del Pacífico
1932|1935|Chaco War|Guerra del Chaco
1952|1952|National Revolution|Revolución Nacional`,
CL: `1810|1826|War of Independence|Guerra de Independencia
1861|1883|Occupation of Araucanía|Ocupación de la Araucanía
1879|1884|War of the Pacific|Guerra del Pacífico
1891|1891|Civil war|Guerra civil
1939|1939|Chillán earthquake|Terremoto de Chillán
1960|1960|Valdivia earthquake|Terremoto de Valdivia
1973|1990|Military rule|Dictadura militar`,
AR: `1810|1818|War of Independence|Guerra de la Independencia
1865|1870|Paraguayan War|Guerra del Paraguay
1871|1871|Yellow fever in Buenos Aires|Fiebre amarilla
1880|1914|Great immigration|Gran inmigración
1976|1983|Military rule|Dictadura militar
1982|1982|Falklands War|Guerra de las Malvinas`,
UY: `1811|1828|Independence wars|Independencia
1839|1851|Great War|Guerra Grande
1865|1870|Paraguayan War|Guerra del Paraguay
1973|1985|Military rule|Dictadura`,
PY: `1811|1811|Independence|Independencia
1864|1870|Paraguayan War|Guerra de la Triple Alianza
1932|1935|Chaco War|Guerra del Chaco
1954|1989|Stroessner's rule|Dictadura de Stroessner`,
BR: `1808|1808|Royal court moves to Rio|Vinda da família real
1822|1824|Independence|Independência
1835|1845|Ragamuffin War|Guerra dos Farrapos
1864|1870|Paraguayan War|Guerra do Paraguai
1877|1879|Great drought in the northeast|Grande Seca
1888|1888|End of slavery|Abolição da escravatura
1889|1889|Republic|Proclamação da República
1896|1897|War of Canudos|Guerra de Canudos
1942|1945|Second World War|Segunda Guerra Mundial
1964|1985|Military rule|Ditadura militar`,
AU: `1788|1788|First Fleet|
1788|1868|Convict transportation|
1851|1860|Gold rushes|
1901|1901|Federation|
1914|1918|First World War|
1929|1932|Great Depression|
1939|1945|Second World War|`,
NZ: `1840|1840|Treaty of Waitangi|Te Tiriti o Waitangi
1845|1872|New Zealand Wars|
1861|1864|Otago gold rush|
1914|1918|First World War|
1931|1931|Hawke's Bay earthquake|
1939|1945|Second World War|`,
ZA: `1820|1820|British settlers arrive|
1835|1846|Great Trek|Groot Trek
1879|1879|Anglo-Zulu War|
1899|1902|South African War|Anglo-Boereoorlog
1914|1918|First World War|
1948|1994|Apartheid|Apartheid`,
NG: `1914|1914|Colonial unification|
1960|1960|Independence|
1967|1970|Civil War|`,
GH: `1874|1874|British colony|
1957|1957|Independence|`,
KE: `1895|1895|British protectorate|
1952|1960|Mau Mau uprising|
1963|1963|Independence|`,
ET: `1895|1896|War with Italy, Adwa|
1935|1941|Italian invasion and occupation|
1974|1991|Derg rule|
1983|1985|Famine|`,
DZ: `1830|1847|French conquest|
1954|1962|War of Independence|Guerre d'indépendance`,
MA: `1912|1956|Protectorate|Protectorat
1920|1926|Rif War|
1956|1956|Independence|Indépendance`,
EG: `1798|1801|French campaign|
1859|1869|Building of the Suez Canal|
1882|1882|British occupation|
1919|1919|Revolution|
1956|1956|Suez Crisis|`,
IL: `1882|1903|First Aliyah|
1917|1948|British rule|
1948|1949|Arab-Israeli War|
1967|1967|Six-Day War|`,
PS: `1917|1948|British rule|
1948|1949|War and displacement|النكبة
1967|1967|Six-Day War|`,
LB: `1860|1860|Mount Lebanon conflict|
1915|1918|Great Famine|
1943|1943|Independence|
1975|1990|Civil war|`,
SY: `1860|1860|Damascus unrest|
1920|1946|French Mandate|
1946|1946|Independence|`,
IR: `1870|1872|Great famine|
1905|1911|Constitutional Revolution|
1941|1946|Allied occupation|
1979|1979|Revolution|
1980|1988|War with Iraq|`,
IN: `1770|1770|Bengal famine|
1857|1858|Rebellion|
1876|1878|Great Famine|
1918|1919|Influenza pandemic|
1943|1943|Bengal famine|
1947|1947|Independence and Partition|`,
PK: `1857|1858|Rebellion|
1947|1947|Independence and Partition|
1971|1971|War, Bangladesh separates|`,
BD: `1770|1770|Bengal famine|
1943|1943|Bengal famine|
1947|1947|Partition|
1971|1971|Liberation War|মুক্তিযুদ্ধ`,
LK: `1815|1815|Fall of Kandy|
1948|1948|Independence|
1983|2009|Civil war|`,
CN: `1644|1644|Fall of the Ming|
1850|1864|Taiping Rebellion|太平天国
1876|1879|Northern famine|丁戊奇荒
1911|1912|Revolution, Republic|辛亥革命
1937|1945|War with Japan|抗日战争
1949|1949|People's Republic|
1959|1961|Great Famine|
1966|1976|Cultural Revolution|文化大革命`,
TW: `1895|1945|Japanese rule|日治時期
1935|1935|Great earthquake|
1947|1947|February 28 incident|二二八事件
1949|1987|Martial law|戒嚴時期`,
JP: `1603|1603|Edo period begins|江戸時代
1782|1788|Tenmei famine|天明の大飢饉
1833|1837|Tenpō famine|天保の大飢饉
1868|1868|Meiji Restoration|明治維新
1904|1905|Russo-Japanese War|日露戦争
1923|1923|Great Kantō earthquake|関東大震災
1937|1945|War|戦争`,
KR: `1592|1598|Japanese invasions|임진왜란
1636|1637|Manchu invasion|병자호란
1910|1945|Japanese rule|일제강점기
1950|1953|Korean War|한국 전쟁`,
PH: `1896|1898|Revolution|Himagsikang Pilipino
1899|1902|War with the United States|
1941|1945|Japanese occupation|
1946|1946|Independence|
1972|1981|Martial law|Batas Militar`,
VN: `1858|1884|French conquest|
1945|1945|Famine, independence declared|
1946|1954|War with France|
1955|1975|Vietnam War|`,
ID: `1825|1830|Java War|Perang Diponegoro
1883|1883|Krakatoa eruption|
1942|1945|Japanese occupation|
1945|1949|War of Independence|Revolusi Nasional`
};
if (typeof module !== 'undefined') module.exports = HISTORY;
