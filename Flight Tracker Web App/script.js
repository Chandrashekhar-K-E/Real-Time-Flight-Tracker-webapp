document.addEventListener('DOMContentLoaded', () => {
  let currentView = 'search';
  let currentFetchedFlights = [];
  let favorites = JSON.parse(localStorage.getItem('flightFavorites')) || [];
  let currentFilter = 'all'; // Track selected filter

  const tabSearch = document.getElementById('tabSearch');
  const tabFavorites = document.getElementById('tabFavorites');
  const favoritesCountEl = document.getElementById('favoritesCountEl');
  const searchPanel = document.getElementById('searchPanel');
  const favoritesPanel = document.getElementById('favoritesPanel');
  const tabFlightNumber = document.getElementById('tabFlightNumber');
  const tabRoute = document.getElementById('tabRoute');
  const flightNumberSearch = document.getElementById('flightNumberSearch');
  const routeSearch = document.getElementById('routeSearch');
  const flightIATA = document.getElementById('flightIATA');
  const depIATA = document.getElementById('depIATA');
  const arrIATA = document.getElementById('arrIATA');
  const searchFlightBtn = document.getElementById('searchFlightBtn');
  const searchRouteBtn = document.getElementById('searchRouteBtn');
  const resultsContainer = document.getElementById('resultsContainer');
  const loader = document.getElementById('loader');
  const messageEl = document.getElementById('message');
  const filterSection = document.getElementById('filterSection');
  const dropdownButton = document.querySelector('.dropdown-button');
  const dropdownMenu = document.getElementById('dropdownMenu');

  const API_KEY = "0eccde2323b783aa5f327af96276c25f";
  const API_URL = "https://api.aviationstack.com/v1/flights";

  function clearDisplay() {
    resultsContainer.innerHTML = '';
    messageEl.innerHTML = '';
    filterSection.classList.add('hidden');
  }

  function showMessage(text, type = 'info') {
    clearDisplay();
    const colorClass = type === 'error' ? 'text-red-600' : 'text-gray-600';
    resultsContainer.innerHTML = `<div class="text-center py-10 ${colorClass}"><p>${text}</p></div>`;
    if (currentFetchedFlights.length) filterSection.classList.remove('hidden');
  }

  function toggleLoader(show) {
    loader.style.display = show ? 'flex' : 'none';
    messageEl.classList.toggle('hidden', show);
  }

  function formatTime(dateStr) {
    return dateStr ? new Date(dateStr).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true }) : 'N/A';
  }

  function switchView(view) {
    currentView = view;
    if (view === 'search') {
      tabSearch.classList.add('active');
      tabFavorites.classList.remove('active');
      searchPanel.classList.remove('hidden');
      favoritesPanel.classList.add('hidden');
    } else {
      tabFavorites.classList.add('active');
      tabSearch.classList.remove('active');
      searchPanel.classList.add('hidden');
      favoritesPanel.classList.remove('hidden');
    }
    displayResults();
  }

  function switchSearchTab(tab) {
    if (tab === 'flight') {
      tabFlightNumber.classList.add('active');
      tabRoute.classList.remove('active');
      flightNumberSearch.classList.remove('hidden');
      routeSearch.classList.add('hidden');
    } else {
      tabRoute.classList.add('active');
      tabFlightNumber.classList.remove('active');
      routeSearch.classList.remove('hidden');
      flightNumberSearch.classList.add('hidden');
    }
  }

  async function fetchFlights(params) {
    clearDisplay();
    toggleLoader(true);

    const queryParams = new URLSearchParams({ access_key: API_KEY, ...params }).toString();
    try {
      const response = await fetch(`${API_URL}?${queryParams}`);
      if (!response.ok) throw new Error(`HTTP Error: ${response.status}`);
      const data = await response.json();
      console.log('API Response:', data);

      if (data.error) throw new Error(data.error.info || 'API error');
      currentFetchedFlights = data.data && data.data.length ? (params.flight_iata ? [data.data[0]] : data.data) : [];
      displayResults();
    } catch (error) {
      console.error('Fetch Error:', error);
      showMessage(error.message || 'Failed to fetch flight data.', 'error');
    } finally {
      toggleLoader(false);
    }
  }

  function displayResults() {
    clearDisplay();
    let flightsToShow = currentFetchedFlights;

    if (currentFilter !== 'all') {
      flightsToShow = currentFetchedFlights.filter(flight => {
        const status = flight.flight_status || 'UNKNOWN';
        return status === currentFilter || (currentFilter === 'delayed' && (flight.departure?.delay > 0 || flight.arrival?.delay > 0));
      });
    }

    if (flightsToShow.length) {
      showFlights(flightsToShow);
    } else if (currentFetchedFlights.length) {
      showMessage('No flights match the filter.', 'info');
    } else {
      showMessage('No flights found for your search.', 'info');
    }
  }

  function showFlights(flights) {
    clearDisplay();
    if (!flights.length) {
      showMessage('No flights to display.', 'info');
      return;
    }
    flights.forEach(flight => resultsContainer.appendChild(createFlightCard(flight)));
    filterSection.classList.remove('hidden');
  }

  function createFlightCard(flight) {
    const card = document.createElement('div');
    card.classList.add('flight-card', 'bg-white', 'p-6', 'rounded-2xl', 'shadow-md');

    const departure = flight.departure || {};
    const arrival = flight.arrival || {};
    const airline = flight.airline || {};
    const flightInfo = flight.flight || {};
    const flightStatus = flight.flight_status || 'UNKNOWN';

    const flightIATA = flightInfo.iata || flightInfo.number || 'N/A';
    const isFavorited = favorites.includes(flightIATA);
    const statusText = (flightStatus || 'UNKNOWN').replace(/_/g, ' ').toUpperCase();

    const statusColors = {
      'SCHEDULED': 'bg-blue-100 border-blue-300 text-blue-800',
      'ACTIVE': 'bg-green-100 border-green-300 text-green-800',
      'LANDED': 'bg-purple-100 border-purple-300 text-purple-800',
      'CANCELLED': 'bg-red-100 border-red-300 text-red-800',
      'DELAYED': 'bg-yellow-100 border-yellow-300 text-yellow-800',
      'UNKNOWN': 'bg-gray-100 border-gray-300 text-gray-800'
    };
    const statusColor = statusColors[statusText] || statusColors['UNKNOWN'];

    card.innerHTML = `
      <div class="flex justify-between items-start mb-4 border-b border-gray-200 pb-4">
        <div>
          <p class="text-lg font-bold text-gray-800">${airline.name || 'N/A'}</p>
          <p class="text-sm text-gray-500">Flight: ${flightIATA}</p>
        </div>
        <div class="flex items-center space-x-4">
          <span class="text-sm px-3 py-1 rounded-full ${statusColor}">${statusText}</span>
          <button class="heart-icon ${isFavorited ? 'favorited' : ''}" data-iata="${flightIATA}">
            <svg class="w-6 h-6" viewBox="0 0 24 24" fill="${isFavorited ? '#ef4444' : 'none'}" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
            </svg>
          </button>
        </div>
      </div>
      <div class="grid grid-cols-1 md:grid-cols-3 gap-4 items-center text-center mb-4">
        <div class="text-left"><p class="text-2xl font-bold">${departure.iata || 'N/A'}</p><p class="text-sm text-gray-600 truncate">${departure.airport || 'N/A'}</p></div>
        <div class="text-gray-400"><svg class="w-8 h-8 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 8l4 4m0 0l-4 4m4-4H3"></path></svg></div>
        <div class="text-right"><p class="text-2xl font-bold">${arrival.iata || 'N/A'}</p><p class="text-sm text-gray-600 truncate">${arrival.airport || 'N/A'}</p></div>
      </div>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4 pt-4 border-t border-gray-200">
        <div class="space-y-2"><h4 class="font-semibold text-gray-700">Departure</h4><p class="text-sm">Scheduled: <strong>${formatTime(departure.scheduled)}</strong></p><p class="text-sm">Estimated: <strong>${formatTime(departure.estimated)}</strong></p><p class="text-sm">Terminal: <strong>${departure.terminal || 'N/A'}</strong></p><p class="text-sm">Gate: <strong>${departure.gate || 'N/A'}</strong></p><p class="text-sm">Delay: <span class="${departure.delay > 0 ? 'text-red-500 font-semibold' : ''}">${departure.delay > 0 ? `${departure.delay} mins` : 'No delay'}</span></p></div>
        <div class="space-y-2"><h4 class="font-semibold text-gray-700">Arrival</h4><p class="text-sm">Scheduled: <strong>${formatTime(arrival.scheduled)}</strong></p><p class="text-sm">Estimated: <strong>${formatTime(arrival.estimated)}</strong></p><p class="text-sm">Terminal: <strong>${arrival.terminal || 'N/A'}</strong></p><p class="text-sm">Gate: <strong>${arrival.gate || 'N/A'}</strong></p><p class="text-sm">Delay: <span class="${arrival.delay > 0 ? 'text-red-500 font-semibold' : ''}">${arrival.delay > 0 ? `${arrival.delay} mins` : 'No delay'}</span></p></div>
      </div>
    `;

    card.querySelector('.heart-icon').addEventListener('click', (e) => {
      e.stopPropagation();
      toggleFavorite(flightIATA, card.querySelector('.heart-icon'));
    });

    return card;
  }

  function toggleFavorite(flightIATA, button) {
    const index = favorites.indexOf(flightIATA);
    if (index > -1) {
      favorites.splice(index, 1);
      button.classList.remove('favorited');
      button.querySelector('svg').setAttribute('fill', 'none');
    } else {
      favorites.push(flightIATA);
      button.classList.add('favorited');
      button.querySelector('svg').setAttribute('fill', '#ef4444');
    }
    localStorage.setItem('flightFavorites', JSON.stringify(favorites));
    updateFavoriteCount();
    if (currentView === 'favorites' && index > -1) loadFavorites();
  }

  function updateFavoriteCount() {
    favoritesCountEl.textContent = favorites.length;
  }

  async function loadFavorites() {
    clearDisplay();
    toggleLoader(true);

    if (!favorites.length) {
      showMessage('No favorite flights. Save one with the heart icon.', 'info');
      toggleLoader(false);
      return;
    }

    const favoriteData = [];
    for (const iata of favorites) {
      try {
        const query = new URLSearchParams({ access_key: API_KEY, flight_iata: iata }).toString();
        const response = await fetch(`${API_URL}?${query}`);
        if (!response.ok) continue;
        const data = await response.json();
        if (data.data?.length) favoriteData.push(data.data[0]);
      } catch (error) {
        console.error(`Error fetching ${iata}:`, error);
      }
    }

    if (favoriteData.length) showFlights(favoriteData);
    else showMessage('No data for favorites. They may be inactive.', 'info');
    toggleLoader(false);
  }

  function toggleDropdown() {
    dropdownMenu.classList.toggle('open');
  }

  function selectOption(option, value) {
    const previousSelected = document.querySelector('.dropdown-option.selected');
    if (previousSelected) previousSelected.classList.remove('selected');
    option.classList.add('selected');
    dropdownButton.textContent = option.textContent.trim();
    currentFilter = value;
    displayResults();
    dropdownMenu.classList.remove('open');
  }

  document.addEventListener('click', (event) => {
    if (!document.querySelector('.dropdown').contains(event.target)) {
      dropdownMenu.classList.remove('open');
    }
  });

  // Initial calls to set up the view state
  switchView('search');
  switchSearchTab('flight');

  // Event Listeners
  tabSearch.addEventListener('click', () => switchView('search'));
  tabFavorites.addEventListener('click', () => switchView('favorites'));
  tabFlightNumber.addEventListener('click', () => switchSearchTab('flight'));
  tabRoute.addEventListener('click', () => switchSearchTab('route'));
  searchFlightBtn.addEventListener('click', () => {
    const flightNum = flightIATA.value.trim();
    if (!flightNum) return showMessage('Enter a Flight IATA number.', 'error');
    fetchFlights({ flight_iata: flightNum });
  });
  searchRouteBtn.addEventListener('click', () => {
    const dep = depIATA.value.trim().toUpperCase();
    const arr = arrIATA.value.trim().toUpperCase();
    if (!dep || !arr) return showMessage('Enter both Departure and Arrival IATA codes.', 'error');
    fetchFlights({ dep_iata: dep, arr_iata: arr });
  });
});