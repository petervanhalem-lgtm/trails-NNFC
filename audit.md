NNFC Trials: audit applicatie, beveiliging en gegevens (december 2026)
10 dec 2026 · @Peter
Samenvatting en oordeel
De applicatie is voor een eerste wedstrijdjaar goed beveiligd en functioneel bruikbaar: ik schat de beveiliging op ongeveer 80 van de 100, tegen 25 tot 30 aan het begin van deze audit (9 december 2026). Die score is een inschatting op basis van statische review en handmatige tests, geen meting en geen penetratietest.
Wat goed is. Zonder inlog is niets meer te lezen of te schrijven. Rollen, vergrendelde jaren en de pincode van klokkers worden door de server afgedwongen. De database staat in de EU, mailadressen worden niet opgeslagen en alle tests van 9 december zijn geslaagd.
De drie belangrijkste risico's nu
1.  Het admin-account is een enkelvoudig punt van falen. Het heeft alle rechten, alleen een wachtwoord en er is geen tweede admin (bevinding A-12).
2.  Er is nog geen vaste back-up-routine en het eigenaarschap hangt aan één persoon. Op 10 december is de eerste handmatige export gemaakt; Firebase, GitHub en het domein staan niet op naam van de vereniging (A-16, A-24).
3.  Organisatorisch ontbreken privacyafspraken. Statuten en huishoudelijk reglement bevatten niets over de AVG en twee artikelen vragen om aanpassing (A-22, A-23). Het bestuur is hierover nog niet geïnformeerd.
Van de 31 bevindingen zijn er 11 opgelost en 20 open; de open punten zijn vrijwel allemaal laag tot middel en hebben geen haast vóór de wedstrijd in oktober 2027. Het bevindingenregister en het actieplan staan verderop in dit document.
Scope en werkwijze
Onderzocht: de zeven schermen (login, startscherm, admin, beheer, wedstrijdtafel, banen, klokker); de scripts nnfc-auth.js, nnfc-firebase-data.js, nnfc-jaar-nav.js en de rekenmodule nnfc-rekenen.js; de oorspronkelijke en de nieuwe Firebase-regels; de Authentication-instellingen (screenshot); het herstelbestand met 50 deelnemers; de statuten (2012) en het huishoudelijk reglement (versie 3.1, 2019); het Reglement Trials 2026 (eerder beoordeeld op tegenstrijdigheden en hiaten).
Werkwijze: statische review van code en regels; wijzigingen als nieuwe bestanden geleverd, nooit bestaand werk verwijderd; handmatige tests door de opdrachtgever met een admin-account en een privévenster zonder inlog (zie de bijlagen).
Niet onderzocht, of met beperking
• Productiegegevens. Het export-bestand van 10 december is in deze sessie niet aangekomen; de gegevensparagraaf berust op het herstelbestand met 50 deelnemers.
• Penetratietest. Er is niet geprobeerd de beveiliging actief te doorbreken.
• Regels in een emulator. De nieuwe regels zijn niet geautomatiseerd getest; alleen live met de accounts en situaties in de bijlagen.
• Google Cloud en GitHub. De instellingen van de API-sleutel en de repo zijn niet ingezien.
• Juridisch. De privacyparagraaf is een eerste inschatting van een niet-jurist.
Systeemoverzicht
De applicatie is een verzameling statische webpagina's op GitHub Pages die rechtstreeks met Firebase praten. Er is geen eigen server: alle logica draait in de browser, de bewaking van gegevens in de Firebase-regels.
Onderdeel
Doel
Techniek
login.html
Inloggen met e-mail en wachtwoord
Firebase Authentication
index.html
Startscherm met jaarkeuze en navigatie per rol
Firebase Realtime Database
admin.html
Medewerkers, rollen, uitnodigingen, actief jaar, vergrendelen
Auth + Database
beheer.html
Importeren en inschrijven, baanindeling, deelnemerslijst, back-up, vergrendeling
Database
wedstrijdtafel.html
Aan- en afmelden, tafelstatus, uitslagen, bekers
Database + rekenmodule
banen.html
Klokkerlink en pincode per baan, banen-overzicht
Database
klokker.html
Tijden invoeren per baan, via link en pincode
Anonieme Auth + Database
nnfc-auth.js
Inlogbewaking, rol- en baancontrole, geen-toegang-scherm
Firebase Auth
nnfc-firebase-data.js, nnfc-jaar-nav.js
Gegevenspaden en jaarkeuze
JavaScript
nnfc-rekenen.js
Puntentelling, klassementen, bekers
JavaScript, 23 van 23 tests geslaagd
Gegevens staan in Firebase Realtime Database (project nnfc-trails, regio europe-west1 in België), onder wedstrijd/ met per wedstrijdjaar een eigen reeks paden: beheer_deelnemers_<jaar>, baanindeling_<jaar>, baan_lijsten_<jaar>, kcm_selecties_<jaar>, tafel_status_<jaar>, uitslagen_<jaar>, registraties_<jaar>, beker_toekenningen_<jaar>, banen_status_<jaar>, klokker_codes_<jaar>, klokker_sessies_<jaar>, logboek_<jaar>, meldingen_<jaar> en slot_<jaar>. Gemeenschappelijk zijn actief_jaar, vergrendelde_jaren/<jaar>, gebruikers/<uid> en het algemene logboek.
Stroom op de wedstrijddag: de tafel meldt honden aan op een baan, de klokker voert tijden in (met een wachtrij voor als het netwerk wegvalt), de tafel verwerkt de registraties tot uitslagen en bekers, de rekenmodule telt de punten, de beheerder vergrendelt het jaar.
Toegang en rollen
De rechten die de server nu afdwingt (regelbestand van 9 en 10 december 2026), gelden voor 2026 tot en met 2040:
Rol
Lezen
Schrijven
Niet ingelogd
Niets
Niets
Admin
Alles
Alles, ook gebruikersaccounts van elke rol; niet in een vergrendeld jaar
Beheer
Alle wedstrijdgegevens en gebruikersprofielen
Alle wedstrijdgegevens; accounts met rol tafel of klokker aanmaken; jaar vergrendelen en ontgrendelen; niet in een vergrendeld jaar
Tafel
Alle wedstrijdgegevens en klokkercodes
Deelnemers, baanlijsten, KCM-selecties, tafelstatus, uitslagen, registraties, bekertoekenningen, logboek, meldingen en klokkercodes; niet de baanindeling; niet in een vergrendeld jaar
Klokker (link + pincode)
Gegevens van het jaar waarvoor de pincode geldig is
Registraties, logboek, meldingen en baanstatus van dat jaar; niet in een vergrendeld jaar
Belangrijke eigenschappen:
• Niemand kan zijn eigen rol verhogen. Beheer kan geen admin- of beheeraccounts aanmaken of wijzigen.
• Een gebruiker telt als actief zolang het profiel een rol heeft en actief niet false is.
• De vergrendeling geldt ook voor de admin. Ontgrendelen is een bewuste, aparte stap die ook beheer kan zetten.
• De pagina's controleren daarnaast de rol in de browser (nnfc-auth.js), zodat een gebruiker een duidelijk geen-toegang-scherm ziet; de echte afdwinging blijft de server.
Firebase-regels
De oorspronkelijke regels (51 regels) lieten iedereen op het internet gegevens lezen en op veel plaatsen schrijven. Het nieuwe regelbestand telt ongeveer 570 regels, omdat het per jaar (2026 tot en met 2040) een eigen blok heeft.
Oorspronkelijk
Risico
Nu
wedstrijd leesbaar voor iedereen (.read: true)
Alle deelnemers- en wedstrijdgegevens openbaar
Alleen ingelogde gebruikers met een rol, of een klokker met geldige pincode
actief_jaar, logboek, vergrendelde_jaren schrijfbaar voor iedereen
Zonder inlog het actieve jaar wijzigen, het logboek vervuilen of een jaar ontgrendelen
Alleen beheer en admin (logboek: alleen toevoegen)
Deelnemers-, baanlijst- en baanindelingsgegevens van 2027 en 2028 schrijfbaar voor iedereen zolang het jaar niet vergrendeld is
Wijzigen door elke bezoeker
Alleen gebruikers met de juiste rol
Gebruikersregel op gebruikers in de root
Beschermde het pad wedstrijd/gebruikers waar de app werkelijk leest en schrijft niet
Regels op wedstrijd/gebruikers; geen zelf-promotie, beheer beperkt tot tafel en klokker
Geen schrijfregels voor registraties, uitslagen, tafelstatus en klokkercodes
Die opslagen werden geweigerd of waren onbeheerd
Per pad en per rol geregeld
Vergrendeling alleen voor enkele paden en jaren
Een vergrendeld jaar was te omzeilen
Elk pad met het jaar erin de naam; geldt ook voor de admin
Tijdens de live-test op 9 december bleek één gat in de eerste versie: de wedstrijdtafel slaat ook kcm_selecties_<jaar> op, en gebruikers met alleen de rol tafel mochten de deelnemers- en baanlijstgegevens niet schrijven. Beide zijn dezelfde dag gedicht.
Beperkingen van de huidige regels
• Niet getest in een emulator; alleen in de live-situaties in de bijlagen.
• Er is weinig validatie van de inhoud: een tafelgebruiker of klokker met schrijfrecht kan ongeldige waarden schrijven (bevinding A-17).
• Het logboek is schrijfbaar voor elk aangemeld account, ook een anoniem klokkeraccount.
• Jaren na 2040 zijn niet gedekt en vragen een nieuwe regelversie.
• Er is geen testomgeving: alle tests gebeuren tegen de echte database (A-31).
Inloggen, accounts en klokkerpincode
Aanmelding. In Firebase Authentication staan twee methoden aan: e-mail/wachtwoord (medewerkers) en anoniem (klokkers). Medewerkers krijgen een uitnodiging via de knop "Stuur uitnodiging" in admin.html (Firebase stuurt een e-mail om een eigen wachtwoord in te stellen); er wordt geen wachtwoord meer gedeeld. Het profiel (rol, baan, actief) staat in wedstrijd/gebruikers/<uid>. nnfc-auth.js probeert nog twee oudere profielpaden en vangt weigeringen af.
Nog niet ingesteld: zelf aanmelden door gebruikers uitzetten (A-13), een wachtwoordbeleid met minimaal 12 tekens (A-14), een tweede admin (A-12). Tweestapsverificatie is alleen beschikbaar na een upgrade naar Identity Platform.
Pincodemechanisme voor klokkers
1.  De klokker opent de link met jaar, baan en pincode; de pagina logt anoniem in.
2.  De pagina schrijft de pincode naar klokker_sessies_<jaar>/baan_<n>/<uid>. De regels accepteren dat alleen als de waarde gelijk is aan de actuele code in klokker_codes_<jaar>/baan_<n>.
3.  Alle lees- en schrijfrechten van de klokker hangen aan die sessie. Wordt de code vervangen, dan klopt de sessie niet meer en is de toegang weg.
4.  Elke 10 seconden schrijft de pagina een hartslag; een geweigerde hartslag toont direct het pincodescherm.
5.  Een invaller opent dezelfde link met de nieuwe code, of typt de code in.
Codes zijn 6 cijfers, willekeurig gekozen met de browser-crypto, en worden bij het openen van de Banen-pagina automatisch aangemaakt als ze ontbreken. De vroegere standaardcode, af te leiden uit jaar en baannummer, is vervallen.
Restrisico's: de pincode staat in de link (zichtbaar in WhatsApp en browsergeschiedenis); met 1.000.000 mogelijkheden en geen aanvalsgrens is geautomatiseerd raden onwaarschijnlijk maar niet onmogelijk (A-18, App Check als vervolg); de klokkerwachtrij van nog niet verzonden tijden staat alleen in het geheugen van de telefoon (A-20); het inlog- en uitloglogboek is weggevallen bij een eerdere herschrijving (A-19).
Gegevens
Het export-bestand van 10 december is in deze sessie niet aangekomen. Deze paragraaf berust op het herstelbestand herstel-nnfc-2027 (50 deelnemers, jaar 2027, met baanindeling). Upload het export-bestand en ik vul dit onderdeel aan met de echte aantallen.
Velden per deelnemer (alle 50 volledig ingevuld): id, startnummer, roepnaam, stamboom, geslacht, klasse, eigenaar, district, lidnummer, baan, huidig en opvolgend brevet, KCM, betaald, aanwezig, buiten mededinging. Mailadressen en geboortedatum van personen komen niet voor.
Onderdeel
Verdeling in het herstelbestand
Klasse
Jeugd 14, Open 15, Specials 7, Veteranen 8, Stamboomloos 6
District
Betuwe 9, Bollenstreek 9, Den Haag 8, Limburg 8, Noord 8, Rotterdam 8
Geslacht
Reu 26, Teef 24
Huidig brevet
Geen 20, Brevet A 22, Brevet B 8
Baan
Baan 1: 15, baan 2: 14, baan 3: 8, baan 4: 6, baan 5: 7
Aanwezig / betaald
42 van 50 aanwezig; 47 van 50 betaald
Kwaliteit: geen dubbele startnummers, geen ontbrekende stamboom of lidnummer. Het eerder beoordeelde bestand testdata_2027_nnfc.json is geen geldige JSON (fout op regel 8, kolom 25) en kan zo niet worden ingelezen. Voor de startnummers 70 tot en met 75 geldt het huidige brevet "Geen" terwijl eerder is vastgesteld dat dit "Brevet A" moet zijn; dat is niet hersteld.
Persoonsgegevens: per deelnemer de naam van de eigenaar, het district en het lidnummer; de rest zijn gegevens over de hond. Voor de eigenaarsgegevens zie de paragraaf over privacy.
Functionele bevindingen
Rekenmodule (nnfc-rekenen.js). 23 van 23 testgevallen slagen. Punten lopen van 250 af in stappen van 5 naar 0 (niet lager dan 0); een weigering telt als 60000 honderdsten van een seconde; KCM-bonus, Spetter, Neptunus, Ceasar en oudste kolonie zijn ingebouwd. Bij gelijke tijd of punten beslist de code op het laagste startnummer; dat staat niet in het Reglement Trials 2026 en moet door de commissie worden bepaald (A-25).
Per scherm
Scherm
Bevinding
wedstrijdtafel, banen
Roepen NNFCFirebaseData.schrijfJaarData aan, die niet bestaat; een terugvaloptie schrijft rechtstreeks, dus het werkt, maar het is dode code (A-26).
Alle schermen behalve index
Wachten niet tot Firebase klaar is met laden; kan bij een trage verbinding "Lokaal" tonen in plaats van "Live" (A-27). klokker.html is hierop aangepast.
Beheer, index, wedstrijdtafel
Gebruiken twee manieren om een jaar te vergrendelen (slot_<jaar> en vergrendelde_jaren/<jaar>); de regels dekken beide, maar het is dubbel onderhoud (A-28).
Alle schermen
De navigatiebalk is niet overal gelijk (rol, badge, uitloggen) (A-29).
klokker
De wachtrij van nog niet verzonden tijden staat alleen in het geheugen (A-20).
login, nnfc-auth.js
INLOGGEN- en UITLOGGEN-logging is bij een herschrijving weggevallen (A-19).
Opgelost tijdens deze audit: de beheerder kwam niet meer op het Beheer-scherm; de pagina's controleerden rol en baan niet (nu wel); de medewerkerslijst las het verkeerde pad en bleef leeg; de knop Banen op het klokkerscherm leidde klokkers naar een geen-toegang-melding en is verborgen voor klokkers.
Privacy en AVG
Dit is een eerste inschatting door een niet-jurist; een jurist of de Autoriteit Persoonsgegevens kan haar bevestigen.
Welke gegevens. Per deelnemer de naam van de eigenaar, het district en het lidnummer, plus gegevens over de hond. Er zijn geen mailadressen, geboortedatums van personen of bijzondere persoonsgegevens in de database; mailadressen blijven in een eigen lijst buiten de app. Medewerkers hebben een inlog met e-mailadres. De geboortedatum van de hond bepaalt alleen de klasse.
Waar. Firebase in België (EU); de website op GitHub Pages bevat alleen code, geen gegevens. Google en GitHub zijn verwerkers; de standaardvoorwaarden gelden meestal automatisch, maar de vereniging moet dat kunnen aantonen (A-22).
Toegang. Alleen ingelogde medewerkers en klokkers met pincode; geen openbare inzage meer.
Organisatie. Statuten (2012) en huishoudelijk reglement (2019) bevatten niets over privacy. In het reglement zijn vier artikelen spannend onder de AVG: publicatie van naam, adres en woonplaats van nieuwe leden in het clubblad (art. 1 lid 2), het ledenregister dat voor alle leden ter inzage is (art. 4 lid 6), het ontbreken van bewaartermijnen in het archief (art. 4 lid 5) en de overdracht van stukken bij aftreden (art. 7). In de statuten raken onder meer art. 2 (registers en verstrekking van gegevens aan derden), art. 11, 15 en 19 (tuchtuitspraken) en art. 34 (enige bewaartermijn, 10 jaar voor de boekhouding) aan persoonsgegevens. De uitwerking staat in het aparte document voor het bestuur; het bestuur is hier nog niet over geïnformeerd (A-23).
Voorstel bewaartermijnen (ter bespreking)
Gegevens
Voorstel
Uitslagen, hondennaam, klasse, district
Langdurig, als sportieve historie
Eigenaarsnaam en lidnummer bij uitslagen
Zelfde termijn als de uitslagen
Mailadressen
Maximaal 2 à 3 jaar na laatste deelname
Inlogaccounts
Verwijderen zodra iemand geen rol meer heeft
Logboek
12 maanden
Back-ups
12 maanden, roulerend
Nog te doen: een privacyverklaring, een eenvoudig verwerkingsregister, een datalekprocedure (melding binnen 72 uur bij risico) en een besluit over wie verantwoordelijk is voor de gegevens.
Continuïteit
• Eigenaarschap. De applicatie is gebouwd door één persoon; de repository staat onder een persoonlijk GitHub-account en het Firebase-project is niet op naam van de vereniging gezet (A-24). Bij uitval van die persoon is er geen overdracht. Het domein www.nnfc-trial.nl is nog niet geregistreerd.
• Back-up. Op 10 december is de eerste handmatige JSON-export gemaakt. Een vaste routine ontbreekt (A-16). In Firebase bestaat een tabblad Backups; controleer of automatische back-ups beschikbaar zijn voor het huidige abonnement.
• Testomgeving. Er is geen aparte test: alle tests draaien tegen de echte database (A-31). Een tweede Firebase-project voor proefdraaien is goedkoop en maakt generale repetities veilig.
• Afhankelijkheden. Firebase (Google), GitHub Pages, de registrar voor het domein en de Firebase SDK-versie 10.14.1 (compat), die ooit vervangen moet worden. Er zijn geen eigen servers of betaalde abonnementen nodig voor de wedstrijd.
• Documentatie. Er is een overdrachtsdocument over navigatie en rollen en deze audit; een beheerhandleiding voor de wedstrijddag ontbreekt.
• Wedstrijddag. Klokkers hebben mobiel bereik en een telefoon nodig. De pagina werkt met een wachtrij als het netwerk wegvalt, maar die staat alleen in het geheugen (A-20). Een generale repetitie met vijf telefoons ruim vóór de wedstrijd is dringend aan te raden.
Bevindingenregister
Nr
Onderwerp
Ernst
Status
Advies
A-01
Originele regels: schrijven zonder inlog op actief jaar, logboek, vergrendeling en jaargegevens
Kritiek
Opgelost
Nieuwe regels live (9 dec)
A-02
Alle wedstrijdgegevens openbaar leesbaar
Hoog
Opgelost
Alleen ingelogd of pincode
A-03
Gebruikersregel op het verkeerde pad
Hoog
Opgelost
Regels op wedstrijd/gebruikers
A-04
Vergrendeling van een jaar was te omzeilen; admin-uitzondering
Middel
Opgelost
Geldt voor iedereen; bewust ontgrendelen
A-05
Klokkerpincode alleen in de browser gecontroleerd
Hoog
Opgelost
Server controleert; oude sessie vervalt
A-06
Standaardpincode af te leiden uit jaar en baan
Middel
Opgelost
Willekeurige 6 cijfers
A-07
Regelgat: kcm_selecties en rechten voor rol tafel
Middel
Opgelost
Gedicht op 9 dec
A-08
Knop Banen voor klokkers leidde naar geen-toegang
Laag
Opgelost
Verborgen voor klokkers
A-09
Rol en baan niet gecontroleerd in de pagina's; beheerder buitengesloten
Hoog
Opgelost
nnfc-auth.js, klokker en beheer aangepast
A-10
Medewerkerslijst las verkeerd pad
Laag
Opgelost
Pad aangepast
A-11
Tijdelijke wachtwoorden delen
Middel
Opgelost
Uitnodiging per mail
A-12
Admin enkel wachtwoord; geen tweede admin
Hoog
Open
Sterk uniek wachtwoord, tweede admin
A-13
Zelf aanmelden niet uitgezet
Middel
Open
In Firebase uitzetten
A-14
Geen wachtwoordbeleid
Laag
Open
Minimaal 12 tekens
A-15
API-sleutel niet beperkt tot eigen domein
Middel
Open
Na registratie domein
A-16
Geen back-up-routine
Hoog
Gedeeltelijk
Export 10 dec gemaakt; routine vastleggen
A-17
Weinig inhoudelijke validatie; logboek voor elk aangemeld account schrijfbaar
Laag
Open
Validatieregels toevoegen
A-18
Pincode zonder aanvalsgrens
Middel
Open
App Check
A-19
Inlog- en uitloglogging weggevallen
Laag
Open
Terugzetten
A-20
Klokkerwachtrij alleen in geheugen
Middel
Open
Opslaan op de telefoon
A-21
Regels niet geautomatiseerd getest
Middel
Open
Test met emulator
A-22
Geen privacyverklaring, verwerkingsregister, datalekprocedure
Middel
Open
Na bestuursoverleg
A-23
Reglement: adrespublicatie en ledenregister (art. 1 lid 2, art. 4 lid 6)
Hoog
Open
Bij het bestuur
A-24
Eigenaarschap Firebase, GitHub en domein bij één persoon
Middel
Open
Naar de vereniging, twee beheerders
A-25
Gelijke tijd of punten: regel niet in het reglement
Middel
Open
Besluit van de commissie
A-26
schrijfJaarData bestaat niet
Laag
Open
Toevoegen of verwijderen
A-27
Geen wachten op Firebase in alle schermen
Laag
Open
Zelfde aanpak als klokker
A-28
Twee vergrendelingsmodellen
Laag
Open
Samenvoegen naar vergrendelde_jaren
A-29
Navigatiebalk niet uniform
Laag
Open
Eenmaal bouwen, overal gebruiken
A-30
Testdata ongeldig; startnummers 70 t/m 75
Laag
Open
Herstellen
A-31
Geen testomgeving
Middel
Open
Tweede Firebase-project
Actieplan
De wedstrijd is in oktober 2027; er is nu nergens haast. Volgorde naar belang:
Wanneer
Wat
Bevindingen
Komende weken (kwartier werk)
Tweede admin, zelf aanmelden uitzetten, wachtwoordbeleid, back-up-routine afspreken
A-12, A-13, A-14, A-16
Na het bestuursoverleg
Eigenaarschap van Firebase, GitHub en domein bij de vereniging; domein registreren en koppelen; API-sleutel beperken; privacyverklaring, verwerkingsregister, datalekprocedure; besluit over reglementsartikelen
A-15, A-22, A-23, A-24
Voorjaar 2027
Terugzetten inloglogging, wachtrij van de klokker opslaan op de telefoon, regeltests in een emulator, tweede Firebase-project als testomgeving, App Check
A-17 t/m A-21, A-31
Voorjaar 2027
Opruimen: schrijfJaarData, wachten op Firebase, één vergrendelingsmodel, uniforme navigatiebalk, testdata en startnummers 70 t/m 75
A-26 t/m A-30
Voor de wedstrijd
Besluit van de commissie over gelijke tijden; generale repetitie met vijf telefoons; back-up vlak voor de wedstrijd
A-25, A-16
Na de wedstrijd
Jaar vergrendelen zodra de uitslag definitief is; back-up bewaren
A-04
De zes punten met de meeste winst voor de minste moeite: tweede admin, zelf aanmelden uit, back-up-routine, domein bij de vereniging, regeltest, generale repetitie.
Bijlagen
Uitgevoerde tests (9 december 2026)
Test
Uitkomst
Admin in een privévenster: startscherm, Beheer, Admin laden; drie medewerkers zichtbaar
Geslaagd
Buitenstaander zonder inlog opent de database-URL
"Permission denied"
Wedstrijdtafel: startnummer 2 en 3 afmelden en weer aanmelden
Eerst geweigerd (regelgat kcm_selecties), na aanpassing geslaagd
Banen: "Genereer nieuwe code" bij Baan 1
Geslaagd; oude link werkt niet meer
Klokker in privévenster zonder inlog
Pincode eerst afgekeurd (code stond niet in de database); na genereren geslaagd, 15 honden zichtbaar, geen fouten in de console
Nieuwe code terwijl een klokker open staat
Oude sessie afgesloten; nieuwe link werkt
Jaar 2027 vergrendelen en ontgrendelen
Bevestigingsvraag bij ontgrendelen; opslaan geblokkeerd tijdens de vergrendeling
Pincode van 6 cijfers zichtbaar in Banen (Baan 1)
Geslaagd
Geleverde bestanden
database.rules.json (met eerdere varianten bewaard), klokker.html, banen.html, admin.html, beheer.html, index.html, nnfc-auth.js, BEVEILIGING-EN-DOMEIN.md. Bestaand werk is aanvullend of als nieuw bestand geleverd; niets is verwijderd.
Bronnen
• Oorspronkelijke Firebase-regels (Word-bestand van 8 december 2026).
• Statuten NNFC (2012) en Huishoudelijk Reglement NNFC (versie 3.1, 12 juni 2019).
• Reglement Trials 2026 (eerder beoordeeld).
• Herstelbestand herstel-nnfc-2027 met 50 deelnemers.
• Firebase-documentatie over Realtime Database-regels en Authentication.
