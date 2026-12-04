'use client';

import { Fragment, createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { Lang } from '@/app/i18n';

/**
 * Vertalingen van de app. De sleutel is de Nederlandse tekst; Pools is de standaardtaal.
 * Variabelen schrijf je als {naam}: t('Hallo {name}', { name }).
 * Brieven aan de Belastingdienst blijven altijd Nederlands.
 */
const PL: Record<string, string> = {
  // meldingen (toasts) en bevestigen
  Annuleren: 'Anuluj',
  'Project verwijderen': 'Usuń projekt',
  'Uit het team verwijderen': 'Usuń z zespołu',
  'Sjabloon verwijderen': 'Usuń szablon',
  'Kopiëren lukte niet.': 'Nie udało się skopiować.',
  'Opslaan mislukt. Bij je volgende wijziging proberen we het opnieuw.': 'Zapis nie powiódł się. Spróbujemy ponownie przy następnej zmianie.',
  'Aanslag herkend door AI': 'AI rozpoznało decyzję',
  'Brief goedgekeurd': 'Pismo zatwierdzone',
  'Project bijgewerkt': 'Projekt zaktualizowany',
  'Project toegevoegd': 'Projekt dodany',
  'Project verwijderd': 'Projekt usunięty',
  'Rol gewijzigd': 'Rola zmieniona',
  'Taak aangemaakt': 'Zadanie utworzone',
  'Taak bijgewerkt': 'Zadanie zaktualizowane',
  'Taak verwijderd': 'Zadanie usunięte',
  'Conceptbrief gegenereerd': 'Projekt pisma wygenerowany',
  'Document toegevoegd aan ticket': 'Dokument dodany do zgłoszenia',
  'Sjabloon opgeslagen': 'Szablon zapisany',
  'Sjabloon verwijderd': 'Szablon usunięty',
  'Space aangemaakt': 'Przestrzeń utworzona',
  'Space bijgewerkt': 'Przestrzeń zaktualizowana',
  'Space verwijderd': 'Przestrzeń usunięta',
  'Ticket aangemaakt': 'Zgłoszenie utworzone',
  'Ticket afgehandeld': 'Zgłoszenie zamknięte',
  Ticketstatus: 'Status zgłoszenia',
  '{name} uitgenodigd als {role}': '{name} zaproszony jako {role}',
  '{name} verwijderd uit het team': '{name} usunięty z zespołu',

  // klanten en klantkaart
  Klanten: 'Klienci',
  Klant: 'Klient',
  '+ Klant': '+ Klient',
  'Nog geen klanten': 'Brak klientów',
  'Een klantkaart bundelt de gegevens, het werk, de documenten en de overeenkomsten van één klant.': 'Karta klienta łączy dane, pracę, dokumenty i umowy jednego klienta.',
  '+ Maak je eerste klant': '+ Utwórz pierwszego klienta',
  'Zoek op naam, contact, plaats of KvK': 'Szukaj po nazwie, kontakcie, miejscowości lub KvK',
  'Geen klanten gevonden.': 'Nie znaleziono klientów.',
  Taal: 'Język',
  'Nieuwe klant': 'Nowy klient',
  'Klant bewerken': 'Edytuj klienta',
  'Klant niet gevonden.': 'Nie znaleziono klienta.',
  'Klant verwijderen': 'Usuń klienta',
  '{name} verwijderen? Projecten blijven bestaan, zonder klant.': 'Usunąć {name}? Projekty pozostaną, bez klienta.',
  '← Klanten': '← Klienci',
  'Werk ({n})': 'Praca ({n})',
  'Overeenkomsten ({n})': 'Umowy ({n})',
  'Nog geen projecten voor deze klant': 'Brak projektów dla tego klienta',
  'Taken en tickets horen bij een project.': 'Zadania i zgłoszenia należą do projektu.',
  'Nog geen documenten voor deze klant.': 'Brak dokumentów dla tego klienta.',
  'Alle soorten': 'Wszystkie rodzaje',
  'Zoek op naam of onderwerp': 'Szukaj po nazwie lub temacie',
  'Overeenkomsten met {org}': 'Umowy z {org}',
  'Overige overeenkomsten': 'Pozostałe umowy',
  '+ Toevoegen': '+ Dodaj',
  'Nog geen overeenkomsten.': 'Brak umów.',
  'geen datum': 'brak daty',
  'uit offerte': 'z oferty',
  'Overeenkomst toevoegen': 'Dodaj umowę',
  'Overeenkomst verwijderen': 'Usuń umowę',
  'Overeenkomst toegevoegd': 'Umowa dodana',
  'Overeenkomst verwijderd': 'Umowa usunięta',
  'Klant toegevoegd': 'Klient dodany',
  'Klant bijgewerkt': 'Klient zaktualizowany',
  'Klant verwijderd': 'Klient usunięty',
  'Datum ondertekening': 'Data podpisania',
  Betreft: 'Dotyczy',
  'Bijv. VW Transporter': 'Np. VW Transporter',
  Personeelslid: 'Pracownik',
  'Bestand (pdf, max. 3 MB)': 'Plik (pdf, maks. 3 MB)',
  Downloaden: 'Pobierz',
  Voorkeurstaal: 'Preferowany język',
  Notities: 'Notatki',
  Pools: 'Polski',
  Engels: 'Angielski',
  Nederlands: 'Niderlandzki',
  Slowaaks: 'Słowacki',
  'Oekraïens': 'Ukraiński',
  Roemeens: 'Rumuński',
  Spaans: 'Hiszpański',
  Russisch: 'Rosyjski',
  'Eenmalige opdracht': 'Zlecenie jednorazowe',
  Aanvulling: 'Aneks',
  Leaseovereenkomst: 'Umowa leasingu',
  Kredietovereenkomst: 'Umowa kredytowa',
  Verzekering: 'Ubezpieczenie',
  Arbeidsovereenkomst: 'Umowa o pracę',
  Overig: 'Inne',
  'Klant (optioneel)': 'Klient (opcjonalnie)',
  '— Intern project, geen klant —': '— Projekt wewnętrzny, bez klienta —',
  'Bijv. Jaarrekening 2026': 'Np. Sprawozdanie roczne 2026',
  'Intern project': 'Projekt wewnętrzny',
  'Partij 1 is {name} (gegevens van de klantkaart).': 'Strona 1 to {name} (dane z karty klienta).',

  // abonnement
  'Je proefperiode': 'Twój okres próbny',
  Abonnement: 'Subskrypcja',
  'Betaling gelukt. Je abonnement is actief.': 'Płatność udana. Twoja subskrypcja jest aktywna.',
  'De betaling is niet afgerond. Probeer het opnieuw.': 'Płatność nie została zakończona. Spróbuj ponownie.',
  'Je pakket is gewijzigd.': 'Twój pakiet został zmieniony.',
  'Abonnement opzeggen': 'Anuluj subskrypcję',
  'Je kunt taskovsky blijven gebruiken tot het einde van de betaalde periode.': 'Możesz korzystać z taskovsky do końca opłaconego okresu.',
  Opzeggen: 'Anuluj',
  'Je abonnement is opgezegd.': 'Twoja subskrypcja została anulowana.',
  'Je proefperiode loopt tot {date}.': 'Twój okres próbny trwa do {date}.',
  'Pakket {plan}, {interval}. Volgende betaling rond {date}.': 'Pakiet {plan}, {interval}. Następna płatność około {date}.',
  'per maand': 'miesięcznie',
  'per jaar': 'rocznie',
  'Opgezegd. Je kunt taskovsky gebruiken tot {date}.': 'Anulowano. Możesz korzystać z taskovsky do {date}.',
  'De laatste betaling is mislukt. Mollie probeert het opnieuw; controleer je betaalgegevens.': 'Ostatnia płatność nie powiodła się. Mollie spróbuje ponownie; sprawdź dane płatności.',
  'Je proefperiode is afgelopen. Kies een pakket om verder te gaan.': 'Twój okres próbny się zakończył. Wybierz pakiet, aby kontynuować.',
  'AI-documenten deze maand': 'Dokumenty AI w tym miesiącu',
  'Alleen de eigenaar kan het abonnement wijzigen.': 'Tylko właściciel może zmienić subskrypcję.',
  'Per maand': 'Miesięcznie',
  'Per jaar': 'Rocznie',
  '2 maanden gratis': '2 miesiące gratis',
  Basis: 'Basic',
  Kantoor: 'Biuro',
  'excl. btw': 'netto (bez VAT)',
  '1 space': '1 przestrzeń',
  '{n} spaces': 'Przestrzenie: {n}',
  '{n} AI-documenten per maand': '{n} dokumentów AI miesięcznie',
  'Huidig pakket': 'Obecny pakiet',
  Overstappen: 'Zmień',
  Kiezen: 'Wybierz',
  'Prijzen zijn exclusief {vat}% btw. Je betaalt veilig via Mollie (iDEAL, creditcard of automatische incasso).': 'Ceny nie zawierają {vat}% VAT. Płacisz bezpiecznie przez Mollie (iDEAL, karta lub polecenie zapłaty).',
  'In je proefperiode betaal je nu € 0,01 om de automatische incasso te machtigen; de eerste echte betaling volgt na je proefperiode.': 'W okresie próbnym płacisz teraz 0,01 € za autoryzację polecenia zapłaty; pierwsza właściwa płatność nastąpi po okresie próbnym.',
  'Je proefperiode of abonnement is afgelopen. Kies een pakket om taskovsky te blijven gebruiken.': 'Twój okres próbny lub subskrypcja się zakończyła. Wybierz pakiet, aby dalej korzystać z taskovsky.',
  'De laatste betaling is mislukt. Controleer je betaalgegevens.': 'Ostatnia płatność nie powiodła się. Sprawdź dane płatności.',
  'Je pakket heeft maximaal {n} spaces. Kies een groter pakket onder Abonnement.': 'Twój pakiet ma maksymalnie {n} przestrzeni. Wybierz większy pakiet w Subskrypcji.',

  // documenten bij een ticket
  'Document maken': 'Utwórz dokument',
  'Maak een brief of contract voor deze klant. Het project en de bijlage worden automatisch ingevuld.': 'Utwórz pismo lub umowę dla tego klienta. Projekt i załącznik zostaną uzupełnione automatycznie.',
  Bekijken: 'Podgląd',
  '+ Brief': '+ Pismo',
  '+ Contract': '+ Umowa',
  'Documenten bij dit ticket': 'Dokumenty do tego zgłoszenia',
  'Voor ticket': 'Dla zgłoszenia',

  // documenten
  Documenten: 'Dokumenty',
  'Brieven aan de Belastingdienst en contracten, opgesteld met AI en goedgekeurd door jou.': 'Pisma do Belastingdienst i umowy, przygotowane z AI i zatwierdzone przez Ciebie.',
  '+ Nieuwe brief': '+ Nowe pismo',
  'Betalingsregeling, uitstel of bezwaar bij de Belastingdienst': 'Raty, odroczenie lub sprzeciw w Belastingdienst',
  'Meewerkende partner, rekening-courant of lening': 'Partner współpracujący, rachunek bieżący lub pożyczka',
  Alle: 'Wszystkie',
  'Zoek document': 'Szukaj dokumentu',
  'Nog geen documenten': 'Brak dokumentów',
  'Kies hierboven een brief of contract om te beginnen.': 'Wybierz powyżej pismo lub umowę, aby zacząć.',
  'via ticket': 'ze zgłoszenia',
  Goedgekeurd: 'Zatwierdzone',
  '← Documenten': '← Dokumenty',
  'Document niet gevonden.': 'Nie znaleziono dokumentu.',
  'Project (optioneel)': 'Projekt (opcjonalnie)',
  '— Geen project —': '— Bez projektu —',
  'Bezig met opstellen…': 'Przygotowywanie…',
  'Opnieuw genereren': 'Wygeneruj ponownie',
  Genereer: 'Wygeneruj',
  Formulier: 'Formularz',
  'Upload links de aanslag, controleer de gegevens en klik op Genereer.': 'Prześlij po lewej decyzję, sprawdź dane i kliknij Wygeneruj.',
  'Vul links het formulier in en klik op Genereer.': 'Wypełnij formularz po lewej i kliknij Wygeneruj.',
  'Document verwijderen': 'Usuń dokument',
  'Document opgesteld': 'Dokument przygotowany',
  'Document opnieuw gegenereerd': 'Dokument wygenerowany ponownie',
  'Document goedgekeurd': 'Dokument zatwierdzony',
  'Document verwijderd': 'Dokument usunięty',
  'Instructies voor de AI per soort contract.': 'Instrukcje dla AI dla każdego rodzaju umowy.',
  'Nog geen documenten in dit project': 'Brak dokumentów w tym projekcie',
  'Maak een brief aan de Belastingdienst of een contract.': 'Utwórz pismo do Belastingdienst lub umowę.',

  // contracten
  Brieven: 'Pisma',
  Contracten: 'Umowy',
  Contract: 'Umowa',
  'Soort contract': 'Rodzaj umowy',
  'Instructies voor de AI per soort contract. Contracten maak je in een project, onder Documenten.': 'Instrukcje dla AI dla każdego rodzaju umowy. Umowy tworzysz w projekcie, w zakładce Dokumenty.',
  'Meewerkende-partnerovereenkomst': 'Umowa z partnerem współpracującym',
  'Rekening-courantovereenkomst': 'Umowa rachunku bieżącego',
  Leningovereenkomst: 'Umowa pożyczki',
  'Documenten ({n})': 'Dokumenty ({n})',
  'Nog geen contractsjablonen': 'Brak szablonów umów',
  'Voeg eerst een contract toe onder Sjablonen.': 'Najpierw dodaj umowę w Szablonach.',
  'Nog geen contracten in dit project': 'Brak umów w tym projekcie',
  'Kies een contract, vul de afspraken in en laat de AI een concept opstellen.': 'Wybierz umowę, wpisz ustalenia, a AI przygotuje projekt.',
  '+ Nieuw contract': '+ Nowa umowa',
  'Nieuw contract': 'Nowa umowa',
  'Partij 1 is {name} (gegevens uit de space).': 'Strona 1 to {name} (dane z przestrzeni).',
  'Contract wordt opgesteld…': 'Umowa jest przygotowywana…',
  'Genereer contract': 'Wygeneruj umowę',
  'Contract verwijderen': 'Usuń umowę',
  'Dit is een concept. Laat een deskundige het contract nakijken voordat het wordt ondertekend.': 'To jest projekt. Przed podpisaniem umowę powinien sprawdzić specjalista.',
  '⚠ Controleer dit contract': '⚠ Sprawdź tę umowę',
  '✓ Bedragen kloppen met de afspraken': '✓ Kwoty zgadzają się z ustaleniami',
  'Contract opgesteld': 'Umowa przygotowana',
  'Contract goedgekeurd': 'Umowa zatwierdzona',
  'Contract verwijderd': 'Umowa usunięta',
  'Naam andere partij': 'Nazwa drugiej strony',
  'Adres andere partij': 'Adres drugiej strony',
  'Postcode en plaats andere partij': 'Kod pocztowy i miejscowość drugiej strony',
  'Naam partner': 'Imię i nazwisko partnera',
  'Adres partner': 'Adres partnera',
  'Postcode en plaats partner': 'Kod pocztowy i miejscowość partnera',
  Ingangsdatum: 'Data rozpoczęcia',
  'Uren per week': 'Godziny tygodniowo',
  Werkzaamheden: 'Zakres pracy',
  'Bijv. administratie, klantcontact, inkoop': 'Np. administracja, kontakt z klientami, zakupy',
  'Vergoeding per jaar': 'Wynagrodzenie rocznie',
  'Maximaal saldo': 'Maksymalne saldo',
  'Rente per jaar (%)': 'Oprocentowanie rocznie (%)',
  'Opzegtermijn (maanden)': 'Okres wypowiedzenia (miesiące)',
  Zekerheden: 'Zabezpieczenia',
  Geen: 'Brak',
  'Het bedrijf is': 'Firma jest',
  geldgever: 'pożyczkodawcą',
  geldnemer: 'pożyczkobiorcą',
  Hoofdsom: 'Kwota główna',
  'Looptijd (maanden)': 'Okres (miesiące)',
  Aflossing: 'Spłata',
  'annuïtair': 'annuitetowa',
  lineair: 'liniowa',
  aflossingsvrij: 'bez spłaty kapitału (jednorazowo na końcu)',

  // lege schermen
  'Nog geen projecten': 'Brak projektów',
  'Een project bundelt taken en tickets. Jij bepaalt wat een project is.': 'Projekt łączy zadania i zgłoszenia. Ty decydujesz, czym jest projekt.',
  '+ Maak je eerste project': '+ Utwórz pierwszy projekt',
  'Nog geen taken in dit project': 'Brak zadań w tym projekcie',
  'Taken zijn intern werk, met een deadline en iemand die het doet.': 'Zadania to praca wewnętrzna, z terminem i osobą odpowiedzialną.',
  '+ Maak een taak': '+ Utwórz zadanie',
  'Nog geen tickets voor dit project': 'Brak zgłoszeń dla tego projektu',
  'Tickets zijn vragen en documenten van klanten.': 'Zgłoszenia to pytania i dokumenty od klientów.',
  '+ Maak een ticket': '+ Utwórz zgłoszenie',
  'Maak eerst een project': 'Najpierw utwórz projekt',
  'Elke taak hoort bij een project.': 'Każde zadanie należy do projektu.',
  'Elk ticket hoort bij een project.': 'Każde zgłoszenie należy do projektu.',
  'Nog geen taken': 'Brak zadań',
  'Nog geen tickets': 'Brak zgłoszeń',
  'Welkom bij taskovsky': 'Witaj w taskovsky',
  'Begin met een project. Daarna voeg je taken toe en komen er tickets van klanten binnen.': 'Zacznij od projektu. Potem dodasz zadania, a od klientów zaczną przychodzić zgłoszenia.',

  // spaces
  Openen: 'Otwórz',
  'Kies een space om de instellingen aan te passen.': 'Wybierz przestrzeń, aby zmienić jej ustawienia.',
  Instellingen: 'Ustawienia',
  'Space niet gevonden.': 'Nie znaleziono przestrzeni.',
  '← Spaces': '← Przestrzenie',
  Bedrijfsgegevens: 'Dane firmy',
  'Deze gegevens komen op de brieven.': 'Te dane pojawiają się na pismach.',
  Bedrijfsnaam: 'Nazwa firmy',
  'Btw-nummer': 'Numer VAT (btw)',
  Toegang: 'Dostęp',
  'Welke medewerkers deze space zien. Eigenaren zien altijd alles.': 'Którzy pracownicy widzą tę przestrzeń. Właściciele zawsze widzą wszystko.',
  Opgeslagen: 'Zapisano',
  Ticketadres: 'Adres zgłoszeń',
  'Mail naar dit adres wordt automatisch een ticket. Stuur je eigen mailadres hier naartoe door.':
    'E-mail wysłany na ten adres automatycznie staje się zgłoszeniem. Przekieruj tutaj swój adres e-mail.',
  Kopiëren: 'Kopiuj',
  Gekopieerd: 'Skopiowano',
  'Space verwijderen': 'Usuń przestrzeń',
  'Verwijdert ook alle projecten, taken en tickets van deze space.': 'Usuwa również wszystkie projekty, zadania i zgłoszenia tej przestrzeni.',
  'Je hebt minimaal één space nodig.': 'Potrzebujesz co najmniej jednej przestrzeni.',
  '{name} en alle projecten, taken en tickets verwijderen?': 'Usunąć {name} wraz ze wszystkimi projektami, zadaniami i zgłoszeniami?',
  'Zoek project': 'Szukaj projektu',
  'Bijv. Boekhouding': 'Np. Księgowość',
  Spaces: 'Przestrzenie',
  'Jouw spaces': 'Twoje przestrzenie',
  'Elke space is een bedrijf met eigen projecten, taken en tickets.': 'Każda przestrzeń to firma z własnymi projektami, zadaniami i zgłoszeniami.',
  '{n} projecten': 'Projekty: {n}',
  'Nieuwe space': 'Nowa przestrzeń',
  'Naam space': 'Nazwa przestrzeni',
  'Bijv. naam van het bedrijf': 'Np. nazwa firmy',
  'Space aanmaken': 'Utwórz przestrzeń',
  'Projecten van {space}': 'Projekty: {space}',

  // menu
  Dashboard: 'Pulpit',
  Projecten: 'Projekty',
  Taken: 'Zadania',
  Tickets: 'Zgłoszenia',
  Sjablonen: 'Szablony',
  Team: 'Zespół',
  Uitloggen: 'Wyloguj',
  'Alles wissen': 'Wyczyść wszystko',
  'Alle prototype-gegevens wissen?': 'Usunąć wszystkie dane prototypu?',
  'Lichte modus': 'Tryb jasny',
  'Donkere modus': 'Tryb ciemny',
  Sluiten: 'Zamknij',

  // rollen en soorten
  eigenaar: 'właściciel',
  medewerker: 'pracownik',
  Eigenaar: 'Właściciel',
  Medewerker: 'Pracownik',
  bedrijf: 'firma',
  particulier: 'osoba prywatna',
  Bedrijf: 'Firma',
  Particulier: 'Osoba prywatna',

  // statussen
  'Te doen': 'Do zrobienia',
  Bezig: 'W toku',
  Klaar: 'Gotowe',
  Open: 'Otwarte',
  'In behandeling': 'W realizacji',
  Afgehandeld: 'Zamknięte',
  Status: 'Status',

  // login
  'Mijn administratiekantoor': 'Moje biuro rachunkowe',
  Inloggen: 'Zaloguj się',
  'Start je kantoor': 'Załóż swoje biuro',
  'Log in bij {org}. Uitgenodigde medewerkers loggen in met hun e-mailadres.':
    'Zaloguj się do {org}. Zaproszeni pracownicy logują się swoim adresem e-mail.',
  'Maak een omgeving aan voor je administratiekantoor. Je wordt automatisch eigenaar.':
    'Utwórz przestrzeń dla swojego biura rachunkowego. Automatycznie zostaniesz właścicielem.',
  'Naam kantoor': 'Nazwa biura',
  'Administratiekantoor Jansen': 'Biuro rachunkowe Kowalski',
  'Je naam': 'Twoje imię i nazwisko',
  'Voornaam Achternaam': 'Imię Nazwisko',
  'E-mail': 'E-mail',
  'naam@kantoor.nl': 'imie@biuro.pl',
  'Account aanmaken': 'Utwórz konto',
  'Prototype: er wordt niets naar een server gestuurd, alles blijft in deze browser.':
    'Prototyp: nic nie jest wysyłane na serwer, wszystko zostaje w tej przeglądarce.',

  // dashboard
  'Goedemorgen, {name}': 'Dzień dobry, {name}',
  'Open taken': 'Otwarte zadania',
  'Open tickets': 'Otwarte zgłoszenia',
  'Te laat': 'Po terminie',
  'Er wacht 1 conceptbrief op goedkeuring.': '1 projekt pisma czeka na zatwierdzenie.',
  'Er wachten {n} conceptbrieven op goedkeuring.': 'Projekty pism czekające na zatwierdzenie: {n}.',
  'Mijn taken': 'Moje zadania',
  'Geen open taken. Lekker bezig.': 'Brak otwartych zadań. Dobra robota.',
  'Geen open tickets.': 'Brak otwartych zgłoszeń.',
  'Recente activiteit': 'Ostatnia aktywność',
  'Nog geen activiteit.': 'Brak aktywności.',

  // projecten
  'Elk project is een klant van het kantoor, met eigen taken en tickets.':
    'Każdy projekt to klient biura, z własnymi zadaniami i zgłoszeniami.',
  '+ Project': '+ Projekt',
  'Zoek op naam, contact of plaats': 'Szukaj po nazwie, kontakcie lub miejscowości',
  'Geen projecten gevonden.': 'Nie znaleziono projektów.',
  '{n} open taken': 'Otwarte zadania: {n}',
  '{n} open tickets': 'Otwarte zgłoszenia: {n}',
  'Nieuw project': 'Nowy projekt',
  'Project niet gevonden.': 'Nie znaleziono projektu.',
  '{name} en alle taken en tickets verwijderen?': 'Usunąć {name} wraz ze wszystkimi zadaniami i zgłoszeniami?',
  '← Projecten': '← Projekty',
  '+ Ticket': '+ Zgłoszenie',
  '+ Taak': '+ Zadanie',
  'Taken ({n})': 'Zadania ({n})',
  'Tickets ({n})': 'Zgłoszenia ({n})',
  Gegevens: 'Dane',
  'Nog geen tickets voor dit project.': 'Brak zgłoszeń dla tego projektu.',
  Contactpersoon: 'Osoba kontaktowa',
  Telefoon: 'Telefon',
  Adres: 'Adres',
  BSN: 'BSN (holenderski PESEL)',
  'KvK-nummer': 'Numer KvK (rejestr firm)',
  Bewerken: 'Edytuj',
  Verwijderen: 'Usuń',
  'Nieuwe taak': 'Nowe zadanie',
  'Nieuw ticket': 'Nowe zgłoszenie',
  'Project bewerken': 'Edytuj projekt',

  // formulieren
  Naam: 'Nazwa',
  Soort: 'Rodzaj',
  Postcode: 'Kod pocztowy',
  Plaats: 'Miejscowość',
  Opslaan: 'Zapisz',
  Taak: 'Zadanie',
  'Btw-aangifte Q1': 'Deklaracja VAT Q1',
  Project: 'Projekt',
  'Toegewezen aan': 'Przypisane do',
  Deadline: 'Termin',
  'Taak verwijderen?': 'Usunąć zadanie?',
  'Taak bewerken': 'Edytuj zadanie',
  Onderwerp: 'Temat',
  'Aanslag ontvangen': 'Otrzymano decyzję podatkową',
  'Bericht van de klant': 'Wiadomość od klienta',
  'Document (aanslag, brief) – pdf of foto': 'Dokument (decyzja, pismo) – pdf lub zdjęcie',
  'Ticket aanmaken': 'Utwórz zgłoszenie',
  'Bestand is groter dan 3 MB.': 'Plik jest większy niż 3 MB.',

  // taken
  'Sleep kaarten tussen de kolommen om de status te wijzigen.': 'Przeciągaj karty między kolumnami, aby zmienić status.',
  'Alle projecten': 'Wszystkie projekty',
  'Alleen mijn taken': 'Tylko moje zadania',

  // tickets
  'Vragen en documenten van klanten.': 'Pytania i dokumenty od klientów.',
  'Alle statussen': 'Wszystkie statusy',
  'Geen tickets.': 'Brak zgłoszeń.',
  '{n} brief': 'pisma: {n}',
  'Ticket niet gevonden.': 'Nie znaleziono zgłoszenia.',
  '← Tickets': '← Zgłoszenia',

  // sjablonen
  'Instructies voor de AI per soort brief. Schrijf hier hoe jullie kantoor deze brief opstelt.':
    'Instrukcje dla AI dla każdego rodzaju pisma. Opisz tutaj, jak Twoje biuro przygotowuje to pismo.',
  '+ Sjabloon': '+ Szablon',
  Sjabloon: 'Szablon',
  'Sjabloon "{name}" verwijderen?': 'Usunąć szablon „{name}”?',
  'Instructies voor de AI': 'Instrukcje dla AI',

  // team
  'Medewerkers van {org}': 'Pracownicy {org}',
  'Medewerker uitnodigen': 'Zaproś pracownika',
  Uitnodigen: 'Zaproś',
  'Dit e-mailadres is al lid of uitgenodigd.': 'Ten adres e-mail jest już członkiem lub został zaproszony.',
  'Prototype: er wordt geen mail verstuurd. De medewerker kan inloggen met het uitgenodigde e-mailadres (uitloggen → inloggen).':
    'Prototyp: żaden e-mail nie jest wysyłany. Pracownik może zalogować się zaproszonym adresem (wyloguj → zaloguj).',
  '{name} verwijderen uit het team?': 'Usunąć {name} z zespołu?',
  '(jij)': '(ty)',
  Uitgenodigd: 'Zaproszony',
  Rol: 'Rola',
  Prototype: 'Prototyp',
  'Alle gegevens staan alleen in deze browser.': 'Wszystkie dane są zapisane tylko w tej przeglądarce.',
  'Alles wissen en opnieuw beginnen': 'Wyczyść wszystko i zacznij od nowa',

  // briefassistent
  'Gegevens controleren en brief genereren': 'Sprawdź dane i wygeneruj pismo',
  Origineel: 'Oryginał',
  Document: 'Dokument',
  'Kies de soort brief en genereer': 'Wybierz rodzaj pisma i wygeneruj',
  'Nieuwe brief': 'Nowe pismo',
  'Nog geen brief. Kies hierboven de soort brief en klik op Genereer brief.': 'Brak pisma. Wybierz powyżej rodzaj pisma i kliknij Wygeneruj pismo.',
  'Menu inklappen': 'Zwiń menu',
  'Menu uitklappen': 'Rozwiń menu',
  Inklappen: 'Zwiń',
  Briefassistent: 'Asystent pism',
  'Lees de aanslag in en laat een brief aan de Belastingdienst opstellen. Jij controleert en keurt goed.':
    'Wczytaj decyzję podatkową i przygotuj pismo do Belastingdienst (urzędu skarbowego). Ty sprawdzasz i zatwierdzasz.',
  '1. Document': '1. Dokument',
  'Bezig met lezen…': 'Odczytywanie…',
  'Gegevens herkennen': 'Rozpoznaj dane',
  'Upload de aanslag (pdf of foto)': 'Prześlij decyzję podatkową (pdf lub zdjęcie)',
  '2. Gegevens controleren': '2. Sprawdź dane',
  '3. Brief opstellen': '3. Przygotuj pismo',
  'Soort brief': 'Rodzaj pisma',
  'Aanvulling (optioneel)': 'Uzupełnienie (opcjonalnie)',
  'Bijv. 12 termijnen, reden: tijdelijk minder inkomen': 'Np. 12 termijnen, powód: tymczasowo niższe dochody',
  'Brief wordt opgesteld…': 'Pismo jest przygotowywane…',
  'Genereer brief': 'Wygeneruj pismo',
  Brief: 'Pismo',
  'Goedgekeurd door {name}': 'Zatwierdzone przez {name}',
  Concept: 'Projekt',
  '⚠ Controleer deze brief': '⚠ Sprawdź to pismo',
  '✓ Aanslagnummer en bedragen kloppen': '✓ Numer decyzji i kwoty się zgadzają',
  Goedkeuren: 'Zatwierdź',
  'Afdrukken / PDF': 'Drukuj / PDF',
  'Ticket afhandelen': 'Zamknij zgłoszenie',
  'Er ging iets mis.': 'Coś poszło nie tak.',
  Aanslagnummer: 'Numer decyzji (aanslagnummer)',
  Belastingsoort: 'Rodzaj podatku',
  Belastingjaar: 'Rok podatkowy',
  Bedrag: 'Kwota',
  Dagtekening: 'Data wystawienia',
  'Uiterste betaaldatum': 'Termin płatności',
  'Naam op aanslag': 'Nazwisko na decyzji',
  'Adres op aanslag': 'Adres na decyzji',
  'Postcode en plaats': 'Kod pocztowy i miejscowość',
  'Antwoordadres Belastingdienst': 'Adres zwrotny Belastingdienst',
  'Uiterste bezwaardatum': 'Termin na sprzeciw (bezwaar)',
  Betalingsregeling: 'Rozłożenie na raty',
  'De aanslag wordt gelezen…': 'Decyzja jest odczytywana…',
  'Nog niet uitgelezen. Laat de AI de gegevens uit het document halen.': 'Jeszcze nie odczytano. Niech AI pobierze dane z dokumentu.',
  'Klopt er iets niet? Pas het hieronder aan of lees opnieuw.': 'Coś się nie zgadza? Popraw poniżej lub odczytaj ponownie.',
  'Aantal termijnen': 'Liczba rat',
  'Datum eerste termijn': 'Data pierwszej raty',
  'Per termijn': 'Na ratę',
  laatste: 'ostatnia',
  'Eerste termijn': 'Pierwsza rata',
  'Laatste termijn': 'Ostatnia rata',
  'Vul het bedrag en het aantal termijnen in.': 'Wpisz kwotę i liczbę rat.',
};

const DICTS: Record<Lang, Record<string, string>> = { pl: PL, nl: {}, en: {} };
const KEY = 'tk-lang';

let current: Lang = 'pl';

/** Vertaal een Nederlandse tekst naar de gekozen taal. */
export function t(text: string, vars?: Record<string, string | number>) {
  let out = DICTS[current][text] ?? text;
  if (vars) for (const [k, v] of Object.entries(vars)) out = out.replaceAll(`{${k}}`, String(v));
  return out;
}

export const dateLocale = () => (current === 'pl' ? 'pl-PL' : 'nl-NL');

const LangContext = createContext<{ lang: Lang; setLang: (l: Lang) => void }>({ lang: 'pl', setLang: () => {} });

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>('pl');

  useEffect(() => {
    try {
      const saved = localStorage.getItem(KEY);
      if (saved === 'pl' || saved === 'nl') {
        current = saved;
        setLangState(saved);
      }
    } catch {}
  }, []);

  function setLang(l: Lang) {
    current = l;
    try {
      localStorage.setItem(KEY, l);
    } catch {}
    setLangState(l);
    // laat o.a. het Clerk-menu (uitloggen, profiel) meeverhuizen naar de nieuwe taal
    window.dispatchEvent(new Event('tk-lang-change'));
  }

  current = lang;
  return (
    <LangContext.Provider value={{ lang, setLang }}>
      {/* key: bij wisselen van taal alles opnieuw tekenen */}
      <Fragment key={lang}>{children}</Fragment>
    </LangContext.Provider>
  );
}

export const useLang = () => useContext(LangContext);
