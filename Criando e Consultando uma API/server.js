
const http = require('http');
const fs = require('fs'); 
const path = require('path'); 

const ARQUIVO_DADOS = path.join(__dirname, 'pokemons.json');

const bdPokemons = [
    { id: 1, nome: "Pikachu", tipo: "Elétrico" },
    { id: 2, nome: "Charmander", tipo: "Fogo" },
    { id: 3, nome: "Bulbasaur", tipo: "Planta" }
];

const carregarDados = () => {
 
    if (!fs.existsSync(ARQUIVO_DADOS)) {
        fs.writeFileSync(ARQUIVO_DADOS, JSON.stringify(bdPokemons, null, 2));
        return bdPokemons;
    }
    const conteudo = fs.readFileSync(ARQUIVO_DADOS, 'utf-8');
    return JSON.parse(conteudo);
};

const salvarDados = (listaPokemons) => {
    fs.writeFileSync(ARQUIVO_DADOS, JSON.stringify(listaPokemons, null, 2));
};

let pokemons = carregarDados();

const enviarJSON = (res, statusCode, dados) => {
    res.writeHead(statusCode, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(dados));
};

const receberBody = (req) => {
    return new Promise((resolve, reject) => {
        let corpo = '';
        req.on('data', chunk => { corpo += chunk.toString(); });
        req.on('end', () => {
            try {
                resolve(corpo ? JSON.parse(corpo) : {});
            } catch (err) {
                reject(err);
            }
        });
    });
};

const server = http.createServer(async (req, res) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

    if (req.method === 'OPTIONS') {
        res.writeHead(204);
        return res.end();
    }

    const url = req.url.split('?')[0];
    const idMatch = url.match(/^\/api\/pokemons\/(\d+)$/);
    const id = idMatch ? parseInt(idMatch[1]) : null;

    try {
        if (url === '/api/pokemons' && req.method === 'GET') {
            return enviarJSON(res, 200, pokemons);
        }

        if (idMatch && req.method === 'GET') {
            const pokemon = pokemons.find(p => p.id === id);
            if (!pokemon) return enviarJSON(res, 404, { mensagem: "Pokémon não encontrado!" });
            return enviarJSON(res, 200, pokemon);
        }

        if (url === '/api/pokemons' && req.method === 'POST') {
            const body = await receberBody(req);
            if (!body.nome || !body.tipo) {
                return enviarJSON(res, 400, { mensagem: "Informe nome e tipo!" });
            }
            const novoId = pokemons.length > 0 ? Math.max(...pokemons.map(p => p.id)) + 1 : 1;
            const novoPokemon = { id: novoId, nome: body.nome, tipo: body.tipo };
            pokemons.push(novoPokemon);
            salvarDados(pokemons); 
            return enviarJSON(res, 201, novoPokemon);
        }

        if (idMatch && req.method === 'PUT') {
            const body = await receberBody(req);
            const pokemon = pokemons.find(p => p.id === id);
            if (!pokemon) return enviarJSON(res, 404, { mensagem: "Pokémon não encontrado!" });

            pokemon.nome = body.nome || pokemon.nome;
            pokemon.tipo = body.tipo || pokemon.tipo;
            salvarDados(pokemons); 
            return enviarJSON(res, 200, pokemon);
        }

        if (idMatch && req.method === 'DELETE') {
            const index = pokemons.findIndex(p => p.id === id);

            if (index === -1) return enviarJSON(res, 404, { mensagem: "Pokémon não encontrado!" });

            const pokemonRemovido = pokemons.splice(index, 1);
            salvarDados(pokemons);
            return enviarJSON(res, 200, { mensagem: "Pokémon deletado com sucesso!", pokemon: pokemonRemovido[0] });
        }

        return enviarJSON(res, 404, { mensagem: "Rota não encontrada!" });

    } catch (err) {
        return enviarJSON(res, 400, { mensagem: "JSON inválido!" });
    }
});

const PORT = 3000;
server.listen(PORT, () => {
    console.log(`🚀 Servidor API rodando em: http://localhost:${PORT}`);
});