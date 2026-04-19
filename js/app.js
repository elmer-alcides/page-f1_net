const API_BASE = 'https://api.jolpi.ca/ergast/f1/current';

const TEAM_COLORS = {
    "Red Bull Racing": "#3671C6",
    "Ferrari": "#DC0000",
    "McLaren": "#FF8000",
    "Mercedes": "#27F4D2",
    "Aston Martin": "#229971",
    "Alpine": "#0093CC",
    "Williams": "#64C4FF",
    "Haas F1 Team": "#B6BABD",
    "RB F1 Team": "#6692FF",
    "Sauber": "#52E252"
};

const CIRCUIT_IMAGES = {
    "Las Vegas Grand Prix": "las-vegas", "Bahrain Grand Prix": "bahrain",
    "Saudi Arabian Grand Prix": "arabia", "Australian Grand Prix": "australia",
    "Japanese Grand Prix": "japon", "Chinese Grand Prix": "china",
    "Miami Grand Prix": "miami", "Emilia Romagna Grand Prix": "imola",
    "Monaco Grand Prix": "monaco", "Spanish Grand Prix": "espana",
    "Canadian Grand Prix": "canada", "British Grand Prix": "gran-bretana",
    "Austrian Grand Prix": "austria", "Hungarian Grand Prix": "hungria",
    "Belgian Grand Prix": "belgica", "Dutch Grand Prix": "paises-bajos",
    "Italian Grand Prix": "monza", "Azerbaijan Grand Prix": "baku",
    "Singapore Grand Prix": "singapur", "United States Grand Prix": "austin",
    "Mexico City Grand Prix": "mexico", "São Paulo Grand Prix": "brasil",
    "Qatar Grand Prix": "qatar", "Abu Dhabi Grand Prix": "abu-dhabi"
};

document.addEventListener('DOMContentLoaded', () => {
    initSeasonData();
    checkWinnerAndChangeTheme();
});

async function initSeasonData() {
    try {
        const [resStandings, resRaces, resOpenF1, resConstructors] = await Promise.all([
            fetch(`${API_BASE}/driverStandings.json`).then(r => r.json()),
            fetch(`${API_BASE}.json`).then(r => r.json()),
            fetch('https://api.openf1.org/v1/drivers?session_key=latest').then(r => r.json()),
            fetch(`${API_BASE}/constructorStandings.json`).then(r => r.json())
        ]);

        const standings = resStandings.MRData.StandingsTable.StandingsLists[0].DriverStandings;
        const constructors = resConstructors.MRData.StandingsTable.StandingsLists[0].ConstructorStandings;
        const races = resRaces.MRData.RaceTable.Races;

        renderNextRace(races);
        renderTopDrivers(standings);
        renderTopConstructors(constructors);
        renderAllDrivers(standings, resOpenF1);
    } catch (error) {
        console.error("Error cargando datos:", error);
    }
}


function renderNextRace(races) {
    const today = new Date();
    let nextRace =
        races.find(race => new Date(race.date + "T" + race.time) > today) ||
        races[races.length - 1];

    let countryName = nextRace.Circuit.Location.country;
    if (countryName === "USA") countryName = "United States";
    if (countryName === "UK") countryName = "United Kingdom";
    if (countryName === "UAE") countryName = "United Arab Emirates";
    
    // Mostramos el nombre completo "Grand Prix" en lugar de la abreviatura "G.P."
    document.getElementById('next-race-location').innerHTML =
        `${countryName}<br>GRAND PRIX`;

    // 1. Imagen por defecto (una foto de F1 real abierta)
    const backupImage = 'https://images.unsplash.com/photo-1534438097544-e3ab5c7d2ea9?q=80&w=1080&auto=format&fit=crop';
    
    const circuitImageDiv = document.getElementById('circuit-image');
    circuitImageDiv.style.backgroundSize = 'cover';
    circuitImageDiv.style.backgroundRepeat = 'no-repeat';
    circuitImageDiv.style.backgroundPosition = 'center';
    circuitImageDiv.style.filter = 'none';
    circuitImageDiv.style.backgroundImage = `url('${backupImage}')`;
    circuitImageDiv.classList.remove('svg-mode');

    const racesCompleted =
        races.filter(race => new Date(race.date + "T" + (race.time || "00:00:00Z")) <= today).length;

    document.getElementById('race-counter').textContent =
        `${racesCompleted} / ${races.length}`;

    document.getElementById('champion-text').textContent =
        `PRÓXIMA CARRERA: ${nextRace.raceName.toUpperCase()} - ${nextRace.Circuit.Location.locality}`;
}



function renderTopDrivers(standings) {
    const list = document.getElementById('top-drivers-list');
    list.innerHTML = '';
    
    // Tomamos los primeros 3
    const top3 = standings.slice(0, 3);
    
    top3.forEach((driverInfo, index) => {
        const teamName = driverInfo.Constructors[0].name;
        const color = TEAM_COLORS[teamName] || '#fff';
        
        list.innerHTML += `
        <div class="top-3-item">
            <span class="position">${index + 1}</span>
            <div style="flex-grow: 1;">
                <div class="next-race__driver">${driverInfo.Driver.familyName.toUpperCase()}</div>
                <div class="next-race__team" style="color: ${color} brightness(1.2);">${teamName}</div>
            </div>
            <span class="next-race__points">${driverInfo.points} PT</span>
        </div>
        `;
    });
}

function renderTopConstructors(constructors) {
    const list = document.getElementById('top-constructors-list');
    list.innerHTML = '';
    
    // Solo mostramos max 3
    const top3 = constructors.slice(0, 3);
    
    top3.forEach((teamInfo, index) => {
        const teamName = teamInfo.Constructor.name;
        const color = TEAM_COLORS[teamName] || '#fff';
        
        list.innerHTML += `
        <div class="top-3-item">
            <span class="position" style="color: ${color}">${index + 1}</span>
            <div style="flex-grow: 1;">
                <div class="next-race__driver" style="font-size: 1.5rem; color:${color};">${teamName.toUpperCase()}</div>
            </div>
            <span class="next-race__points">${teamInfo.points} PT</span>
        </div>
        `;
    });
}


function renderAllDrivers(standings, openF1Drivers) {
    const grid = document.getElementById('competitors-grid');
    grid.innerHTML = '';

    standings.forEach((driver, index) => {
        const card = document.createElement('div');
        card.className = 'driver-card';

        const teamName = driver.Constructors[0].name;
        // Reemplazamos espacios por guiones bajos para buscar la imagen del auto (para la carpeta local)
        const teamId = (driver.Constructors[0].constructorId || "").toLowerCase().replace(/\s+/g, '_');
        const teamColor = TEAM_COLORS[teamName] || "#ffffff";

        // --- BUSCAMOS AL PILOTO EN LA API NUEVA (OpenF1 por número de piloto o apellido) ---
        const driverNumber = driver.Driver.permanentNumber;
        const driverDataOpenF1 = openF1Drivers.find(d => d.driver_number == driverNumber);

        // Diccionario para adaptar los nombres de Ergast a los nombres de imagen de F1.com
        const CAR_SLUGS = {
            "Red Bull": "red-bull-racing",
            "Red Bull Racing": "red-bull-racing",
            "Mercedes": "mercedes",
            "Ferrari": "ferrari",
            "McLaren": "mclaren",
            "Aston Martin": "aston-martin",
            "Alpine": "alpine",
            "Alpine F1 Team": "alpine",
            "Williams": "williams",
            "Haas F1 Team": "haas-f1-team",
            "Haas": "haas-f1-team",
            "RB F1 Team": "rb",
            "RB": "rb",
            "Sauber": "kick-sauber",
            "Audi": "kick-sauber", // Audi suele tomar la estructura de sauber temporalmente
            "Cadillac": "andretti" // o genérico
        };

        const fallbackAvatar = `https://ui-avatars.com/api/?name=${driver.Driver.givenName}+${driver.Driver.familyName}&background=${teamColor.replace('#', '')}&color=fff&bold=true&size=200`;

        const slug = CAR_SLUGS[teamName] || teamName.toLowerCase().replace(/ /g, '-');

        let pilotImageUrl;
        if (driverDataOpenF1 && driverDataOpenF1.headshot_url) {
            pilotImageUrl = driverDataOpenF1.headshot_url.split('.transform')[0];
            // F1 usa siempre la palabra 'fallback' en su CDN base, así que quitamos la condición incorrecta
        } else {
            pilotImageUrl = fallbackAvatar;
        }

        // Para los autos usamos los slugs precisos
        const officialTeamCarImage = `https://media.formula1.com/d_team_car_fallback_image.png/content/dam/fom-website/teams/2024/${slug}.png`;

        card.innerHTML = `
      <div class="card-images" style="border-bottom: 4px solid ${teamColor};">
          <img class="car-img" src="${officialTeamCarImage}" alt="Auto ${teamName}" onerror="this.onerror=null; this.src='../img/cars/${teamId}.webp'; this.onerror=function(){this.style.display='none';};">
          <img class="pilot-img" src="${pilotImageUrl}" alt="${driver.Driver.familyName}" onerror="this.src='${fallbackAvatar}'; this.onerror=null; this.style.objectFit='contain';">
      </div>
      <p style="font-weight:900; font-size:1.6rem; margin:10px 0 0 0; text-transform:uppercase;">
          ${driver.Driver.givenName} <span style="color:${teamColor}">${driver.Driver.familyName}</span>
      </p>
      <p style="font-size:1rem; color:rgba(255,255,255,0.6); margin:5px 0 0 0;">${teamName}</p>
      <p class="driver-number">${driverNumber || ''}</p>
    `;

        setTimeout(() => { card.classList.add('show'); }, 80 * index);

        grid.appendChild(card);
    });
}

async function checkWinnerAndChangeTheme() {
    try {
        const response = await fetch(`${API_BASE}/last/results.json`);
        const data = await response.json();
        const winner = data.MRData.RaceTable.Races[0].Results[0];
        applyTeamTheme(winner.Constructor.name);
    } catch (error) {
        console.log("Aún no hay carreras terminadas este año.");
    }
}

function applyTeamTheme(teamName) {
    const color = TEAM_COLORS[teamName];

    if (color) {
        document.documentElement.style.setProperty('--accent-color', color);
        document.body.style.backgroundColor = '#050505';
        document.documentElement.style.setProperty('--background-color', '#050505');

        if (teamName === "McLaren") {
            document.documentElement.style.setProperty('--text-color-secondary', '#000000');
        } else {
            document.documentElement.style.setProperty('--text-color-secondary', '#000000');
        }
    }
}