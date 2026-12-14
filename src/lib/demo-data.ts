import type { AnalysisResult } from "@/lib/analysis-schema";

/**
 * Dane TRYBU DEMO. Wyniki poniżej zostały przygotowane ręcznie jako przykład interfejsu
 * i NIE są generowane przez model AI. Interfejs zawsze oznacza je etykietą „Przykładowa analiza (demo)”.
 * Osoba, firmy i oferty są fikcyjne.
 */

export const DEMO_CV = {
  fileName: "przykladowe-cv-anna-nowicka.txt",
  text: `Anna Nowicka
Frontend Developer
Wrocław · anna.nowicka@example.com · github.com/anowicka-demo

PODSUMOWANIE
Frontend developerka z ponad 3-letnim doświadczeniem w tworzeniu aplikacji webowych w React i TypeScript. Lubię dopracowane interfejsy, dostępność i dobrą współpracę z zespołem produktowym.

DOŚWIADCZENIE
Frontend Developer — Brightwave Interactive, Wrocław (03.2023 – obecnie)
- Rozwój panelu klienta SaaS w React 18, TypeScript i Next.js (App Router).
- Wdrożenie biblioteki komponentów opartej na Tailwind CSS i Storybook, używanej przez 4 zespoły.
- Optymalizacja wydajności: skrócenie czasu ładowania strony głównej o 38% (Core Web Vitals).
- Testy jednostkowe i integracyjne w Jest oraz React Testing Library.
- Współpraca z backendem przez REST API oraz GraphQL (Apollo Client).

Junior Frontend Developer — Pixelforge Studio, Wrocław (07.2021 – 02.2023)
- Tworzenie responsywnych stron i landing page'y w React i SCSS.
- Integracja z systemami CMS (Contentful) i analityką (Google Analytics 4).
- Udział w code review i codziennych spotkaniach Scrum.

UMIEJĘTNOŚCI
React, TypeScript, JavaScript (ES2022), Next.js, Redux Toolkit, React Query, Tailwind CSS, SCSS, HTML5, CSS3, Jest, React Testing Library, Storybook, Git, GitHub Actions, Figma, REST API, GraphQL, dostępność (WCAG 2.1)

WYKSZTAŁCENIE
Inżynier informatyki — Politechnika Wrocławska (2017 – 2021)
Praca inżynierska: „Aplikacja webowa do planowania podróży z wykorzystaniem React”.

JĘZYKI
Polski — ojczysty, angielski — B2

ZAINTERESOWANIA
Fotografia, wspinaczka, projekty open source.`,
};

export type DemoOffer = {
  id: string;
  title: string;
  company: string;
  description: string;
  result: AnalysisResult;
};

export const DEMO_OFFERS: DemoOffer[] = [
  {
    id: "frontend-react",
    title: "Frontend Developer (React / TypeScript)",
    company: "Nordlight Software",
    description: `Nordlight Software tworzy platformę do zarządzania flotą pojazdów elektrycznych. Szukamy Frontend Developera, który dołączy do zespołu produktowego.

Twoje zadania:
- rozwój aplikacji webowej w React i TypeScript,
- tworzenie i utrzymanie design systemu,
- dbanie o wydajność i dostępność interfejsu,
- współpraca z UX designerami i zespołem backendowym (REST, GraphQL).

Wymagania:
- min. 3 lata doświadczenia komercyjnego z React,
- bardzo dobra znajomość TypeScript,
- doświadczenie z Next.js,
- znajomość testowania (Jest, React Testing Library, mile widziane Playwright),
- doświadczenie z CI/CD,
- angielski na poziomie min. B2.

Mile widziane:
- znajomość mapowych bibliotek (Mapbox, Leaflet),
- doświadczenie z WebSocketami,
- Playwright lub Cypress.

Oferujemy: pracę hybrydową we Wrocławiu, budżet szkoleniowy, prywatną opiekę medyczną.`,
    result: {
      matchScore: 84,
      scoreExplanation:
        "CV potwierdza kluczowe wymagania oferty: ponad 3 lata pracy z React, TypeScript, Next.js oraz testowanie w Jest i React Testing Library. Ocena jest obniżona, ponieważ CV nie wykazuje doświadczenia z testami E2E, WebSocketami ani bibliotekami mapowymi, które są w ofercie mile widziane.",
      summary:
        "Kandydatka bardzo dobrze odpowiada profilowi stanowiska — jej doświadczenie z design systemem, wydajnością i dostępnością pokrywa się z głównymi zadaniami. Warto doprecyzować doświadczenie z CI/CD i uzupełnić CV o elementy mile widziane, jeśli są zgodne z prawdą.",
      strengths: [
        "Ponad 3 lata komercyjnej pracy z React i TypeScript, zgodnie z wymaganiem oferty.",
        "Doświadczenie w budowie biblioteki komponentów (Tailwind CSS, Storybook) używanej przez kilka zespołów — bezpośrednio przekłada się na rozwój design systemu.",
        "Mierzalny wynik optymalizacji wydajności (−38% czasu ładowania, Core Web Vitals).",
        "Znajomość standardów dostępności WCAG 2.1, o które dba zespół.",
        "Praktyka integracji z REST API i GraphQL, wymagana przy współpracy z backendem.",
      ],
      matchedSkills: [
        "React",
        "TypeScript",
        "Next.js",
        "Jest",
        "React Testing Library",
        "REST API",
        "GraphQL",
        "Design system",
        "Dostępność (WCAG)",
        "Angielski B2",
        "GitHub Actions",
      ],
      missingSkills: [
        "Playwright / Cypress (mile widziane)",
        "WebSockety (mile widziane)",
        "Mapbox / Leaflet (mile widziane)",
        "Szerzej opisane doświadczenie z CI/CD",
      ],
      experienceAnalysis:
        "Doświadczenie zawodowe jest wysoce trafne. Obecna rola w Brightwave Interactive obejmuje dokładnie ten zakres, którego oczekuje Nordlight: rozwój panelu SaaS w React i Next.js, design system oraz optymalizację wydajności. Wcześniejsza praca w Pixelforge Studio buduje fundament w responsywnym frontendzie i pracy w Scrumie. CV nie opisuje jednak skali projektów (liczby użytkowników, wielkości zespołu), co pomogłoby rekruterowi ocenić poziom samodzielności.",
      educationAnalysis:
        "Tytuł inżyniera informatyki z Politechniki Wrocławskiej jest w pełni adekwatny do stanowiska, choć oferta nie stawia formalnych wymagań dotyczących wykształcenia. Temat pracy inżynierskiej związany z React dodatkowo potwierdza wczesne zainteresowanie technologią. Przy tym poziomie doświadczenia wykształcenie jest uzupełnieniem, a nie głównym atutem.",
      improvements: [
        {
          section: "Doświadczenie",
          problem: "GitHub Actions występuje tylko na liście umiejętności, a oferta wymaga doświadczenia z CI/CD.",
          suggestion:
            "Jeśli konfigurowałaś lub utrzymywałaś pipeline'y, dodaj w opisie roli konkretny punkt, np. jakie kroki automatyzowałaś (testy, lint, deploy podglądów).",
          priority: "high",
        },
        {
          section: "Doświadczenie",
          problem: "Brakuje kontekstu skali projektów i zespołu.",
          suggestion:
            "Dodaj liczby: wielkość zespołu, liczbę użytkowników panelu lub liczbę komponentów w bibliotece. Ułatwia to ocenę poziomu seniority.",
          priority: "medium",
        },
        {
          section: "Umiejętności",
          problem: "Lista umiejętności nie jest pogrupowana, przez co kluczowe technologie giną w tekście.",
          suggestion:
            "Podziel umiejętności na kategorie (Frontend, Testowanie, Narzędzia) i zacznij od technologii wymienionych w ofercie.",
          priority: "medium",
        },
        {
          section: "Projekty",
          problem: "CV wspomina o projektach open source, ale nie podaje żadnego przykładu.",
          suggestion:
            "Jeśli masz projekt związany z mapami, WebSocketami lub testami E2E, dodaj krótką sekcję „Projekty” z linkiem do repozytorium.",
          priority: "low",
        },
      ],
      recommendedKeywords: [
        "design system",
        "Core Web Vitals",
        "CI/CD",
        "testy E2E",
        "Playwright",
        "WebSocket",
        "dostępność WCAG",
        "architektura frontendu",
        "code review",
      ],
      interviewQuestions: [
        "Jak zaprojektowałaś bibliotekę komponentów, aby korzystały z niej cztery zespoły? Jak wersjonowaliście zmiany?",
        "Jakie konkretne działania pozwoliły skrócić czas ładowania strony o 38%?",
        "Kiedy wybierasz Server Components w Next.js, a kiedy komponenty klienckie?",
        "Jak testujesz komponenty, które pobierają dane z GraphQL?",
        "Jak podeszłabyś do wyświetlania w czasie rzeczywistym pozycji setek pojazdów na mapie?",
        "Opowiedz o sytuacji, w której nie zgadzałaś się z decyzją projektową UX. Jak ją rozwiązaliście?",
      ],
      applicationMessage: `Dzień dobry,

z zainteresowaniem przeczytałam ofertę na stanowisko Frontend Developera w Nordlight Software. Od ponad trzech lat tworzę aplikacje webowe w React i TypeScript — obecnie w Brightwave Interactive rozwijam panel klienta SaaS w Next.js i odpowiadam za bibliotekę komponentów używaną przez cztery zespoły.

Szczególnie bliskie są mi wydajność i dostępność: dzięki optymalizacji udało nam się skrócić czas ładowania strony głównej o 38%, a w codziennej pracy dbam o zgodność z WCAG 2.1. Na co dzień testuję kod w Jest i React Testing Library oraz współpracuję z backendem przez REST i GraphQL.

Platforma do zarządzania flotą pojazdów elektrycznych to obszar, w którym chętnie wykorzystam swoje doświadczenie. Będę wdzięczna za możliwość rozmowy.

Z pozdrowieniami
Anna Nowicka`,
    },
  },
  {
    id: "fullstack-node",
    title: "Full-stack Developer (Node.js / React)",
    company: "Kodeo Labs",
    description: `Kodeo Labs to software house realizujący projekty dla klientów z branży e-commerce i fintech.

Zakres obowiązków:
- projektowanie i implementacja funkcjonalności end-to-end (React + Node.js),
- tworzenie REST API w Node.js (NestJS),
- modelowanie danych w PostgreSQL,
- udział w spotkaniach z klientami i estymacji zadań.

Wymagania:
- min. 3 lata doświadczenia jako developer,
- React i TypeScript,
- Node.js (NestJS lub Express) w projektach komercyjnych,
- PostgreSQL i ORM (Prisma, TypeORM),
- Docker,
- doświadczenie w chmurze AWS,
- komunikatywny angielski.

Mile widziane: Redis, kolejki wiadomości (RabbitMQ), Kubernetes.`,
    result: {
      matchScore: 63,
      scoreExplanation:
        "CV mocno potwierdza część frontendową (React, TypeScript, Next.js) i doświadczenie z API po stronie klienta. Ocena jest umiarkowana, bo CV nie wykazuje komercyjnej pracy z Node.js/NestJS, PostgreSQL, Dockerem ani AWS, które stanowią około połowy wymagań.",
      summary:
        "Kandydatka ma solidne podstawy frontendowe i spełnia wymaganie dotyczące stażu, ale CV nie dokumentuje kompetencji backendowych, kluczowych dla roli full-stack. Jeśli ma doświadczenie z Node.js lub bazami danych — nawet w projektach pobocznych — warto je wyraźnie opisać.",
      strengths: [
        "Ponad 3 lata komercyjnego doświadczenia, zgodnie z wymaganym stażem.",
        "Bardzo dobra znajomość React i TypeScript, potwierdzona w dwóch rolach.",
        "Doświadczenie z konsumowaniem REST API i GraphQL — dobra baza do pracy end-to-end.",
        "Praca w Scrumie i udział w code review.",
      ],
      matchedSkills: ["React", "TypeScript", "REST API", "Git", "Angielski B2", "Praca w Scrumie"],
      missingSkills: [
        "Node.js (NestJS / Express)",
        "PostgreSQL",
        "Prisma / TypeORM",
        "Docker",
        "AWS",
        "Redis (mile widziane)",
        "RabbitMQ (mile widziane)",
        "Kubernetes (mile widziane)",
        "Kontakt z klientem i estymacje",
      ],
      experienceAnalysis:
        "Doświadczenie kandydatki jest w pełni frontendowe. Jest ono wartościowe dla połowy zakresu stanowiska, ale CV nie pokazuje projektowania API, modelowania danych ani pracy z infrastrukturą. Brakuje też informacji o kontakcie z klientem zewnętrznym, co w software housie jest istotne. Rekruter może uznać profil za zbyt wąski na rolę full-stack.",
      educationAnalysis:
        "Wykształcenie inżynierskie z informatyki daje teoretyczne podstawy baz danych i programowania serwerowego, co częściowo równoważy brak doświadczenia backendowego w CV. Oferta nie stawia jednak wymagań formalnych w tym zakresie.",
      improvements: [
        {
          section: "Doświadczenie",
          problem: "CV nie opisuje żadnej pracy po stronie serwera.",
          suggestion:
            "Jeśli tworzyłaś endpointy, funkcje serverless lub Route Handlers w Next.js, opisz to konkretnie w obowiązkach — to realne doświadczenie backendowe.",
          priority: "high",
        },
        {
          section: "Projekty",
          problem: "Brak projektów pokazujących umiejętności full-stack.",
          suggestion:
            "Jeśli masz projekt z Node.js i bazą danych (nawet prywatny), dodaj sekcję „Projekty” z opisem stosu technologicznego i linkiem do repozytorium.",
          priority: "high",
        },
        {
          section: "Podsumowanie",
          problem: "Podsumowanie pozycjonuje kandydatkę wyłącznie jako frontend developerkę.",
          suggestion:
            "Jeśli faktycznie rozwijasz się w kierunku full-stack, napisz o tym w podsumowaniu i wskaż, jakie technologie backendowe znasz.",
          priority: "medium",
        },
        {
          section: "Umiejętności",
          problem: "Brakuje narzędzi infrastrukturalnych.",
          suggestion:
            "Dodaj Docker lub chmurę tylko wtedy, gdy rzeczywiście z nich korzystałaś — np. przy lokalnym środowisku lub deployu.",
          priority: "low",
        },
      ],
      recommendedKeywords: ["Node.js", "NestJS", "PostgreSQL", "Prisma", "Docker", "AWS", "REST API", "end-to-end", "estymacja zadań"],
      interviewQuestions: [
        "Jakie masz doświadczenie z Node.js poza frontendem? Czy tworzyłaś własne API?",
        "Jak zaprojektowałabyś schemat bazy danych dla prostego sklepu internetowego?",
        "Jak zabezpieczasz komunikację między frontendem a API?",
        "Czy pracowałaś z Dockerem? Jak wyglądało Twoje środowisko lokalne?",
        "Jak estymujesz zadania, których zakresu nie jesteś pewna?",
        "Opowiedz o współpracy z zespołem backendowym — jak ustalaliście kontrakt API?",
      ],
      applicationMessage: `Dzień dobry,

piszę w odpowiedzi na ofertę Full-stack Developera w Kodeo Labs. Od ponad trzech lat tworzę aplikacje webowe w React i TypeScript, obecnie w Brightwave Interactive, gdzie rozwijam panel klienta SaaS w Next.js i na co dzień integruję go z REST API oraz GraphQL.

Moje dotychczasowe doświadczenie komercyjne koncentruje się na frontendzie, dlatego rola full-stack jest dla mnie naturalnym kierunkiem rozwoju. Chętnie opowiem o tym, jak pracuję z API i jak podchodzę do jakości kodu, testów i code review.

Będę wdzięczna za możliwość rozmowy.

Z pozdrowieniami
Anna Nowicka`,
    },
  },
  {
    id: "data-analyst",
    title: "Junior Data Analyst",
    company: "Finvista",
    description: `Finvista to fintech oferujący narzędzia do zarządzania budżetem domowym. Szukamy osoby na stanowisko Junior Data Analyst.

Obowiązki:
- przygotowywanie raportów i dashboardów w Power BI,
- analiza zachowań użytkowników aplikacji,
- pisanie zapytań SQL,
- wsparcie zespołu produktowego w testach A/B.

Wymagania:
- wykształcenie wyższe (ekonomia, matematyka, informatyka lub pokrewne),
- bardzo dobra znajomość SQL,
- znajomość Excela (tabele przestawne, Power Query),
- doświadczenie z narzędziami BI (Power BI lub Tableau),
- podstawy statystyki,
- angielski B2.

Mile widziane: Python (pandas), Google Analytics, doświadczenie w fintechu.`,
    result: {
      matchScore: 34,
      scoreExplanation:
        "CV spełnia wymagania dotyczące wykształcenia i języka angielskiego oraz wspomina o Google Analytics 4. Ocena jest niska, ponieważ CV nie wykazuje żadnej z kluczowych kompetencji analitycznych: SQL, Excela, narzędzi BI ani statystyki.",
      summary:
        "Profil kandydatki jest frontendowy, a oferta dotyczy analizy danych — dopasowanie dokumentów jest niewielkie. Doświadczenie z analityką webową i produktem cyfrowym może być punktem wyjścia, ale CV wymagałoby dużych zmian, by przekonać rekrutera.",
      strengths: [
        "Wykształcenie inżynierskie z informatyki spełnia wymaganie formalne.",
        "Doświadczenie z Google Analytics 4, które jest w ofercie mile widziane.",
        "Znajomość pracy z produktem cyfrowym i zespołem produktowym.",
        "Angielski na wymaganym poziomie B2.",
      ],
      matchedSkills: ["Wykształcenie wyższe (informatyka)", "Google Analytics", "Angielski B2"],
      missingSkills: [
        "SQL",
        "Excel (tabele przestawne, Power Query)",
        "Power BI / Tableau",
        "Statystyka",
        "Testy A/B",
        "Python / pandas (mile widziane)",
        "Doświadczenie w fintechu (mile widziane)",
      ],
      experienceAnalysis:
        "Doświadczenie zawodowe dotyczy tworzenia interfejsów, a nie analizy danych. Jedynym punktem styku jest integracja z Google Analytics 4 w Pixelforge Studio — CV nie mówi jednak, czy kandydatka analizowała zebrane dane, czy tylko wdrażała śledzenie. Na stanowisko juniorskie doświadczenie nie musi być bogate, ale powinno pokazywać pracę z danymi.",
      educationAnalysis:
        "Studia informatyczne spełniają wymaganie oferty i zwykle obejmują bazy danych oraz statystykę. CV nie wymienia jednak przedmiotów ani projektów związanych z analizą danych, więc rekruter nie ma potwierdzenia tych kompetencji.",
      improvements: [
        {
          section: "Doświadczenie",
          problem: "Nie wiadomo, czy praca z Google Analytics obejmowała analizę danych.",
          suggestion:
            "Jeśli analizowałaś dane z GA4 (np. lejki, konwersje), opisz konkretny wniosek lub decyzję, która z niej wynikła.",
          priority: "high",
        },
        {
          section: "Projekty",
          problem: "Brak jakiegokolwiek projektu analitycznego.",
          suggestion:
            "Jeśli przygotowałaś analizę lub dashboard (np. w ramach kursu lub studiów), dodaj go z opisem użytych narzędzi.",
          priority: "high",
        },
        {
          section: "Podsumowanie",
          problem: "Podsumowanie nie wyjaśnia, dlaczego kandydatka aplikuje na stanowisko analityczne.",
          suggestion: "Dodaj 1–2 zdania o motywacji do zmiany ścieżki i o tym, co już zrobiłaś w tym kierunku.",
          priority: "medium",
        },
        {
          section: "Wykształcenie",
          problem: "Brak informacji o przedmiotach związanych z danymi.",
          suggestion: "Jeśli na studiach miałaś bazy danych lub statystykę, wymień je w opisie wykształcenia.",
          priority: "low",
        },
      ],
      recommendedKeywords: ["SQL", "Power BI", "Excel", "analiza danych", "testy A/B", "dashboard", "Google Analytics 4", "statystyka"],
      interviewQuestions: [
        "Dlaczego chcesz zmienić ścieżkę z frontendu na analizę danych?",
        "Napisz zapytanie SQL zwracające liczbę aktywnych użytkowników w podziale na miesiące.",
        "Jak zaplanowałabyś test A/B nowego ekranu w aplikacji budżetowej?",
        "Jakie metryki z Google Analytics uważasz za najważniejsze dla aplikacji mobilnej?",
        "Jak wyjaśniłabyś wynik analizy osobie nietechnicznej?",
      ],
      applicationMessage: `Dzień dobry,

zgłaszam swoją kandydaturę na stanowisko Junior Data Analyst w Finvista. Jestem inżynierem informatyki i od ponad trzech lat pracuję jako frontend developerka przy produktach cyfrowych, gdzie współpracuję blisko z zespołami produktowymi i wdrażałam m.in. analitykę w Google Analytics 4.

Interesuje mnie rozwój w kierunku analizy danych i chętnie opowiem, jak moje doświadczenie z produktem cyfrowym może przełożyć się na pracę analityczną w Państwa zespole.

Będę wdzięczna za możliwość rozmowy.

Z pozdrowieniami
Anna Nowicka`,
    },
  },
];

export function getDemoOffer(id: string | undefined): DemoOffer | undefined {
  return DEMO_OFFERS.find((o) => o.id === id);
}
