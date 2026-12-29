// 1
const vols = [
    // 1
    {
        from: "Rennes",
        to: "Marrakech",
        price: "120",
        company: "Transavia",
        duration: "2h45",
        url: "https://www.transavia.com",
    },
    // 2
    {
        from: "Paris",
        to: "Tokyo",
        price: "400",
        company: "Air France",
        duration: "14h",
        when: "7 Juin 2026",
        url: "https://www.airfrance.com",
    },
    // 3
    {
        from: "Lyon",
        to: "Rome",
        price: "90",
        company: "EasyJet",
        duration: "1h50",
        when: "20 Mai 2026",
        url: "https://www.easyjet.com",
    },
    // 4
    {
        from: "Nantes",
        to: "Lisbonne",
        price: "80",
        company: "Transavia",
        duration: "1h30",
        when: "10 Avril 2026",
        url: "https://www.transavia.com",
    },
    // 5
    {
        from: "Madrid",
        to: "Paris",
        price: "80",
        company: "Air France",
        duration: "1h20",
        when: "27 Avril 2026",
        url: "https://www.airfrance.com",
    },
    // 6
    {
        from: "Bordeaux",
        to: "Berlin",
        price: "150",
        company: "Lufthansa",
        duration: "2h10",
        when: "12 Mai 2026",
        url: "https://www.lufthansa.com",
    },
    // 7
    {
        from: "Lille",
        to: "Dublin",
        price: "95",
        company: "Ryanair",
        duration: "1h45",
        when: "3 Juin 2026",
        url: "https://www.ryanair.com",
    },
    // 8
    {
        from: "Strasbourg",
        to: "Vienne",
        price: "110",
        company: "Austrian",
        duration: "2h00",
        when: "18 Mai 2026",
        url: "https://www.austrian.com",
    },
    // 9
    {
        from: "Toulouse",
        to: "Moscou",
        price: "230",
        company: "Aeroflot",
        duration: "4h30",
        when: "22 Juin 2026",
        url: "https://www.aeroflot.ru",
    },
    // 10
    {
        from: "Nice",
        to: "Athènes",
        price: "130",
        company: "Aegean",
        duration: "2h20",
        when: "9 Juin 2026",
        url: "https://www.aegeanair.com",
    },
    // 11
    {
        from: "Montpellier",
        to: "Prague",
        price: "140",
        company: "Czech Airlines",
        duration: "2h15",
        when: "14 Mai 2026",
        url: "https://www.csa.cz",
    },
    // 12
    {
        from: "Biarritz",
        to: "Lisbonne",
        price: "85",
        company: "Transavia",
        duration: "1h40",
        when: "5 Juin 2026",
        url: "https://www.transavia.com",
    },
    // 13
    {
        from: "Lyon",
        to: "Barcelone",
        price: "70",
        company: "Vueling",
        duration: "1h05",
        url: "https://www.vueling.com",
    },
    // 14
    {
        from: "Paris",
        to: "New York",
        price: "560",
        company: "Air France",
        duration: "8h15",
        when: "30 Juin 2026",
        url: "https://www.airfrance.com",
    },
    // 15
    {
        from: "Marseille",
        to: "Casablanca",
        price: "115",
        company: "Royal Air Maroc",
        duration: "2h40",
        when: "2 Juin 2026",
        url: "https://www.ram.com",
    },
    // 16
    {
        from: "Brest",
        to: "Dublin",
        price: "100",
        company: "Ryanair",
        duration: "1h55",
        when: "21 Mai 2026",
        url: "https://www.ryanair.com",
    },
    // 17
    {
        from: "Grenoble",
        to: "Sofia",
        price: "120",
        company: "Wizz Air",
        duration: "2h30",
        url: "https://www.wizzair.com",
    },
    // 18
    {
        from: "Nantes",
        to: "Reykjavik",
        price: "210",
        company: "Icelandair",
        duration: "3h45",
        when: "8 Juin 2026",
        url: "https://www.icelandair.com",
    },
    // 19
    {
        from: "Paris",
        to: "Bangkok",
        price: "720",
        company: "Thai Airways",
        duration: "11h30",
        when: "25 Juin 2026",
        url: "https://www.thaiairways.com",
    },
    // 20
    {
        from: "Lille",
        to: "Edimbourg",
        price: "130",
        company: "British Airways",
        duration: "2h00",
        when: "15 Mai 2026",
        url: "https://www.britishairways.com",
    },
    // 21
    {
        from: "Bordeaux",
        to: "Milan",
        price: "95",
        company: "EasyJet",
        duration: "1h35",
        url: "https://www.easyjet.com",
    },
    // 22
    {
        from: "Nice",
        to: "Malaga",
        price: "80",
        company: "Vueling",
        duration: "1h50",
        when: "19 Mai 2026",
        url: "https://www.vueling.com",
    },
    // 23
    {
        from: "Strasbourg",
        to: "Zurich",
        price: "85",
        company: "Swiss",
        duration: "1h10",
        when: "28 Mai 2026",
        url: "https://www.swiss.com",
    },
    // 24
    {
        from: "Toulouse",
        to: "Porto",
        price: "110",
        company: "TAP Air Portugal",
        duration: "2h00",
        when: "3 Juin 2026",
        url: "https://www.tap.pt",
    },
    // 25
    {
        from: "Marseille",
        to: "Berlin",
        price: "150",
        company: "Lufthansa",
        duration: "2h20",
        when: "12 Juin 2026",
        url: "https://www.lufthansa.com",
    },
    // 26
    {
        from: "Paris",
        to: "Los Angeles",
        price: "820",
        company: "Air France",
        duration: "11h45",
        when: "1 Juillet 2026",
        url: "https://www.airfrance.com",
    },
    // 27
    {
        from: "Lyon",
        to: "Amsterdam",
        price: "120",
        company: "KLM",
        duration: "1h55",
        when: "6 Juin 2026",
        url: "https://www.klm.com",
    },
    // 28
    {
        from: "Brest",
        to: "Copenhague",
        price: "170",
        company: "SAS",
        duration: "3h10",
        url: "https://www.flysas.com",
    },
    // 29
    {
        from: "Nantes",
        to: "Dublin",
        price: "95",
        company: "Aer Lingus",
        duration: "1h45",
        when: "23 Mai 2026",
        url: "https://www.aerlingus.com",
    },
    // 30
    {
        from: "Bordeaux",
        to: "Marrakech",
        price: "130",
        company: "Royal Air Maroc",
        duration: "2h35",
        when: "9 Juin 2026",
        url: "https://www.ram.com",
    },
    // 31
    {
        from: "Grenoble",
        to: "Palma de Mallorca",
        price: "105",
        company: "Air Europa",
        duration: "2h05",
        when: "17 Mai 2026",
        url: "https://www.aireuropa.com",
    },
    // 32
    {
        from: "Paris",
        to: "Moskovo",
        price: "480",
        company: "Aeroflot",
        duration: "4h00",
        when: "28 Juin 2026",
        url: "https://www.aeroflot.ru",
    },
    // 33
    {
        from: "Lille",
        to: "Bruxelles",
        price: "70",
        company: "Brussels Airlines",
        duration: "0h55",
        when: "4 Juin 2026",
        url: "https://www.brusselsairlines.com",
    },
    // 34
    {
        from: "Strasbourg",
        to: "Tallinn",
        price: "190",
        company: "Finnair",
        duration: "3h00",
        when: "22 Juin 2026",
        url: "https://www.finnair.com",
    },
    // 35
    {
        from: "Marseille",
        to: "Prague",
        price: "140",
        company: "Czech Airlines",
        duration: "2h15",
        when: "13 Mai 2026",
        url: "https://www.csa.cz",
    },
    // 36
    {
        from: "Nice",
        to: "Porto",
        price: "110",
        company: "TAP Air Portugal",
        duration: "2h10",
        when: "30 Mai 2026",
        url: "https://www.tap.pt",
    },
    // 37
    {
        from: "Biarritz",
        to: "Dublin",
        price: "115",
        company: "Ryanair",
        duration: "1h55",
        when: "11 Juin 2026",
        url: "https://www.ryanair.com",
    },
    // 38
    {
        from: "Paris",
        to: "Singapour",
        price: "870",
        company: "Singapore Airlines",
        duration: "12h45",
        when: "20 Juin 2026",
        url: "https://www.singaporeair.com",
    },
    // 39
    {
        from: "Lyon",
        to: "Budapest",
        price: "135",
        company: "Wizz Air",
        duration: "2h20",
        when: "18 Juin 2026",
        url: "https://www.wizzair.com",
    },
    // 40
    {
        from: "Toulouse",
        to: "Tbilissi",
        price: "260",
        company: "Georgian Airways",
        duration: "4h30",
        when: "2 Juillet 2026",
        url: "https://www.georgianairways.com",
    },
    // 41
    {
        from: "Bordeaux",
        to: "Bucarest",
        price: "210",
        company: "Tarom",
        duration: "3h30",
        when: "15 Juin 2026",
        url: "https://www.tarom.ro",
    },
    // 42
    {
        from: "Nantes",
        to: "Copenhague",
        price: "180",
        company: "SAS",
        duration: "3h00",
        when: "7 Juin 2026",
        url: "https://www.flysas.com",
    },
    // 43
    {
        from: "Strasbourg",
        to: "Marseille",
        price: "120",
        company: "Transavia",
        duration: "1h05",
        when: "15 Juin 2026",
        url: "https://www.transavia.com",
    },
    // 44
    {
        from: "Nice",
        to: "Lisbonne",
        price: "115",
        company: "Transavia",
        duration: "2h15",
        when: "26 Mai 2026",
        url: "https://www.transavia.com",
    },
    // 45
    {
        from: "Lille",
        to: "Sofia",
        price: "150",
        company: "Wizz Air",
        duration: "2h45",
        when: "19 Juin 2026",
        url: "https://www.wizzair.com",
    },
    // 46
    {
        from: "Paris",
        to: "Seoul",
        price: "890",
        company: "Korean Air",
        duration: "12h30",
        when: "28 Juin 2026",
        url: "https://www.koreanair.com",
    },
    // 47
    {
        from: "Grenoble",
        to: "Milan",
        price: "90",
        company: "EasyJet",
        duration: "1h20",
        url: "https://www.easyjet.com",
    },
    // 48
    {
        from: "Biarritz",
        to: "Porto",
        price: "125",
        company: "TAP Air Portugal",
        duration: "2h05",
        when: "14 Mai 2026",
        url: "https://www.tap.pt",
    },
    // 49
    {
        from: "Lyon",
        to: "Istanbul",
        price: "190",
        company: "Turkish Airlines",
        duration: "3h20",
        when: "30 Juin 2026",
        url: "https://www.turkishairlines.com",
    },
    // 50
    {
        from: "Bordeaux",
        to: "Amsterdam",
        price: "115",
        company: "KLM",
        duration: "1h50",
        when: "6 Juin 2026",
        url: "https://www.klm.com",
    },
    // 51
    {
        from: "Marseille",
        to: "Warsaw",
        price: "165",
        company: "LOT Polish Airlines",
        duration: "2h40",
        when: "12 Juin 2026",
        url: "https://www.lot.com",
    },
    // 52
    {
        from: "Nice",
        to: "Berlin",
        price: "150",
        company: "Lufthansa",
        duration: "2h20",
        when: "22 Mai 2026",
        url: "https://www.lufthansa.com",
    },
    // 53
    {
        from: "Paris",
        to: "Vancouver",
        price: "820",
        company: "Air Canada",
        duration: "10h15",
        when: "5 Juillet 2026",
        url: "https://www.aircanada.com",
    },
    // 54
    {
        from: "Lille",
        to: "Riga",
        price: "180",
        company: "AirBaltic",
        duration: "2h55",
        when: "21 Juin 2026",
        url: "https://www.airbaltic.com",
    },
    // 55
    {
        from: "Strasbourg",
        to: "Barcelona",
        price: "105",
        company: "Vueling",
        duration: "1h45",
        when: "9 Juin 2026",
        url: "https://www.vueling.com",
    },
    // 56
    {
        from: "Toulouse",
        to: "Madrid",
        price: "85",
        company: "Iberia",
        duration: "1h20",
        when: "18 Mai 2026",
        url: "https://www.iberia.com",
    },
    // 57
    {
        from: "Brest",
        to: "Edinburgh",
        price: "150",
        company: "British Airways",
        duration: "2h05",
        when: "13 Juin 2026",
        url: "https://www.britishairways.com",
    },
    // 58
    {
        from: "Nantes",
        to: "Milan",
        price: "115",
        company: "Alitalia",
        duration: "1h45",
        when: "24 Mai 2026",
        url: "https://www.ita-airways.com",
    },
    // 59
    {
        from: "Grenoble",
        to: "Lisbonne",
        price: "130",
        company: "Transavia",
        duration: "2h30",
        when: "2 Juin 2026",
        url: "https://www.transavia.com",
    },
    // 60
    {
        from: "Paris",
        to: "Auckland",
        price: "1250",
        company: "Air New Zealand",
        duration: "24h50",
        when: "30 Juin 2026",
        url: "https://www.air-newzealand.com",
    },
    // 61
    {
        from: "Lyon",
        to: "Zürich",
        price: "95",
        company: "Swiss",
        duration: "1h00",
        when: "16 Mai 2026",
        url: "https://www.swiss.com",
    },
    // 62
    {
        from: "Biarritz",
        to: "Dublin",
        price: "105",
        company: "Aer Lingus",
        duration: "1h55",
        when: "25 Mai 2026",
        url: "https://www.aerlingus.com",
    },
    // 63
    {
        from: "Nice",
        to: "Bucarest",
        price: "210",
        company: "Tarom",
        duration: "3h15",
        when: "7 Juin 2026",
        url: "https://www.tarom.ro",
    },
    // 64
    {
        from: "Bordeaux",
        to: "Porto",
        price: "120",
        company: "TAP Air Portugal",
        duration: "2h00",
        when: "11 Juin 2026",
        url: "https://www.tap.pt",
    },
    // 65
    {
        from: "Lille",
        to: "Oslo",
        price: "170",
        company: "Norwegian",
        duration: "2h30",
        when: "20 Juin 2026",
        url: "https://www.norwegian.com",
    },
    // 66
    {
        from: "Strasbourg",
        to: "Warsaw",
        price: "155",
        company: "LOT Polish Airlines",
        duration: "2h35",
        when: "3 Juin 2026",
        url: "https://www.lot.com",
    },
    // 67
    {
        from: "Paris",
        to: "Johannesburg",
        price: "780",
        company: "South African Airways",
        duration: "11h20",
        when: "15 Juin 2026",
        url: "http://www.southafrica.com",
    },
    // 68
    {
        from: "Toulouse",
        to: "Budapest",
        price: "145",
        company: "Wizz Air",
        duration: "2h45",
        when: "28 Mai 2026",
        url: "https://www.wizzair.com",
    },
    // 69
    {
        from: "Nantes",
        to: "Vienna",
        price: "150",
        company: "Austrian",
        duration: "2h20",
        when: "19 Mai 2026",
        url: "https://www.austrian.com",
    },
    // 70
    {
        from: "Brest",
        to: "Bruxelles",
        price: "80",
        company: "Brussels Airlines",
        duration: "1h00",
        when: "5 Juin 2026",
        url: "https://www.brusselsairlines.com",
    },
    // 71
    {
        from: "Nice",
        to: "Marrakech",
        price: "130",
        company: "Royal Air Maroc",
        duration: "2h45",
        when: "27 Mai 2026",
        url: "https://www.ram.com",
    },
    // 72
    {
        from: "Lyon",
        to: "Sofia",
        price: "155",
        company: "Wizz Air",
        duration: "2h55",
        when: "9 Juin 2026",
        url: "https://www.wizzair.com",
    },
    // 73
    {
        from: "Paris",
        to: "Hanoi",
        price: "940",
        company: "Vietnam Airlines",
        duration: "13h00",
        when: "22 Juin 2026",
        url: "https://www.vietnamairlines.com",
    },
    // 74
    {
        from: "Grenoble",
        to: "Amsterdam",
        price: "130",
        company: "KLM",
        duration: "1h50",
        when: "14 Juin 2026",
        url: "https://www.klm.com",
    },
    // 75
    {
        from: "Biarritz",
        to: "Lisbonne",
        price: "115",
        company: "Transavia",
        duration: "2h00",
        when: "3 Juin 2026",
        url: "https://www.transavia.com",
    },
    // 76
    {
        from: "Lille",
        to: "Dublin",
        price: "95",
        company: "Ryanair",
        duration: "1h40",
        when: "26 Mai 2026",
        url: "https://www.ryanair.com",
    },
    // 77
    {
        from: "Strasbourg",
        to: "Marrakech",
        price: "170",
        company: "Royal Air Maroc",
        duration: "3h15",
        when: "12 Juin 2026",
        url: "https://www.ram.com",
    },
    // 78
    {
        from: "Paris",
        to: "Santiago",
        price: "950",
        company: "LATAM",
        duration: "14h30",
        when: "30 Juin 2026",
        url: "https://www.latamairlines.com",
    },
    // 79
    {
        from: "Nantes",
        to: "Berlin",
        price: "140",
        company: "Lufthansa",
        duration: "2h10",
        when: "8 Juin 2026",
        url: "https://www.lufthansa.com",
    },
    // 80
    {
        from: "Bordeaux",
        to: "Riga",
        price: "190",
        company: "AirBaltic",
        duration: "3h00",
        when: "18 Mai 2026",
        url: "https://www.airbaltic.com",
    },
    // 81
    {
        from: "Nice",
        to: "Bangalore",
        price: "1020",
        company: "Air India",
        duration: "13h45",
        when: "24 Juin 2026",
        url: "https://www.airindia.in",
    },
    // 82
    {
        from: "Lyon",
        to: "Lisbonne",
        price: "115",
        company: "Transavia",
        duration: "2h05",
        when: "6 Juin 2026",
        url: "https://www.transavia.com",
    },
    // 83
    {
        from: "Toulouse",
        to: "Copenhagen",
        price: "185",
        company: "SAS",
        duration: "3h10",
        when: "16 Juin 2026",
        url: "https://www.flysas.com",
    },
    // 84
    {
        from: "Paris",
        to: "Bali",
        price: "1150",
        company: "Garuda Indonesia",
        duration: "16h30",
        when: "28 Juin 2026",
        url: "https://www.garuda-indonesia.com",
    },
    // 85
    {
        from: "Grenoble",
        to: "Stockholm",
        price: "200",
        company: "SAS",
        duration: "3h20",
        when: "9 Juin 2026",
        url: "https://www.flysas.com",
    },
    // 86
    {
        from: "Biarritz",
        to: "Athènes",
        price: "150",
        company: "Aegean",
        duration: "2h55",
        when: "21 Mai 2026",
        url: "https://www.aegeanair.com",
    },
    // 87
    {
        from: "Lille",
        to: "Brussels",
        price: "70",
        company: "Brussels Airlines",
        duration: "0h55",
        when: "12 Juin 2026",
        url: "https://www.brusselsairlines.com",
    },
    // 88
    {
        from: "Strasbourg",
        to: "Cairo",
        price: "280",
        company: "EgyptAir",
        duration: "4h30",
        when: "23 Juin 2026",
        url: "https://www.egyptair.com",
    },
    // 89
    {
        from: "Paris",
        to: "Sofia",
        price: "160",
        company: "Bulgaria Air",
        duration: "2h45",
        when: "4 Juin 2026",
        url: "https://www.air.bg",
    },
    // 90
    {
        from: "Nantes",
        to: "Prague",
        price: "145",
        company: "Czech Airlines",
        duration: "2h20",
        when: "15 Juin 2026",
        url: "https://www.csa.cz",
    },
    // 91
    {
        from: "Bordeaux",
        to: "Budapest",
        price: "150",
        company: "Wizz Air",
        duration: "2h45",
        when: "27 Mai 2026",
        url: "https://www.wizzair.com",
    },
    // 92
    {
        from: "Nice",
        to: "Vilnius",
        price: "190",
        company: "AirBaltic",
        duration: "3h10",
        when: "10 Juin 2026",
        url: "https://www.airbaltic.com",
    },
    // 93
    {
        from: "Lyon",
        to: "Oslo",
        price: "175",
        company: "Norwegian",
        duration: "2h40",
        when: "22 Juin 2026",
        url: "https://www.norwegian.com",
    },
    // 94
    {
        from: "Paris",
        to: "Lagos",
        price: "620",
        company: "Air France",
        duration: "7h15",
        when: "30 Juin 2026",
        url: "https://www.airfrance.com",
    },
    // 95
    {
        from: "Grenade",
        to: "Barcelona",
        price: "90",
        company: "Vueling",
        duration: "1h20",
        when: "8 Juin 2026",
        url: "https://www.vueling.com",
    },
    // 96
    {
        from: "Biarritz",
        to: "Berlin",
        price: "150",
        company: "Lufthansa",
        duration: "2h30",
        when: "19 Juin 2026",
        url: "https://www.lufthansa.com",
    },
    // 97
    {
        from: "Lille",
        to: "Warsaw",
        price: "155",
        company: "LOT Polish Airlines",
        duration: "2h40",
        when: "2 Juin 2026",
        url: "https://www.lot.com",
    },
    // 98
    {
        from: "Strasbourg",
        to: "Krakow",
        price: "170",
        company: "LOT Polish Airlines",
        duration: "2h55",
        when: "13 Juin 2026",
        url: "https://www.lot.com",
    },
    // 99
    {
        from: "Paris",
        to: "Johannesburg",
        price: "780",
        company: "South African Airways",
        duration: "11h20",
        when: "15 Juin 2026",
        url: "http://www.southafrica.com",
    },
    // 100
    {
        from: "Nantes",
        to: "Venice",
        price: "135",
        company: "Alitalia",
        duration: "2h05",
        when: "6 Juin 2026",
        url: "https://www.ita-airways.com",
    },
    // 101
    {
        from: "Bordeaux",
        to: "Vilnius",
        price: "210",
        company: "AirBaltic",
        duration: "3h25",
        when: "24 Mai 2026",
        url: "https://www.airbaltic.com",
    },
    // 102
    {
        from: "Nice",
        to: "Casablanca",
        price: "130",
        company: "Royal Air Maroc",
        duration: "2h45",
        when: "12 Juin 2026",
        url: "https://www.ram.com",
    },
    // 103
    {
        from: "Lyon",
        to: "Amsterdam",
        price: "120",
        company: "KLM",
        duration: "1h35",
        when: "7 Juin 2026",
        url: "https://www.klm.com",
    },
    // 104
    {
        from: "Biarritz",
        to: "Lisbonne",
        price: "115",
        company: "Transavia",
        duration: "2h00",
        when: "3 Juin 2026",
        url: "https://www.transavia.com",
    },
    // 105
    {
        from: "Lille",
        to: "Bergen",
        price: "210",
        company: "Norwegian",
        duration: "3h10",
        when: "20 Juin 2026",
        url: "https://www.norwegian.com",
    },
    // 106
    {
        from: "Strasbourg",
        to: "Ostende",
        price: "80",
        company: "Brussels Airlines",
        duration: "1h15",
        when: "16 Mai 2026",
        url: "https://www.brusselsairlines.com",
    },
    // 107
    {
        from: "Paris",
        to: "Beijing",
        price: "950",
        company: "Air China",
        duration: "10h30",
        when: "28 Juin 2026",
        url: "https://www.airchina.com",
    },
    // 108
    {
        from: "Nantes",
        to: "Milan",
        price: "115",
        company: "Alitalia",
        duration: "1h45",
        when: "11 Juin 2026",
        url: "https://www.ita-airways.com",
    },
    // 109
    {
        from: "Bordeaux",
        to: "Krakow",
        price: "190",
        company: "LOT Polish Airlines",
        duration: "3h00",
        when: "22 Juin 2026",
        url: "https://www.lot.com",
    },
    // 110
    {
        from: "Nice",
        to: "Edinburgh",
        price: "180",
        company: "British Airways",
        duration: "2h30",
        when: "4 Juin 2026",
        url: "https://www.britishairways.com",
    },
    // 111
    {
        from: "Lyon",
        to: "Santorini",
        price: "160",
        company: "Aegean",
        duration: "3h00",
        when: "19 Juin 2026",
        url: "https://www.aegeanair.com",
    },
    // 112
    {
        from: "Biarritz",
        to: "Madrid",
        price: "95",
        company: "Iberia",
        duration: "1h20",
        when: "14 Mai 2026",
        url: "https://www.iberia.com",
    },
    // 113
    {
        from: "Lille",
        to: "Zürich",
        price: "115",
        company: "Swiss",
        duration: "1h20",
        when: "9 Juin 2026",
        url: "https://www.swiss.com",
    },
    // 114
    {
        from: "Strasbourg",
        to: "Warsaw",
        price: "155",
        company: "LOT Polish Airlines",
        duration: "2h35",
        when: "17 Mai 2026",
        url: "https://www.lot.com",
    },
    // 115
    {
        from: "Paris",
        to: "Cartagena",
        price: "330",
        company: "Iberia",
        duration: "10h50",
        when: "26 Juin 2026",
        url: "https://www.iberia.com",
    },
    // 116
    {
        from: "Nantes",
        to: "Reykjavik",
        price: "210",
        company: "Icelandair",
        duration: "3h40",
        when: "8 Juin 2026",
        url: "https://www.icelandair.com",
    },
    // 117
    {
        from: "Bordeaux",
        to: "Athènes",
        price: "170",
        company: "Aegean",
        duration: "3h10",
        when: "13 Juin 2026",
        url: "https://www.aegeanair.com",
    },
    // 118
    {
        from: "Nice",
        to: "Berlin",
        price: "150",
        company: "Lufthansa",
        duration: "2h20",
        when: "22 Mai 2026",
        url: "https://www.lufthansa.com",
    },
    // 119
    {
        from: "Lyon",
        to: "Gdansk",
        price: "190",
        company: "LOT Polish Airlines",
        duration: "3h05",
        when: "5 Juin 2026",
        url: "https://www.lot.com",
    },
    // 120
    {
        from: "Biarritz",
        to: "Porto",
        price: "125",
        company: "TAP Air Portugal",
        duration: "2h05",
        when: "14 Mai 2026",
        url: "https://www.tap.pt",
    },
    // 121
    {
        from: "Lille",
        to: "Riyad",
        price: "620",
        company: "Saudia",
        duration: "6h45",
        when: "28 Juin 2026",
        url: "https://www.saudia.com",
    },
    // 122
    {
        from: "Strasbourg",
        to: "Zadar",
        price: "170",
        company: "Croatia Airlines",
        duration: "2h40",
        when: "19 Juin 2026",
        url: "https://www.croatiaairlines.com",
    },
    // 123
    {
        from: "Paris",
        to: "Nairobi",
        price: "820",
        company: "Kenya Airways",
        duration: "9h30",
        when: "30 Juin 2026",
        url: "https://www.kea.com",
    },
    // 124
    {
        from: "Nantes",
        to: "Valence",
        price: "135",
        company: "Air France",
        duration: "2h20",
        when: "6 Juin 2026",
        url: "https://www.airfrance.com",
    },
    // 125
    {
        from: "Bordeaux",
        to: "Bialystok",
        price: "210",
        company: "LOT Polish Airlines",
        duration: "3h30",
        when: "24 Mai 2026",
        url: "https://www.lot.com",
    },
    // 126
    {
        from: "Nice",
        to: "Marseille",
        price: "55",
        company: "Air France",
        duration: "0h50",
        url: "https://www.airfrance.com",
    },
    // 127
    {
        from: "Lyon",
        to: "Tallinn",
        price: "190",
        company: "Finnair",
        duration: "3h00",
        when: "9 Juin 2026",
        url: "https://www.finnair.com",
    },
    // 128
    {
        from: "Biarritz",
        to: "Bucharest",
        price: "210",
        company: "Tarom",
        duration: "3h15",
        when: "7 Juin 2026",
        url: "https://www.tarom.ro",
    },
    // 129
    {
        from: "Lille",
        to: "Paris",
        price: "60",
        company: "Air France",
        duration: "1h00",
        url: "https://www.airfrance.com",
    },
    // 130
    {
        from: "Strasbourg",
        to: "Lisbonne",
        price: "120",
        company: "Transavia",
        duration: "2h20",
        when: "15 Juin 2026",
        url: "https://www.transavia.com",
    },
    // 131
    {
        from: "Paris",
        to: "Kuala Lumpur",
        price: "1150",
        company: "Malaysia Airlines",
        duration: "16h45",
        when: "28 Juin 2026",
        url: "https://www.malaysiaairlines.com",
    },
    // 132
    {
        from: "Nantes",
        to: "Berlin",
        price: "140",
        company: "Lufthansa",
        duration: "2h10",
        when: "8 Juin 2026",
        url: "https://www.lufthansa.com",
    },
    // 133
    {
        from: "Bordeaux",
        to: "Zurich",
        price: "115",
        company: "Swiss",
        duration: "1h30",
        when: "12 Juin 2026",
        url: "https://www.swiss.com",
    },
    // 134
    {
        from: "Nice",
        to: "Copenhagen",
        price: "185",
        company: "SAS",
        duration: "3h10",
        when: "16 Juin 2026",
        url: "https://www.flysas.com",
    },
    // 135
    {
        from: "Lyon",
        to: "Porto",
        price: "120",
        company: "TAP Air Portugal",
        duration: "2h00",
        when: "11 Juin 2026",
        url: "https://www.tap.pt",
    },
    // 136
    {
        from: "Biarritz",
        to: "Milan",
        price: "115",
        company: "Alitalia",
        duration: "1h45",
        when: "24 Mai 2026",
        url: "https://www.ita-airways.com",
    },
    // 137
    {
        from: "Lille",
        to: "Gothenburg",
        price: "210",
        company: "Norwegian",
        duration: "3h20",
        when: "22 Juin 2026",
        url: "https://www.norwegian.com",
    },
    // 138
    {
        from: "Strasbourg",
        to: "Prague",
        price: "145",
        company: "Czech Airlines",
        duration: "2h20",
        when: "15 Juin 2026",
        url: "https://www.csa.cz",
    },
    // 139
    {
        from: "Paris",
        to: "Kiev",
        price: "220",
        company: "Ukraine International",
        duration: "3h30",
        when: "4 Juin 2026",
        url: "https://www.kupjet.com",
    },
    // 140
    {
        from: "Nantes",
        to: "Edinburgh",
        price: "170",
        company: "British Airways",
        duration: "2h30",
        when: "9 Juin 2026",
        url: "https://www.britishairways.com",
    },
    // 141
    {
        from: "Bordeaux",
        to: "Milan",
        price: "115",
        company: "EasyJet",
        duration: "1h45",
        when: "19 Mai 2026",
        url: "https://www.easyjet.com",
    },
    // 142
    {
        from: "Nice",
        to: "Bergen",
        price: "210",
        company: "Norwegian",
        duration: "3h10",
        when: "20 Juin 2026",
        url: "https://www.norwegian.com",
    },
    // 143
    {
        from: "Lyon",
        to: "Copenhagen",
        price: "185",
        company: "SAS",
        duration: "3h00",
        when: "11 Juin 2026",
        url: "https://www.flysas.com",
    },
    // 144
    {
        from: "Biarritz",
        to: "Lisbonne",
        price: "115",
        company: "Transavia",
        duration: "2h00",
        when: "3 Juin 2026",
        url: "https://www.transavia.com",
    },
    // 145
    {
        from: "Lille",
        to: "Helsinki",
        price: "240",
        company: "Finnair",
        duration: "3h45",
        when: "27 Juin 2026",
        url: "https://www.finnair.com",
    },
    // 146
    {
        from: "Strasbourg",
        to: "Marrakech",
        price: "170",
        company: "Royal Air Maroc",
        duration: "3h15",
        when: "12 Juin 2026",
        url: "https://www.ram.com",
    },
    // 147
    {
        from: "Paris",
        to: "Melbourne",
        price: "1350",
        company: "Qantas",
        duration: "23h15",
        when: "30 Juin 2026",
        url: "https://www.qantas.com",
    },
    // 148
    {
        from: "Nantes",
        to: "Zurich",
        price: "115",
        company: "Swiss",
        duration: "1h30",
        when: "6 Juin 2026",
        url: "https://www.swiss.com",
    },
    // 149
    {
        from: "Bordeaux",
        to: "Tallinn",
        price: "190",
        company: "Finnair",
        duration: "3h10",
        when: "15 Juin 2026",
        url: "https://www.finnair.com",
    },
    // 150
    {
        from: "Nice",
        to: "Cairo",
        price: "280",
        company: "EgyptAir",
        duration: "4h30",
        when: "23 Juin 2026",
        url: "https://www.egyptair.com",
    },
    // 151
    {
        from: "Lyon",
        to: "Bucharest",
        price: "210",
        company: "Tarom",
        duration: "3h15",
        when: "7 Juin 2026",
        url: "https://www.tarom.ro",
    },
    // 152
    {
        from: "Biarritz",
        to: "Gothenburg",
        price: "210",
        company: "Norwegian",
        duration: "3h20",
        when: "22 Juin 2026",
        url: "https://www.norwegian.com",
    },
    // 153
    {
        from: "Lille",
        to: "Bratislava",
        price: "170",
        company: "Air Europa",
        duration: "2h55",
        when: "19 Juin 2026",
        url: "https://www.aireuropa.com",
    },
    // 154
    {
        from: "Strasbourg",
        to: "Riga",
        price: "190",
        company: "AirBaltic",
        duration: "3h00",
        when: "18 Mai 2026",
        url: "https://www.airbaltic.com",
    },
    // 155
    {
        from: "Paris",
        to: "Hanoi",
        price: "940",
        company: "Vietnam Airlines",
        duration: "13h00",
        when: "22 Juin 2026",
        url: "https://www.vietnamairlines.com",
    },
    // 156
    {
        from: "Nantes",
        to: "Reykjavik",
        price: "210",
        company: "Icelandair",
        duration: "3h40",
        when: "8 Juin 2026",
        url: "https://www.icelandair.com",
    },
    // 157
    {
        from: "Bordeaux",
        to: "Odessa",
        price: "230",
        company: "Ukraine International",
        duration: "3h45",
        when: "27 Juin 2026",
        url: "https://www.kupjet.com",
    },
    // 158
    {
        from: "Nice",
        to: "Palma de Mallorca",
        price: "105",
        company: "Air Europa",
        duration: "2h05",
        when: "17 Mai 2026",
        url: "https://www.aireuropa.com",
    },
    // 159
    {
        from: "Lyon",
        to: "Zagreb",
        price: "170",
        company: "Croatia Airlines",
        duration: "2h45",
        when: "21 Juin 2026",
        url: "https://www.croatiaairlines.com",
    },
    // 160
    {
        from: "Biarritz",
        to: "Vienna",
        price: "150",
        company: "Austrian",
        duration: "2h40",
        when: "13 Juin 2026",
        url: "https://www.austrian.com",
    },
    // 161
    {
        from: "Lille",
        to: "Moskovo",
        price: "480",
        company: "Aeroflot",
        duration: "4h00",
        when: "28 Juin 2026",
        url: "https://www.aeroflot.ru",
    },
    // 162
    {
        from: "Strasbourg",
        to: "Budapest",
        price: "150",
        company: "Wizz Air",
        duration: "2h45",
        when: "1 Juin 2026",
        url: "https://www.wizzair.com",
    },
    // 163
    {
        from: "Paris",
        to: "Lima",
        price: "950",
        company: "LATAM",
        duration: "13h30",
        when: "30 Juin 2026",
        url: "https://www.latamairlines.com",
    },
    // 164
    {
        from: "Nantes",
        to: "Porto",
        price: "120",
        company: "TAP Air Portugal",
        duration: "2h00",
        when: "11 Juin 2026",
        url: "https://www.tap.pt",
    },
    // 165
    {
        from: "Bordeaux",
        to: "Dublin",
        price: "105",
        company: "Ryanair",
        duration: "1h55",
        when: "25 Mai 2026",
        url: "https://www.ryanair.com",
    },
    // 166
    {
        from: "Nice",
        to: "Bucharest",
        price: "210",
        company: "Tarom",
        duration: "3h15",
        when: "7 Juin 2026",
        url: "https://www.tarom.ro",
    },
    // 167
    {
        from: "Lyon",
        to: "Sofia",
        price: "155",
        company: "Wizz Air",
        duration: "2h55",
        when: "9 Juin 2026",
        url: "https://www.wizzair.com",
    },
    // 168
    {
        from: "Biarritz",
        to: "Berlin",
        price: "150",
        company: "Lufthansa",
        duration: "2h30",
        when: "19 Juin 2026",
        url: "https://www.lufthansa.com",
    },
    // 169
    {
        from: "Lille",
        to: "Porto",
        price: "115",
        company: "TAP Air Portugal",
        duration: "2h05",
        when: "14 Mai 2026",
        url: "https://www.tap.pt",
    },
    // 170
    {
        from: "Strasbourg",
        to: "Tallinn",
        price: "190",
        company: "Finnair",
        duration: "3h10",
        when: "10 Juin 2026",
        url: "https://www.finnair.com",
    },
    // 171
    {
        from: "Paris",
        to: "Helsinki",
        price: "240",
        company: "Finnair",
        duration: "3h45",
        when: "27 Juin 2026",
        url: "https://www.finnair.com",
    },
    // 172
    {
        from: "Nantes",
        to: "Copenhagen",
        price: "185",
        company: "SAS",
        duration: "3h10",
        when: "16 Juin 2026",
        url: "https://www.flysas.com",
    },
    // 173
    {
        from: "Bordeaux",
        to: "Athènes",
        price: "170",
        company: "Aegean",
        duration: "3h10",
        when: "13 Juin 2026",
        url: "https://www.aegeanair.com",
    },
    // 174
    {
        from: "Nice",
        to: "Sofia",
        price: "160",
        company: "Bulgaria Air",
        duration: "2h45",
        when: "4 Juin 2026",
        url: "https://www.air.bg",
    },
    // 175
    {
        from: "Lyon",
        to: "Marrakech",
        price: "130",
        company: "Royal Air Maroc",
        duration: "2h45",
        when: "27 Mai 2026",
        url: "https://www.ram.com",
    },
    // 176
    {
        from: "Biarritz",
        to: "Copenhagen",
        price: "185",
        company: "SAS",
        duration: "3h10",
        when: "16 Juin 2026",
        url: "https://www.flysas.com",
    },
    // 177
    {
        from: "Lille",
        to: "Dublin",
        price: "95",
        company: "Ryanair",
        duration: "1h40",
        when: "26 Mai 2026",
        url: "https://www.ryanair.com",
    },
    // 178
    {
        from: "Strasbourg",
        to: "Vienna",
        price: "150",
        company: "Austrian",
        duration: "2h20",
        when: "15 Juin 2026",
        url: "https://www.austrian.com",
    },
    // 179
    {
        from: "Paris",
        to: "Kuala Lumpur",
        price: "1150",
        company: "Malaysia Airlines",
        duration: "16h45",
        when: "28 Juin 2026",
        url: "https://www.malaysiaairlines.com",
    },
    // 180
    {
        from: "Nantes",
        to: "Bratislava",
        price: "170",
        company: "Air Europa",
        duration: "2h55",
        when: "19 Juin 2026",
        url: "https://www.aireuropa.com",
    },
    // 181
    {
        from: "Bordeaux",
        to: "Zagreb",
        price: "170",
        company: "Croatia Airlines",
        duration: "2h45",
        when: "21 Juin 2026",
        url: "https://www.croatiaairlines.com",
    },
    // 182
    {
        from: "Nice",
        to: "Oslo",
        price: "175",
        company: "Norwegian",
        duration: "2h40",
        when: "22 Juin 2026",
        url: "https://www.norwegian.com",
    },
    // 183
    {
        from: "Lyon",
        to: "Reykjavik",
        price: "210",
        company: "Icelandair",
        duration: "3h40",
        when: "8 Juin 2026",
        url: "https://www.icelandair.com",
    },
    // 184
    {
        from: "Biarritz",
        to: "Gdansk",
        price: "190",
        company: "LOT Polish Airlines",
        duration: "3h05",
        when: "5 Juin 2026",
        url: "https://www.lot.com",
    },
    // 185
    {
        from: "Lille",
        to: "Cairo",
        price: "280",
        company: "EgyptAir",
        duration: "4h30",
        when: "23 Juin 2026",
        url: "https://www.egyptair.com",
    },
    // 186
    {
        from: "Strasbourg",
        to: "Bergen",
        price: "210",
        company: "Norwegian",
        duration: "3h10",
        when: "20 Juin 2026",
        url: "https://www.norwegian.com",
    },
    // 187
    {
        from: "Paris",
        to: "Ulaanbaatar",
        price: "1150",
        company: "MIAT Mongolian",
        duration: "18h20",
        when: "30 Juin 2026",
        url: "https://www.miat.com",
    },
    // 188
    {
        from: "Nantes",
        to: "Budapest",
        price: "150",
        company: "Wizz Air",
        duration: "2h45",
        when: "1 Juin 2026",
        url: "https://www.wizzair.com",
    },
    // 189
    {
        from: "Bordeaux",
        to: "Sofia",
        price: "155",
        company: "Wizz Air",
        duration: "2h55",
        when: "9 Juin 2026",
        url: "https://www.wizzair.com",
    },
    // 190
    {
        from: "Nice",
        to: "Warsaw",
        price: "155",
        company: "LOT Polish Airlines",
        duration: "2h40",
        when: "22 Mai 2026",
        url: "https://www.lot.com",
    },
    // 191
    {
        from: "Lyon",
        to: "Copenhagen",
        price: "185",
        company: "SAS",
        duration: "3h00",
        when: "11 Juin 2026",
        url: "https://www.flysas.com",
    },
    // 192
    {
        from: "Biarritz",
        to: "Prague",
        price: "145",
        company: "Czech Airlines",
        duration: "2h20",
        when: "15 Juin 2026",
        url: "https://www.csa.cz",
    },
    // 193
    {
        from: "Lille",
        to: "Riga",
        price: "190",
        company: "AirBaltic",
        duration: "3h00",
        when: "18 Mai 2026",
        url: "https://www.airbaltic.com",
    },
    // 194
    {
        from: "Strasbourg",
        to: "Tallinn",
        price: "190",
        company: "Finnair",
        duration: "3h10",
        when: "10 Juin 2026",
        url: "https://www.finnair.com",
    },
    // 195
    {
        from: "Paris",
        to: "Doha",
        price: "720",
        company: "Qatar Airways",
        duration: "6h45",
        when: "27 Juin 2026",
        url: "https://www.qatarairways.com",
    },
    // 196
    {
        from: "Nantes",
        to: "Milan",
        price: "115",
        company: "Alitalia",
        duration: "1h45",
        when: "24 Mai 2026",
        url: "https://www.ita-airways.com",
    },
    // 197
    {
        from: "Bordeaux",
        to: "Lisbonne",
        price: "120",
        company: "Transavia",
        duration: "2h20",
        when: "15 Juin 2026",
        url: "https://www.transavia.com",
    },
    // 198
    {
        from: "Nice",
        to: "Tbilissi",
        price: "260",
        company: "Georgian Airways",
        duration: "4h30",
        when: "2 Juillet 2026",
        url: "https://www.georgianairways.com",
    },
    // 199
    {
        from: "Lyon",
        to: "Athènes",
        price: "170",
        company: "Aegean",
        duration: "3h10",
        when: "13 Juin 2026",
        url: "https://www.aegeanair.com",
    },
    // 200
    {
        from: "Biarritz",
        to: "Zagreb",
        price: "170",
        company: "Croatia Airlines",
        duration: "2h45",
        when: "21 Juin 2026",
        url: "https://www.croatiaairlines.com",
    },
]
