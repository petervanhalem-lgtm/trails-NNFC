Technische Audit & Overdrachtsrapport — NNFC Trials Webapplicatie
1. Doel en context van de overdracht
Deze audit vormt het volledige en schone overdrachtsdocument voor de voortzetting van het werk aan de NNFC Trials webapplicatie in een nieuwe chatsessie. In de vorige chatsessie liep de uitvoer op het einde vast, verschenen er ongewenste bronmarkeringen (cite...) in de output en zijn er meerdere iteraties gedaan op banen.html, klokker.html en nnfc-auth.js.
Je zet een eerdere versie van klokker.html terug waarin de subregel bij de actieve hond nog de stamboomnaam (met NHSB-nummer) weergeeft, en start vanuit een gecontroleerde basis verder.
2. Overzicht per bestand en actuele status
banen.html
De volledige indeling met 6 baantabs (Alle 5 Banen en Baan 1 t/m Baan 5), 5 baankaarten, het blok met 3 reglementsbijlagen en het klokker-link/pincode-blok is visueel hersteld en zichtbaar weergegeven.   
banen.html
+ 1
De badges voor de Firebase-verbinding (#fbStatusBadge) en de jaarvergrendeling (#slotStatusBadge) zijn in de pagina aanwezig.   
banen.html
+ 1
De koppelingslogica voor de verbindingsbadge (updateFbBadge / koppelVerbindingsStatus), de rolbewaking via NNFCAuth.bewaakPagina en de asynchrone feedback bij het kopiëren van link en pincode zijn in de revisieronde besproken en moeten na opslaan gecontroleerd blijven functioneren.   
banen.html
klokker.html / klokker_2.html
In klokker_2.html is de subregel onder de roepnaam in de kaart "Nu aan de beurt" aangepast van cd.stam naar cd.eigenaar || cd.stam. Op het bijbehorende screenshot is zichtbaar dat daar de naam van de begeleider/eigenaar (C. Willems) onder de roepnaam (Sam) verschijnt.   
klokker.html
+ 1
Je zet nu bewust een eerdere versie van klokker.html terug waarin de stamboomnaam met nummer nog wordt getoond.
In de revisies van klokker.html ontstond onrust rond de knop ← Banen in de kop en de zichtbaarheid daarvan voor rollen (admin en tafel). Daarnaast verscheen bij verversen kort ongewenste cite-tekst uit gekopieerde output. Bij het terugzetten van de eerdere versie is het van belang dat de kop, de rolweergave en de registratie- en wachtrijfuncties (outbox, flushOutbox, pushStatus) onbeschadigd zijn.   
klokker.html
nnfc-auth.js
Verzorgt het laden van de Firebase Auth SDK (10.14.1), het uitlezen van het gebruikersprofiel onder wedstrijd/gebruikers/{uid}, het loggen van INLOGGEN en UITLOGGEN onder wedstrijd/logboek, het tonen van het inlogscherm (inclusief wachtwoord tonen/verbergen en wachtwoordreset) en het bewaken van pagina's via NNFCAuth.bewaakPagina.
Controleert rollen (admin, tafel, klokker) en baankoppeling (profiel.baan) en toont een scherm "Geen toegang tot dit scherm" met een link naar het standaardsherm voor dat profiel en een uitlogknop wanneer toegang wordt geweigerd.

nnfc-auth.js
3. Aandachtspunten en spelregels voor de nieuwe chat
Geen aannames of verzinsels: Alleen werken op basis van de daadwerkelijk meegestuurde bestanden en zichtbare schermbeelden, zonder velden, routes of gedragingen te verzinnen.
Alleen wijzigen wat gevraagd is: Bestaande lay-out, knoppen en werkende onderdelen intact laten wanneer om een gerichte aanpassing wordt gevraagd.
Geen cite-markeringen in code of tekst: Zorgen dat de uiteindelijke tekst en codeblokken volledig vrij zijn van interne bronlabels.
Volledige bestanden bij codewijzigingen: Wanneer een bestand wordt aangepast, een compleet en schoon bestand aanleveren zodat knip- en plakfouten worden voorkomen.
4. Voorgestelde start in de nieuwe chat
Bevestig de teruggezette basis: Geef in de nieuwe chat aan welke versie van klokker.html nu actief staat en stuur het bestand mee als je daarop wilt voortbouwen.
Kies de eerste taak: Geef aan of je eerst een specifiek punt op banen.html of klokker.html wilt vastzetten, of direct wilt starten met de achtergrond van de openingspagina (index.html).
