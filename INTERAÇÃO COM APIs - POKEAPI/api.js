
const POKEAPI_URL = 'https://pokeapi.co/api/v2/pokemon';
const pokemonContainer = document.getElementById('pokemonContainer');

async function renderizarPokemons(limite = 12, offset = 30) {
    try {
        const res = await fetch(`${POKEAPI_URL}?limit=${limite}&offset=${offset}`);
        if (!res.ok) throw new Error(`Falha na requisição (status ${res.status})`);
        const dados = await res.json();

        pokemonContainer.innerHTML = '';

        for (const item of dados.results) {
            const resDetalhes = await fetch(item.url);
            if (!resDetalhes.ok) throw new Error(`Falha ao buscar ${item.name}`);
            const pokemon = await resDetalhes.json();

            const tiposHTML = pokemon.types
                .map(t => `<span class="type-badge">${t.type.name}</span>`)
                .join('');

            const cardDiv = document.createElement('div');
            cardDiv.classList.add('pokemon-card');

            cardDiv.innerHTML = `
                <img src="${pokemon.sprites.front_default}" alt="${pokemon.name}">
                <p><strong>#${pokemon.id}</strong></p>
                <h3>${pokemon.name}</h3>
                <div>${tiposHTML}</div>
            `;

            pokemonContainer.appendChild(cardDiv);
        }
    } catch (erro) {
        pokemonContainer.innerHTML = `<p style="color:red;">Erro ao carregar os Pokémons: ${erro.message}</p>`;
    }
}

renderizarPokemons();